import { useEffect, useRef } from "react";

// Registro das telas para o tour de apresentação: cada page (e cada formulário longo) entra enquanto
// está montada, e o motor (app/tour) lê daqui. Fica em shared porque domain não importa de app.
// O id da page é o do capítulo (ex: "patients"); uma parte dela leva o prefixo (ex: "patients.form")
const entries = new Map();

// actionsRef: { current: { captureState, restoreState, preparations } }, sempre com a versão do
// último render. Devolve a função que desfaz o registro (só o próprio: no StrictMode, ou quando um
// formulário troca de key, outro com o mesmo id pode já ter entrado)
function registerTourActions(id, actionsRef) {
  entries.set(id, actionsRef);
  return () => {
    if (entries.get(id) === actionsRef) entries.delete(id);
  };
}

export function findTourActions(id) {
  return entries.get(id)?.current ?? null;
}

// A page primeiro e, depois, as partes dela: é a ordem de restaurar (a page monta o formulário)
export function listChapterActions(chapterId) {
  return [...entries.keys()]
    .filter((id) => id === chapterId || id.startsWith(`${chapterId}.`))
    .sort((first, second) => first.length - second.length)
    .map((id) => ({ id, actions: entries.get(id).current }));
}

// Uma tela se apresenta ao tour: como guardar e devolver o estado dela e como deixá-la pronta para
// um passo. Só registra; nada roda sem o tour aberto.
//   captureState: () => estado              (ao iniciar o tour na tela)
//   restoreState: (estado) => {}            (ao encerrar)
//   preparations: { nome: (options) => {} } (citadas no "prepare" do roteiro)
export function useTourActions(id, actions) {
  const actionsRef = useRef(actions);

  // As funções do último render: assim elas veem o estado atual da tela
  useEffect(() => {
    actionsRef.current = actions;
  });

  useEffect(() => registerTourActions(id, actionsRef), [id]);
}
