// A camada do tour, por cima de tudo (Modal e alertas): a máscara com um recorte por elemento
// destacado, o bloqueio dos cliques durante a demonstração, a caixa do passo e o cursor
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { Button } from "@/shared/components/Button";
import { positionBox } from "./positionBox";
import { measureHighlight } from "./tourActions";
import styles from "./Tour.module.css";

const HIGHLIGHT_RADIUS = 10;
const HIGHLIGHT_PADDING = 6;
// A seta do cursor, com uma folga em volta
const CURSOR_AREA = { before: 6, width: 34, height: 38 };

const EMPTY_GEOMETRY = { highlights: [], box: null };

function round(rect) {
  return Object.fromEntries(Object.entries(rect).map(([key, value]) => [key, Math.round(value)]));
}

function withPadding({ x, y, width, height }) {
  return round({
    x: x - HIGHLIGHT_PADDING,
    y: y - HIGHLIGHT_PADDING,
    width: width + 2 * HIGHLIGHT_PADDING,
    height: height + 2 * HIGHLIGHT_PADDING,
  });
}

// As posições (recortes e caixa), medidas a cada quadro: acompanham a rolagem, o tamanho da janela e os
// modais que ainda animam. Só atualiza a tela quando algo muda
function useTourGeometry({ engine, boxRef }) {
  const [geometry, setGeometry] = useState(EMPTY_GEOMETRY);

  useEffect(() => {
    let frame = null;
    let current = EMPTY_GEOMETRY;
    let currentStep = null;

    function measure() {
      const state = engine.getState();
      const step = state.chapters[state.chapterIndex]?.steps[state.stepIndex];
      const box = boxRef.current;
      if (step && box) {
        // Um alerta do sistema (SweetAlert2) fica abaixo da camada do tour: ela sai da frente
        engine.setSuspended(document.body.classList.contains("swal2-shown"));

        const highlights = state.highlights.map(measureHighlight).filter(Boolean).map(withPadding);
        // Passo novo: a caixa procura o lado preferido dele, assim que o alvo aparece
        const isNewStep = step !== currentStep && highlights.length > 0;
        const keepsPosition = step.target && !isNewStep;
        const position = round(
          positionBox({
            highlights,
            obstacles: [
              {
                x: state.cursor.x - CURSOR_AREA.before,
                y: state.cursor.y - CURSOR_AREA.before,
                width: CURSOR_AREA.width,
                height: CURSOR_AREA.height,
              },
            ],
            size: { width: box.offsetWidth, height: box.offsetHeight },
            viewport: { width: window.innerWidth, height: window.innerHeight },
            placement: step.placement,
            previous: keepsPosition ? current.box : null,
          }),
        );
        if (highlights.length > 0 || !step.target) currentStep = step;

        const measured = { highlights, box: position };
        if (JSON.stringify(measured) !== JSON.stringify(current)) {
          current = measured;
          setGeometry(measured);
        }
      }
      frame = requestAnimationFrame(measure);
    }

    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [engine, boxRef]);

  return geometry;
}

// Uma seta que desliza até o ponto e mostra um anel a cada clique. Não recebe eventos do mouse
function TourCursor({ position, pressCount }) {
  return (
    <div
      className={styles.cursor}
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      data-tour-cursor
      aria-hidden="true"
    >
      <svg className={styles.arrow} width="26" height="30" viewBox="0 0 26 30">
        <path d="M3 2l19 15.5-8.6.9 5 9.3-3.6 1.9-5-9.4L3 26z" />
      </svg>
      {/* key: cada clique recomeça a animação */}
      {pressCount > 0 && <span key={pressCount} className={styles.ring} />}
    </div>
  );
}

function StepStatus({ status, isPreparing, nextTitle }) {
  if (status === "running") {
    return (
      <p className={styles.status}>
        <span className={styles.spinner} aria-hidden="true" />{" "}
        {isPreparing ? "Preparando a apresentação..." : "Demonstrando..."}
      </p>
    );
  }
  if (status === "missing") {
    return (
      <p className={`${styles.status} ${styles.missing}`}>
        Não encontrei este elemento na tela. Pule para seguir.
      </p>
    );
  }
  return (
    <p className={`${styles.status} ${styles.done}`}>
      <Check size={16} aria-hidden /> Concluído{nextTitle && ` · a seguir: ${nextTitle}`}
    </p>
  );
}

// Onde está no roteiro, o texto, a situação da demonstração e os controles.
// position: { x, y } ou null enquanto não foi medida
function TourBox({ ref, engine, state, position }) {
  const { chapters, chapterIndex, stepIndex, status } = state;
  const chapter = chapters[chapterIndex];
  const step = chapter.steps[stepIndex];
  const isFirst = chapterIndex === 0 && stepIndex === 0;
  const isLastOfChapter = stepIndex === chapter.steps.length - 1;
  const nextChapter = isLastOfChapter ? chapters[chapterIndex + 1] : undefined;

  function getNextLabel() {
    if (status === "missing") return "Pular";
    if (!isLastOfChapter) return "Avançar";
    return nextChapter ? "Continuar" : "Concluir";
  }

  return (
    <div
      ref={ref}
      className={styles.box}
      style={position ? { transform: `translate(${position.x}px, ${position.y}px)` } : { visibility: "hidden" }}
      role="dialog"
      aria-label="Apresentação"
      aria-live="polite"
      data-tour-box
    >
      <div className={styles.meta}>
        <span>
          Tela {chapterIndex + 1} de {chapters.length} · Passo {stepIndex + 1} de {chapter.steps.length}
        </span>
        <strong className={styles.chapter}>{chapter.title}</strong>
      </div>

      <h2 className={styles.title}>{step.title}</h2>
      <p className={styles.description}>{step.description}</p>
      <StepStatus status={status} isPreparing={state.isPreparing} nextTitle={nextChapter?.title} />

      <div className={styles.actions}>
        <Button variant="outline" className={styles.action} onClick={engine.previous} disabled={isFirst}>
          Voltar
        </Button>
        <Button variant="outline" className={styles.action} onClick={engine.repeat}>
          Repetir
        </Button>
        <span className={styles.spacer} />
        <Button variant="outline" className={styles.action} onClick={engine.close}>
          Fechar
        </Button>
        <Button className={styles.action} onClick={engine.next}>
          {getNextLabel()}
        </Button>
      </div>
    </div>
  );
}

// O mousedown na camada não chega ao document (o RichSelect aberto fecharia) nem tira o foco do campo
// da tela (o Combobox aberto fecharia)
function keepScreenUntouched(event) {
  event.stopPropagation();
  event.preventDefault();
}

export function TourLayer({ engine }) {
  const boxRef = useRef(null);
  const state = useSyncExternalStore(engine.subscribe, engine.getState);
  const { highlights, box } = useTourGeometry({ engine, boxRef });

  return createPortal(
    <div
      className={[styles.layer, state.isSuspended && styles.suspended].filter(Boolean).join(" ")}
      data-tour-layer
      onMouseDown={keepScreenUntouched}
    >
      <svg className={styles.mask} aria-hidden="true">
        <defs>
          <mask id="tour-mask">
            <rect width="100%" height="100%" fill="white" />
            {highlights.map((rect, index) => (
              <rect key={index} {...rect} rx={HIGHLIGHT_RADIUS} fill="black" />
            ))}
          </mask>
        </defs>
        <rect className={styles.shade} width="100%" height="100%" mask="url(#tour-mask)" />
        {highlights.map((rect, index) => (
          <rect key={index} {...rect} rx={HIGHLIGHT_RADIUS} className={styles.outline} data-tour-highlight />
        ))}
      </svg>

      {state.status === "running" && <div className={styles.block} />}
      <TourBox ref={boxRef} engine={engine} state={state} position={box} />
      <TourCursor position={state.cursor} pressCount={state.pressCount} />
    </div>,
    document.body,
  );
}
