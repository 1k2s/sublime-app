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

// O override do apiClient com o tour aberto: a trava, os dados de exemplo e a recusa do que não tem exemplo
function createRequestOverride() {
  const respond = createTourData();
  return ({ method: requestMethod = "get", url = "", params, data }) => {
    const request = { method: requestMethod.toLowerCase(), url, params, data };
    const refusal = refuseWrites(request);
    if (refusal) return { refusal };
    return respond(request) ?? refusePersonalData(request);
  };
}

const CLOSED_STATE = {
  isActive: false,
  // Há um alerta do sistema por cima da tela: o tour espera
  isSuspended: false,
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

function findPreparation(chapterId, name) {
  const owner = listChapterActions(chapterId).find(({ actions }) => actions.preparations?.[name]);
  return owner?.actions.preparations[name] ?? null;
}

export function createTourEngine() {
  const listeners = new Set();
  let state = CLOSED_STATE;
  let navigate = () => {};
  let reloadData = () => {};
  let activeRun = null;
  // O estado da tela do capítulo aberto, de antes do tour mexer nela: { chapterId, saved: [{ id, value }] }
  let snapshot = null;
  // A devolução do estado em andamento (o formulário espera a page montá-lo)
  let restoring = Promise.resolve();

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

  function captureChapter(chapterId) {
    return {
      chapterId,
      saved: listChapterActions(chapterId)
        .filter(({ actions }) => actions.captureState)
        .map(({ id, actions }) => ({ id, value: actions.captureState() })),
    };
  }

  // Na ordem do registro: a page e, depois de ela montar o formulário, o que estava digitado nele
  async function restoreChapter({ saved }) {
    const run = createRun({ isPaused: () => false });
    for (const { id, value } of saved) {
      const actions = await run.poll({
        attempt: () => findTourActions(id),
        timeout: FORM_TIMEOUT_MS,
        onTimeout: () => ({}),
      });
      actions.restoreState?.(value);
      await run.wait(SETTLE_MS);
    }
  }

  // Leva à tela do capítulo, espera ela montar e guarda o estado dela (uma vez)
  async function enterChapter(chapter, run) {
    if (!isOnRoute(chapter.route)) {
      snapshot = null;
      navigate(chapter.route);
    }
    await run.poll({
      attempt: () => isOnRoute(chapter.route) && findTourActions(chapter.id),
      timeout: PAGE_TIMEOUT_MS,
      onTimeout: () => {
        throw new TourTargetError(chapter.route);
      },
    });
    if (snapshot?.chapterId !== chapter.id) snapshot = captureChapter(chapter.id);
  }

  async function prepareScreen(chapter, step, run) {
    for (const { name, ...options } of toPreparations(step.prepare)) {
      const preparation = await run.poll({
        attempt: () => findPreparation(chapter.id, name),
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
    update({ status: "running", highlights: step.target ? [step.target] : [] });

    try {
      await restoring;
      run.check();
      await enterChapter(chapter, run);
      await prepareScreen(chapter, step, run);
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
    const chapter = chapters[chapterIndex];
    snapshot = isOnRoute(chapter.route) && findTourActions(chapter.id) ? captureChapter(chapter.id) : null;
    setRequestOverride(createRequestOverride());
    reloadData();
    update({
      ...CLOSED_STATE,
      isActive: true,
      chapters,
      chapterIndex,
      cursor: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    });
    playStep();
  }

  // Fecha em qualquer ponto: para a demonstração na hora e devolve a tela ao estado anterior
  function close() {
    if (!state.isActive) return;
    const closing = snapshot;
    stop();
    if (closing) restoring = restoreChapter(closing);
  }

  // Sem devolver o estado: a tela também está saindo (ex: logout)
  function stop() {
    if (!state.isActive) return;
    activeRun?.cancel();
    activeRun = null;
    snapshot = null;
    leaveHover();
    setRequestOverride(null);
    reloadData();
    update(CLOSED_STATE);
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,
    // navigate: a do React Router; reloadData: busca de novo o que o tour mostra com dados de exemplo
    connect(connections) {
      ({ navigate, reloadData } = connections);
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
