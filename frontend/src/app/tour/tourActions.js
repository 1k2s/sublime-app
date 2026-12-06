// Os elementos da tela que o tour mostra (encontrar, medir, rolar até eles) e as ações do cursor, citadas
// no "demo" do roteiro pelo nome. Cada ação recebe o item do roteiro, a execução (esperas que cancelam
// na hora) e o palco do tour (o cursor e os destaques): o cursor vai até o ponto e anima o clique antes
// de agir
import { normalizeText } from "@/shared/utils/text";
import { TourTargetError } from "./tourRun";

const MOVE_MS = 650;
const PRESS_MS = 220;
const AFTER_CLICK_MS = 250;
const KEY_MS = 50;
// O gráfico baixa o código dele (o ECharts) só quando a aba abre
const CHART_TIMEOUT_MS = 10000;
const DEFAULT_TIMEOUT_MS = 4000;
const STABLE_TIMEOUT_MS = 800;
// Diferença de medida (px) que não conta como movimento ou como corte
const TOLERANCE_PX = 1;

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function toRect({ left, top, width, height }) {
  return { x: left, y: top, width, height };
}

function intersect(first, second) {
  const x = Math.max(first.x, second.x);
  const y = Math.max(first.y, second.y);
  const right = Math.min(first.x + first.width, second.x + second.width);
  const bottom = Math.min(first.y + first.height, second.y + second.height);
  return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

// A parte do elemento que aparece: cortada pela janela e pelos contêineres com rolagem. Um elemento
// fixed (ex: o Modal, que é desenhado dentro do main) não é cortado pelos pais
function getVisibleRect(element) {
  let rect = intersect(toRect(element.getBoundingClientRect()), {
    x: 0,
    y: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  });
  for (let node = element; node && node !== document.body; node = node.parentElement) {
    const style = getComputedStyle(node);
    const clips = style.overflowX !== "visible" || style.overflowY !== "visible";
    if (node !== element && clips) rect = intersect(rect, toRect(node.getBoundingClientRect()));
    if (style.position === "fixed") break;
  }
  return rect;
}

// Existe na tela (mesmo fora da área rolada). O painel inert (ex: a outra aba do dashboard) não conta
function isRendered(element) {
  if (element.closest("[inert]")) return false;
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0 && getComputedStyle(element).visibility !== "hidden";
}

// Ainda carregando: o skeleton (e a prévia que recalcula) marca o aria-busy
function isLoading(element) {
  return element.closest('[aria-busy="true"]') !== null;
}

// ready: só o que já terminou de carregar (as ações e os alvos dos passos esperam os dados, para não
// mirar nem clicar num skeleton). O destaque não usa: ele segue o elemento enquanto carrega
function findElement(target, text, { ready = false } = {}) {
  const elements = [...document.querySelectorAll(target)].filter(
    (element) => isRendered(element) && !(ready && isLoading(element)),
  );
  if (text === undefined) return elements[0] ?? null;
  const wanted = normalizeText(text);
  const readText = (element) => normalizeText(element.textContent);
  return (
    elements.find((element) => readText(element) === wanted) ??
    elements.find((element) => readText(element).includes(wanted)) ??
    null
  );
}

// O campo com a lista aberta (RichSelect, Combobox e as buscas): aponta a lista pelo aria-controls
const OPEN_LIST_FIELD = '[aria-expanded="true"][aria-controls]';

// As listas abertas pelo elemento ou pelos campos dele
function findOpenLists(element) {
  const fields = [...(element.matches(OPEN_LIST_FIELD) ? [element] : []), ...element.querySelectorAll(OPEN_LIST_FIELD)];
  return fields
    .map((field) => document.getElementById(field.getAttribute("aria-controls")))
    .filter((list) => list?.getAttribute("role") === "listbox" && isRendered(list));
}

function union(rects) {
  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x, y, width: right - x, height: bottom - y };
}

// O recorte de um destaque, ou null se o elemento não existe ou não aparece. Com uma lista aberta por
// ele (ex: o plano do contrato), o recorte cresce até cobrir a lista, que sai para fora do elemento
export function measureHighlight(target) {
  const element = findElement(target);
  if (!element) return null;
  const rects = [element, ...findOpenLists(element)]
    .map(getVisibleRect)
    .filter((rect) => rect.width > 0 && rect.height > 0);
  return rects.length > 0 ? union(rects) : null;
}

// Espera o elemento aparecer, já carregado. text: entre os elementos do alvo, o que tem esse texto.
// enabled: espera também o elemento ficar habilitado (ex: um botão que aguarda os dados)
export function waitForElement(run, target, { text, timeout = DEFAULT_TIMEOUT_MS, enabled = false } = {}) {
  return run.poll({
    attempt: () => {
      const element = findElement(target, text, { ready: true });
      return element && !(enabled && element.disabled) ? element : null;
    },
    timeout,
    observe: true,
    onTimeout: () => {
      throw new TourTargetError(text === undefined ? target : `${target} ("${text}")`);
    },
  });
}

