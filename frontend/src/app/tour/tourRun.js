// Uma execução de passo: cada uma tem um id, e toda espera confere se ela ainda é a atual. Cancelar
// interrompe na hora a espera em andamento (avançar, voltar, repetir ou fechar no meio da
// demonstração)
export const TOUR_CANCELLED = Symbol("tour-cancelled");

// O alvo de um passo ou de uma ação não apareceu: a caixa avisa e oferece o "Pular"
export class TourTargetError extends Error {
  constructor(target) {
    super(`Alvo do tour não encontrado: ${target}`);
    this.target = target;
  }
}

const TICK_MS = 40;
let lastRunId = 0;

// isPaused: () => boolean; com o tour pausado, nenhuma espera anda (nem o tempo limite)
export function createRun({ isPaused }) {
  const id = (lastRunId += 1);
  const cancelListeners = new Set();
  let cancelled = false;

  function check() {
    if (cancelled) throw TOUR_CANCELLED;
  }

  function cancel() {
    cancelled = true;
    [...cancelListeners].forEach((listener) => listener());
  }

  // Chama attempt a cada tique (e, com observe, quando o documento muda) até ela devolver um valor.
  // Sem valor no tempo limite, vale o onTimeout (devolve o valor final ou lança)
  function poll({ attempt, timeout, onTimeout, observe = false }) {
    return new Promise((resolve, reject) => {
      let remaining = timeout;
      let lastTick = performance.now();
      let observer = null;
      let timer = null;

      function finish(settle, value) {
        clearInterval(timer);
        observer?.disconnect();
        cancelListeners.delete(handleCancel);
        settle(value);
      }
      function handleCancel() {
        finish(reject, TOUR_CANCELLED);
      }
      function settleWith(produce) {
        try {
          const value = produce();
          if (value) finish(resolve, value);
          return Boolean(value);
        } catch (error) {
          finish(reject, error);
          return true;
        }
      }
      function tick() {
        const now = performance.now();
        const elapsed = now - lastTick;
        lastTick = now;
        if (isPaused()) return;
        remaining -= elapsed;
        if (!settleWith(attempt) && remaining <= 0) settleWith(onTimeout);
      }

      if (cancelled) {
        reject(TOUR_CANCELLED);
        return;
      }
      cancelListeners.add(handleCancel);
      if (!isPaused() && settleWith(attempt)) return;
      timer = setInterval(tick, TICK_MS);
      if (observe) {
        observer = new MutationObserver(() => {
          if (!isPaused()) settleWith(attempt);
        });
        observer.observe(document.body, { childList: true, subtree: true, attributes: true });
      }
    });
  }

  function wait(ms) {
    return poll({ attempt: () => null, timeout: ms, onTimeout: () => true });
  }

  return { id, check, cancel, poll, wait };
}
