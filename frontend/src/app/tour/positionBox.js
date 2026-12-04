// Onde a caixa do passo fica. Função pura: recebe as medidas e devolve a posição.
// Candidatas, em ordem: os lados do alvo (o preferido primeiro), os lados da área de todos os
// destaques e os quatro cantos, cada uma ajustada para dentro da janela. Vale a primeira que não cobre
// nenhum obstáculo (destaques, cursor e notas); sem nenhuma livre, a que cobre menos
const SCREEN_MARGIN = 12;
const TARGET_GAP = 14;
const SIDES = ["right", "left", "bottom", "top"];

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function getOverlapArea(first, second) {
  const width = Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x);
  const height = Math.min(first.y + first.height, second.y + second.height) - Math.max(first.y, second.y);
  return width > 0 && height > 0 ? width * height : 0;
}

function getUnion(rects) {
  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x, y, width: right - x, height: bottom - y };
}

// highlights: os recortes, o primeiro é o alvo; obstacles: o que mais não pode ser coberto; size: o
// tamanho da caixa; previous: a posição atual, mantida enquanto continuar livre (para não pular)
export function positionBox({ highlights, obstacles, size, viewport, placement = "bottom", previous = null }) {
  const maxX = Math.max(SCREEN_MARGIN, viewport.width - size.width - SCREEN_MARGIN);
  const maxY = Math.max(SCREEN_MARGIN, viewport.height - size.height - SCREEN_MARGIN);
  const fit = (x, y) => ({ x: clamp(x, SCREEN_MARGIN, maxX), y: clamp(y, SCREEN_MARGIN, maxY) });

  if (highlights.length === 0) {
    return previous ? fit(previous.x, previous.y) : fit((viewport.width - size.width) / 2, (viewport.height - size.height) / 2);
  }

  const avoided = [...highlights, ...obstacles];
  const getCost = (position) =>
    avoided.reduce((total, rect) => total + getOverlapArea({ ...position, ...size }, rect), 0);
  const placeBeside = (rect, side) => {
    const centerX = rect.x + rect.width / 2 - size.width / 2;
    const centerY = rect.y + rect.height / 2 - size.height / 2;
    if (side === "right") return fit(rect.x + rect.width + TARGET_GAP, centerY);
    if (side === "left") return fit(rect.x - TARGET_GAP - size.width, centerY);
    if (side === "top") return fit(centerX, rect.y - TARGET_GAP - size.height);
    return fit(centerX, rect.y + rect.height + TARGET_GAP);
  };

  if (previous) {
    const kept = fit(previous.x, previous.y);
    if (getCost(kept) === 0) return kept;
  }

  const sides = [placement, ...SIDES.filter((side) => side !== placement)];
  const union = getUnion(highlights);
  const candidates = [
    ...sides.map((side) => placeBeside(highlights[0], side)),
    ...sides.map((side) => placeBeside(union, side)),
    fit(SCREEN_MARGIN, SCREEN_MARGIN),
    fit(maxX, SCREEN_MARGIN),
    fit(SCREEN_MARGIN, maxY),
    fit(maxX, maxY),
  ];
  return candidates.reduce((best, candidate) => (getCost(candidate) < getCost(best) ? candidate : best));
}
