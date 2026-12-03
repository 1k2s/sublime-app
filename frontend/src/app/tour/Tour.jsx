// Tour de apresentação: um cursor fictício demonstra cada tela do sistema. Fica no AppLayout, onde há
// sessão e navegação. Liga o motor (tourEngine) ao React: a rota, o papel do usuário, o teclado, o botão
// "Apresentar" e a camada por cima da tela
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { Play } from "lucide-react";
import { useAuth } from "@/domain/auth/context/useAuth";
import { TOUR_QUERY_KEYS } from "./tourData";
import { createTourEngine } from "./tourEngine";
import { TourLayer } from "./TourLayer";
import { TOUR_SCRIPT } from "./tourScript";
import { clearTourStartRequest, peekTourStartRequest } from "./tourStartRequest";
import styles from "./Tour.module.css";

const SHORTCUTS = {
  ArrowRight: "next",
  ArrowLeft: "previous",
  r: "repeat",
  R: "repeat",
  Escape: "close",
};

// As que mudariam a tela por baixo: letras e números, edição e troca de foco. As do navegador e do
// sistema (F5, F11, Ctrl+...) seguem normais
const SCREEN_KEYS = ["Enter", "Tab", "Backspace", "Delete", "ArrowUp", "ArrowDown", "Home", "End"];

function isInTourLayer(element) {
  return element instanceof Element && element.closest("[data-tour-layer]") !== null;
}

// Alt+P abre; com o tour aberto, → avança, ← volta, R repete e Esc fecha. Ouve a window na fase de
// captura e para o evento ali: o Esc não chega ao Modal (que ouve o document), e as outras teclas não
// mexem no campo que o cursor acabou de focar
function useTourKeyboard({ engine, isActive, onStart }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (!isActive) {
        if (event.altKey && event.code === "KeyP") {
          event.preventDefault();
          onStart();
        }
        return;
      }
      // Alerta do sistema por cima: o teclado é dele
      if (engine.getState().isSuspended) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const command = SHORTCUTS[event.key];
      const changesScreen = event.key.length === 1 || SCREEN_KEYS.includes(event.key);
      if (!command && (!changesScreen || isInTourLayer(event.target))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      // Segurar a tecla não dispara vários passos
      if (command && !event.repeat) engine[command]();
    }

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [engine, isActive, onStart]);
}

// O botão flutuante e as duas opções dele
function TourLauncher({ onStartPage, onStartBeginning }) {
  const [isOpen, setIsOpen] = useState(false);

  function start(startTour) {
    setIsOpen(false);
    startTour();
  }

  return (
    <div className={styles.launcher} data-tour-launcher>
      {isOpen && (
        <div className={styles.options}>
          {onStartPage && (
            <button type="button" className={styles.option} onClick={() => start(onStartPage)}>
              Apresentar esta tela <kbd className={styles.key}>Alt+P</kbd>
            </button>
          )}
          <button type="button" className={styles.option} onClick={() => start(onStartBeginning)}>
            Apresentar desde o início
          </button>
        </div>
      )}
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
      >
        <Play size={16} fill="currentColor" aria-hidden /> Apresentar
      </button>
    </div>
  );
}

export function Tour() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const [engine] = useState(createTourEngine);
  const { isActive } = useSyncExternalStore(engine.subscribe, engine.getState);

  const chapters = useMemo(
    () => TOUR_SCRIPT.chapters.filter((chapter) => chapter.roles.includes(user?.role)),
    [user?.role],
  );
  const currentChapterIndex = chapters.findIndex((chapter) => chapter.route === pathname);

  useEffect(() => {
    engine.connect({
      navigate,
      reloadData: () => TOUR_QUERY_KEYS.forEach((key) => queryClient.resetQueries({ queryKey: [key] })),
      refreshData: () => TOUR_QUERY_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    });
  }, [engine, navigate, queryClient]);

  // Recarregar ou fechar a página com o tour aberto: devolve o que uma tela guarda no navegador (ex: o
  // prestador do lançamento)
  useEffect(() => {
    window.addEventListener("pagehide", engine.close);
    return () => window.removeEventListener("pagehide", engine.close);
  }, [engine]);

  // Saiu do layout (ex: logout): nada do tour continua rodando
  useEffect(() => engine.stop, [engine]);

  const startPage = useCallback(
    () => engine.start(chapters, currentChapterIndex),
    [engine, chapters, currentChapterIndex],
  );
  const startBeginning = useCallback(() => engine.start(chapters, 0), [engine, chapters]);

  useTourKeyboard({ engine, isActive, onStart: startPage });

  // O pedido pela URL (tourStartRequest): a tela do endereço ou, sem capítulo nela, o início. Abre no
  // ciclo seguinte: no StrictMode, a primeira montagem é desfeita (o stop acima) antes da segunda
  useEffect(() => {
    const request = peekTourStartRequest();
    if (!request || chapters.length === 0) return;
    const timer = setTimeout(() => {
      clearTourStartRequest();
      const chapterIndex = chapters.findIndex((chapter) => chapter.route === request.route);
      engine.start(chapters, request.fromBeginning || chapterIndex < 0 ? 0 : chapterIndex);
    });
    return () => clearTimeout(timer);
  }, [engine, chapters]);

  if (isActive) return <TourLayer engine={engine} />;
  if (chapters.length === 0) return null;
  return (
    <TourLauncher onStartPage={currentChapterIndex >= 0 ? startPage : null} onStartBeginning={startBeginning} />
  );
}
