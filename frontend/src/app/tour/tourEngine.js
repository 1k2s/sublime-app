// O motor do tour: percorre o roteiro, prepara a tela e executa a demonstração de cada passo. Não
// conhece as telas: o que há nelas vem do roteiro (tourScript) e do registro (useTourActions). Guarda o
// estado fora do React (subscribe/getState, lidos com useSyncExternalStore)
import { setRequestOverride } from "@/shared/http/apiClient";
import { findTourActions, listChapterActions } from "@/shared/tour/useTourActions";
import { tourActions, scrollIfOutside, waitForElement } from "./tourActions";
import { createTourData } from "./tourData";
import { createRun, TOUR_CANCELLED, TourTargetError } from "./tourRun";

// Uma rota lazy pode ainda baixar o código da tela
const PAGE_TIMEOUT_MS = 10000;
// O primeiro alvo da tela espera os dados da API
const STEP_TARGET_TIMEOUT_MS = 8000;
// Um formulário pode esperar o catálogo ou a lista recarregada (ex: o aditivo)
const FORM_TIMEOUT_MS = 8000;
// Tempo para o React aplicar a mudança de estado pedida à tela
const SETTLE_MS = 80;

// O tour nunca grava: com ele aberto, só saem as leituras e as prévias, que calculam sem gravar (os
// formulários precisam delas). Qualquer outra requisição é recusada antes de sair do navegador
const READ_METHODS = ["get", "head", "options"];
const PREVIEW_PATHS = [
  /^\/contracts\/preview$/,
  /^\/contracts\/\d+\/amendments\/preview$/,
  /^\/payments\/preview$/,
];
const WRITE_BLOCKED_MESSAGE = "A apresentação está aberta: nada é gravado. Feche-a para salvar.";

// A mensagem da recusa, ou null se a requisição pode sair
function refuseWrites({ method = "get", url = "" }) {
  const normalizedMethod = method.toLowerCase();
  if (READ_METHODS.includes(normalizedMethod)) return null;
  const isPreview = normalizedMethod === "post" && PREVIEW_PATHS.some((path) => path.test(url));
  return isPreview ? null : WRITE_BLOCKED_MESSAGE;
}

// As leituras com dados de pessoas: sem exemplo, são recusadas, para os dados reais não aparecerem na
// apresentação. O catálogo e a própria sessão (/users/me) seguem para a API
const PERSONAL_DATA_PATH = /^\/(patients|contracts|billing|payments|consultations|providers|users)(\/|$)/;
const OWN_USER_PATH = "/users/me";
const NO_EXAMPLE_MESSAGE = "Este conteúdo não faz parte da apresentação. Feche-a para ver os dados.";

function refusePersonalData({ method, url }) {
  const isPersonalData = READ_METHODS.includes(method) && url !== OWN_USER_PATH && PERSONAL_DATA_PATH.test(url);
  return isPersonalData ? { refusal: NO_EXAMPLE_MESSAGE } : null;
}

// O override do apiClient com o tour aberto: os dados de exemplo (que também simulam, só na tela, as
// gravações que o roteiro demonstra), a trava e a recusa do que não tem exemplo
function createRequestOverride(respond) {
  return ({ method: requestMethod = "get", url = "", params, data }) => {
    const request = { method: requestMethod.toLowerCase(), url, params, data };
    const example = respond(request);
    if (example) return example;
    const refusal = refuseWrites(request);
    return refusal ? { refusal } : refusePersonalData(request);
  };
}

// A tela de um passo: a do capítulo ou, num passo que mostra o efeito em outra tela, a dele ({ id, route })
function screenOf(chapter, step) {
  return step.screen ?? { id: chapter.id, route: chapter.route };
}

const CLOSED_STATE = {
  isActive: false,
  // Há um alerta do sistema por cima da tela: o tour espera
  isSuspended: false,
  // Os dados de exemplo ainda estão sendo montados (a abertura)
  isPreparing: false,
  chapters: [],
  chapterIndex: 0,
  stepIndex: 0,
  // "running" (demonstrando), "done" (concluído) ou "missing" (o alvo não apareceu)
  status: "running",
  highlights: [],
  cursor: { x: 0, y: 0 },
  // Conta os cliques do cursor: cada um anima o anel de novo
  pressCount: 0,
};

function normalizePath(path) {
  return path.replace(/\/+$/, "") || "/";
}

function isOnRoute(route) {
  return normalizePath(window.location.pathname) === normalizePath(route);
}