// Espera o elemento parar (ex: o modal que ainda sobe), para o cursor não mirar no lugar antigo
function waitUntilStable(run, element) {
  let previous = null;
  return run.poll({
    attempt: () => {
      const rect = toRect(element.getBoundingClientRect());
      const isStable =
        previous !== null && Object.keys(rect).every((key) => Math.abs(rect[key] - previous[key]) < TOLERANCE_PX);
      previous = rect;
      return isStable;
    },
    timeout: STABLE_TIMEOUT_MS,
    onTimeout: () => true,
  });
}

// Só rola quando parte do elemento, que caberia na janela, está fora da área visível
export async function scrollIfOutside(run, element) {
  const full = element.getBoundingClientRect();
  const visible = getVisibleRect(element);
  const isCut =
    visible.width < Math.min(full.width, window.innerWidth) - TOLERANCE_PX ||
    visible.height < Math.min(full.height, window.innerHeight) - TOLERANCE_PX;
  if (!isCut) return;
  element.scrollIntoView({
    block: "nearest",
    inline: "nearest",
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
  await run.wait(80);
  await waitUntilStable(run, element);
}

function getCenter(element) {
  const { x, y, width, height } = getVisibleRect(element);
  return { x: x + width / 2, y: y + height / 2 };
}

async function moveTo(run, stage, element) {
  await scrollIfOutside(run, element);
  await waitUntilStable(run, element);
  stage.moveCursor(getCenter(element));
  await run.wait(prefersReducedMotion() ? 60 : MOVE_MS);
}

async function press(run, stage) {
  stage.pressCursor();
  await run.wait(PRESS_MS);
}

// O clique como o do mouse: o mousedown (que fecha uma lista aberta, como o RichSelect), o foco (que
// abre o Combobox) e o click
function clickElement(element) {
  const options = { bubbles: true, cancelable: true, view: window };
  const keepsFocus = !element.dispatchEvent(new MouseEvent("mousedown", options));
  if (!keepsFocus) element.closest("button, input, select, textarea, a[href], [tabindex]")?.focus({ preventScroll: true });
  element.dispatchEvent(new MouseEvent("mouseup", options));
  element.click();
}

// Campos controlados (React Hook Form): o React só percebe a mudança pelo setter nativo do protótipo
function setNativeValue(element, value, eventName) {
  const prototype =
    element instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : element instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, "value").set.call(element, value);
  element.dispatchEvent(new Event(eventName, { bubbles: true }));
}

function findOption(select, { value, text }) {
  const options = [...select.options];
  if (value) return options.find((option) => option.value === value);
  if (!text) return options.find((option) => option.value);
  const wanted = normalizeText(text);
  return (
    options.find((option) => normalizeText(option.textContent) === wanted) ??
    options.find((option) => normalizeText(option.textContent).includes(wanted))
  );
}

async function moveAndClick(action, run, stage) {
  const element = await waitForElement(run, action.target, { text: action.text, enabled: true });
  await moveTo(run, stage, element);
  await press(run, stage);
  clickElement(element);
  await run.wait(AFTER_CLICK_MS);
}

async function focusField(action, run, stage) {
  const element = await waitForElement(run, action.target, { enabled: true });
  await moveTo(run, stage, element);
  await press(run, stage);
  clickElement(element);
  return element;
}

// A instância do ECharts do contêiner. O echarts entra por import() para continuar fora do bundle das
// telas sem gráfico
async function findChart(run, target) {
  const element = await waitForElement(run, target, { timeout: CHART_TIMEOUT_MS });
  const { getInstanceByDom } = await import("echarts/core");
  const chart = await run.poll({
    attempt: () => getInstanceByDom(element) ?? null,
    timeout: CHART_TIMEOUT_MS,
    onTimeout: () => {
      throw new TourTargetError(target);
    },
  });
  return { chart, element };
}

// Espera a animação do gráfico acabar. O refresh faz o "finished" vir de novo se ele já passou
async function waitForChart(run, chart) {
  let isFinished = false;
  const handleFinished = () => {
    isFinished = true;
  };
  chart.on("finished", handleFinished);
  chart.getZr().refresh();
  try {
    await run.poll({ attempt: () => isFinished, timeout: CHART_TIMEOUT_MS, onTimeout: () => true });
  } finally {
    chart.off("finished", handleFinished);
  }
}

// O meio da fatia. O convertToPixel não vale para a pizza (não tem sistema de coordenadas): o ponto sai
// do layout da série, que o ECharts só expõe por dentro. Sem ele (ou com a fatia vazia), null
function findSlicePoint({ chart, element }, { seriesIndex, dataIndex }) {
  const layout = chart.getModel?.()?.getSeriesByIndex?.(seriesIndex)?.getData?.().getItemLayout(dataIndex);
  if (!layout || !(Math.abs(layout.endAngle - layout.startAngle) > 0)) return null;
  const angle = (layout.startAngle + layout.endAngle) / 2;
  const radius = (layout.r0 + layout.r) / 2;
  const { left, top } = element.getBoundingClientRect();
  return { x: left + layout.cx + radius * Math.cos(angle), y: top + layout.cy + radius * Math.sin(angle) };
}

// O React escuta o mouseenter e o mouseleave pelo mouseover e pelo mouseout
function hover(element, eventName) {
  element.dispatchEvent(new MouseEvent(eventName, { bubbles: true, view: window }));
}

const chartActions = {
  async chartWait(action, run) {
    const { chart } = await findChart(run, action.target);
    await waitForChart(run, chart);
  },

  // Leva o cursor à fatia ou, sem o ponto dela, à linha da legenda
  async chartPoint(action, run, stage) {
    const found = await findChart(run, action.target);
    await scrollIfOutside(run, found.element);
    await waitForChart(run, found.chart);
    const point = findSlicePoint(found, action);
    if (point) {
      stage.moveCursor(point);
      await run.wait(prefersReducedMotion() ? 60 : MOVE_MS);
      return;
    }
    const legend = await waitForElement(run, `${action.legend}:nth-child(${action.dataIndex + 1})`);
    await moveTo(run, stage, legend);
  },

  // O centro do gráfico é HTML e depende do mouse: o realce passa pela linha da legenda, que destaca a
  // fatia e troca o centro
  async chartHighlight(action, run, stage) {
    const legend = await waitForElement(run, `${action.legend}:nth-child(${action.dataIndex + 1})`);
    stage.setHover(() => hover(legend, "mouseout"));
    hover(legend, "mouseover");
    await run.wait(AFTER_CLICK_MS);
  },
};

const screenActions = {
  async navigate(action, run, stage) {
    stage.navigate(action.route);
    await run.wait(AFTER_CLICK_MS);
  },

  async waitForElement(action, run) {
    await waitForElement(run, action.target, { text: action.text, timeout: action.timeout });
  },

  async move(action, run, stage) {
    const element = await waitForElement(run, action.target, { text: action.text });
    await moveTo(run, stage, element);
  },

  click: moveAndClick,
  clickText: moveAndClick,

  // Caractere a caractere. Cada um parte do valor exibido: as máscaras (CPF, telefone, CEP)
  // reescrevem o campo. onlyIfEmpty: não digita por cima (ex: a rua que o CEP já trouxe)
  async type(action, run, stage) {
    if (action.onlyIfEmpty) {
      const field = await waitForElement(run, action.target, { enabled: true });
      if (field.value) return;
    }
    const element = await focusField(action, run, stage);
    for (const character of action.text) {
      setNativeValue(element, element.value + character, "input");
      await run.wait(KEY_MS);
    }
  },

  async clear(action, run) {
    const element = await waitForElement(run, action.target, { enabled: true });
    setNativeValue(element, "", "input");
    await run.wait(AFTER_CLICK_MS);
  },

  // O campo de data nativo não aceita uma data pela metade: recebe o value (ISO) de uma vez
  async fillDate(action, run, stage) {
    const element = await focusField(action, run, stage);
    setNativeValue(element, action.value, "input");
    await run.wait(AFTER_CLICK_MS);
  },

  // Só o <select> nativo, pelo value ou pelo texto da opção (os values podem ser ids), que pode ainda
  // vir da API. Sem nenhum dos dois, fica a primeira opção preenchida ou, se não há, o campo como está
  async select(action, run, stage) {
    const element = await waitForElement(run, action.target, { enabled: true });
    const wanted = action.value ?? action.text;
    const option = await run.poll({
      attempt: () => findOption(element, action),
      timeout: wanted ? DEFAULT_TIMEOUT_MS : 0,
      onTimeout: () => {
        if (wanted) throw new TourTargetError(`${action.target} (opção "${wanted}")`);
        return true;
      },
    });
    await moveTo(run, stage, element);
    await press(run, stage);
    if (option !== true) setNativeValue(element, option.value, "change");
    await run.wait(AFTER_CLICK_MS);
  },

  // Acrescenta um destaque; com replace, ele toma o lugar dos outros (ex: quando um modal abre)
  async highlight(action, run, stage) {
    const element = await waitForElement(run, action.target);
    await waitUntilStable(run, element);
    stage.highlight(action.target, action.replace);
  },

  async wait(action, run) {
    await run.wait(action.ms);
  },
};

export const tourActions = { ...screenActions, ...chartActions };
