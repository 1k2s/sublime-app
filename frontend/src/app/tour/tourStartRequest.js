// O pedido de apresentação pela URL: "#apresentacao" apresenta a tela do endereço, e
// "?apresentacao=inicio" começa do início. Lido na carga do app (main.jsx), antes do login e do
// redirecionamento inicial, que descartam o hash e a busca; o Tour usa o pedido quando monta
const HASH = "#apresentacao";
const SEARCH_PARAM = "apresentacao";
const FROM_BEGINNING = "inicio";

// { route, fromBeginning }, até o Tour usar
let pending = null;

// Guarda o pedido do endereço e devolve o endereço sem ele (para a URL não reabrir o tour no F5), ou
// null se não há pedido
export function captureTourStartRequest({ pathname, search, hash }) {
  const params = new URLSearchParams(search);
  const fromBeginning = params.get(SEARCH_PARAM) === FROM_BEGINNING;
  if (!fromBeginning && hash !== HASH) return null;

  pending = { route: pathname, fromBeginning };
  params.delete(SEARCH_PARAM);
  const cleanSearch = params.toString();
  const cleanHash = hash === HASH ? "" : hash;
  return `${pathname}${cleanSearch ? `?${cleanSearch}` : ""}${cleanHash}`;
}

export function peekTourStartRequest() {
  return pending;
}

export function clearTourStartRequest() {
  pending = null;
}