// "cleanScreen", { name, ...options } ou uma lista deles
function toPreparations(prepare) {
  return [prepare ?? []].flat().map((item) => (typeof item === "string" ? { name: item } : item));
}

function findPreparation(screenId, name) {
  const owner = listChapterActions(screenId).find(({ actions }) => actions.preparations?.[name]);
  return owner?.actions.preparations[name] ?? null;
}

export function createTourEngine() {
  const listeners = new Set();
  let state = CLOSED_STATE;
  let navigate = () => {};
  let reloadData = () => {};
  let refreshData = () => {};
  // Os dados de exemplo do tour aberto (createTourData)
  let exampleData = null;
  let activeRun = null;
  // O estado da tela aberta, de antes do tour mexer nela: { screenId, saved: [{ id, value }] }
  let snapshot = null;
  // A devolução do estado em andamento (o formulário espera a page montá-lo)
  let restoring = Promise.resolve();
  // A montagem dos dados de exemplo, que os passos esperam
  let preparing = Promise.resolve();

  function update(changes) {
    state = { ...state, ...changes };
    listeners.forEach((listener) => listener());
  }

  // O que a ação do gráfico deixou realçado na tela (a função que desfaz)
  let clearHover = null;

  function leaveHover() {
    clearHover?.();
    clearHover = null;
  }

  // O que as ações podem mexer no tour
  const stage = {
    navigate: (route) => navigate(route),
    moveCursor: (cursor) => update({ cursor }),
    setHover(clear) {
      leaveHover();
      clearHover = clear;
    },
    pressCursor: () => update({ pressCount: state.pressCount + 1 }),
    highlight(target, replace = false) {
      if (replace) update({ highlights: [target] });
      else if (!state.highlights.includes(target)) update({ highlights: [...state.highlights, target] });
    },
  };

  function captureScreen(screenId) {
    return {
      screenId,
      saved: listChapterActions(screenId)
        .filter(({ actions }) => actions.captureState)
        .map(({ id, actions }) => ({ id, value: actions.captureState() })),
    };
  }

  // Na ordem do registro: a page e, depois de ela montar o formulário, o que estava digitado nele.
  // onPageRestored: chamada quando a page já mostra o estado de antes (o formulário pode demorar)
  async function restoreScreen({ saved }, onPageRestored) {
    const run = createRun({ isPaused: () => false });
    for (const [index, { id, value }] of saved.entries()) {
      const actions = await run.poll({
        attempt: () => findTourActions(id),
        timeout: FORM_TIMEOUT_MS,
        onTimeout: () => ({}),
      });
      actions.restoreState?.(value);
      await run.wait(SETTLE_MS);
      if (index === 0) onPageRestored();
    }
    if (saved.length === 0) onPageRestored();
  }

  // A tela que o tour deixa no meio do caminho também volta ao estado de antes: o que ela guarda no
  // navegador (ex: o prestador lembrado do Lançamento) não fica com o valor de um exemplo
  function restoreLeavingScreen({ saved }) {
    saved.forEach(({ id, value }) => findTourActions(id)?.restoreState?.(value));
  }

  // Leva à tela do passo, espera ela montar e guarda o estado dela (uma vez)
  async function enterScreen(screen, run) {
    if (!isOnRoute(screen.route)) {
      if (snapshot) restoreLeavingScreen(snapshot);
      snapshot = null;
      navigate(screen.route);
    }
    await run.poll({
      attempt: () => isOnRoute(screen.route) && findTourActions(screen.id),
      timeout: PAGE_TIMEOUT_MS,
      onTimeout: () => {
        throw new TourTargetError(screen.route);
      },
    });
    if (snapshot?.screenId !== screen.id) snapshot = captureScreen(screen.id);
  }

  // As preparações da tela e as dos exemplos (ex: a liberação de retroativo); depois destas, as telas
  // buscam de novo, sem esvaziar o que mostram
  async function prepareScreen(screen, step, run) {
    for (const { name, ...options } of toPreparations(step.prepare)) {
      const examplePreparation = exampleData?.preparations[name];
      if (examplePreparation) {
        examplePreparation(options);
        refreshData();
        continue;
      }
      const preparation = await run.poll({
        attempt: () => findPreparation(screen.id, name),
        timeout: FORM_TIMEOUT_MS,
        onTimeout: () => {
          throw new TourTargetError(`preparação ${name}`);
        },
      });
      preparation(options);
      await run.wait(SETTLE_MS);
    }
  }

  async function playStep() {
    activeRun?.cancel();
    leaveHover();
    const run = createRun({ isPaused: () => state.isSuspended });
    activeRun = run;
    const chapter = state.chapters[state.chapterIndex];
    const step = chapter.steps[state.stepIndex];
    const screen = screenOf(chapter, step);
    update({ status: "running", highlights: step.target ? [step.target] : [] });

    try {
      await restoring;
      await preparing;
      run.check();
      await enterScreen(screen, run);
      await prepareScreen(screen, step, run);
      if (step.target) {
        const element = await waitForElement(run, step.target, { timeout: STEP_TARGET_TIMEOUT_MS });
        await scrollIfOutside(run, element);
      }
      for (const action of step.demo ?? []) {
        run.check();
        await tourActions[action.action](action, run, stage);
      }
      run.check();
      update({ status: "done" });
    } catch (error) {
      if (error === TOUR_CANCELLED || run !== activeRun) return;
      // Um erro inesperado também não trava a tela: o passo pode ser pulado
      console.warn(`Tour, passo ${step.id}:`, error);
      update({ status: "missing" });
    }
  }

  function goTo(chapterIndex, stepIndex) {
    if (!state.isActive) return;
    update({ chapterIndex, stepIndex });
    playStep();
  }

  function next() {
    const { chapters, chapterIndex, stepIndex } = state;
    if (!state.isActive) return;
    if (stepIndex < chapters[chapterIndex].steps.length - 1) goTo(chapterIndex, stepIndex + 1);
    else if (chapterIndex < chapters.length - 1) goTo(chapterIndex + 1, 0);
    else close();
  }

  function previous() {
    const { chapters, chapterIndex, stepIndex } = state;
    if (!state.isActive) return;
    if (stepIndex > 0) goTo(chapterIndex, stepIndex - 1);
    else if (chapterIndex > 0) goTo(chapterIndex - 1, chapters[chapterIndex - 1].steps.length - 1);
  }

  function start(chapters, chapterIndex) {
    if (state.isActive || !chapters[chapterIndex]) return;
    // Antes de trocar os dados: o estado é o da tela com os dados de verdade
    const screen = screenOf(chapters[chapterIndex], chapters[chapterIndex].steps[0]);
    snapshot = isOnRoute(screen.route) && findTourActions(screen.id) ? captureScreen(screen.id) : null;
    exampleData = createTourData();
    setRequestOverride(createRequestOverride(exampleData.respond));
    const loading = exampleData.preload();
    preparing = loading;
    // Só a montagem deste tour encerra a espera (fechado e aberto de novo, há outra)
    loading.then(() => {
      if (preparing === loading && state.isActive) update({ isPreparing: false });
    });
    reloadData();
    update({
      ...CLOSED_STATE,
      isActive: true,
      isPreparing: true,
      chapters,
      chapterIndex,
      cursor: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    });
    playStep();
  }

  // Fecha em qualquer ponto: para a demonstração na hora e devolve a tela ao estado anterior. Os dados
  // de exemplo saem só depois que a page voltou: antes, ela ainda pediria à API o que é de um exemplo
  // (ex: o prestador de exemplo do Lançamento)
  function close() {
    if (!state.isActive) return;
    const closing = snapshot;
    halt();
    if (closing) restoring = restoreScreen(closing, releaseData);
    else releaseData();
  }

  // Sem devolver o estado: a tela também está saindo (ex: logout)
  function stop() {
    if (!state.isActive) return;
    halt();
    releaseData();
  }

  function halt() {
    activeRun?.cancel();
    activeRun = null;
    snapshot = null;
    leaveHover();
    update(CLOSED_STATE);
  }

  // Volta aos dados de verdade, a não ser que o tour já tenha sido aberto de novo
  function releaseData() {
    if (state.isActive) return;
    exampleData = null;
    setRequestOverride(null);
    reloadData();
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,
    // navigate: a do React Router; reloadData: busca de novo o que o tour mostra com dados de exemplo,
    // esvaziando (ao trocar os dados); refreshData: busca de novo mantendo o que está na tela
    connect(connections) {
      ({ navigate, reloadData, refreshData } = connections);
    },
    setSuspended(isSuspended) {
      if (state.isActive && state.isSuspended !== isSuspended) update({ isSuspended });
    },
    start,
    next,
    previous,
    repeat: () => state.isActive && playStep(),
    close,
    stop,
  };
}
