// As cores e as medidas do app: as mesmas do sistema web (os tokens do frontend/src/index.css), para
// o app parecer da mesma família
export const colors = {
  background: "#fbfcfc",
  surface: "#ffffff",
  border: "#e4e9e6",
  // Mais marcada que a dos cartões: a borda dos campos e dos chips, a alça do painel e a linha do tempo
  borderStrong: "#d6ddd8",
  title: "#1f2937",
  text: "#374151",
  muted: "#6b7280",
  primary: "#5f7a58",
  primarySoft: "#dfe8dc",
  primaryStrong: "#496345",
  sand: "#c8a87f",
  sandSoft: "#f0e6d5",
  success: "#2e7d4f",
  successSoft: "#e3f1e8",
  warningText: "#92400e",
  warningSoft: "#fef3c7",
  danger: "#b42318",
  dangerSoft: "#fee2e2",
  info: "#3f6fb5",
  infoSoft: "#eef3fb",
  neutralText: "#4b5563",
  neutralSoft: "#f3f4f6",
  extra: "#d97706",
  // O fundo das telas com cabeçalho verde (um tom abaixo do branco, para os cartões destacarem)
  page: "#f2f5f3",
  // Sobre o verde do cabeçalho: o texto de apoio, a borda dos botões soltos e o trilho do anel
  onPrimaryMuted: "#e6eee3",
  onPrimaryLine: "#a9bea3",
  onPrimaryTrack: "#7f9878",
  // O cinza-azulado do menu do web (--menu-*): o fundo do login e a barra de navegação. O texto de
  // apoio é um tom mais escuro que o --menu-muted, para o contraste mínimo em letra pequena
  menu: "#e6eef1",
  menuText: "#2e422a",
  menuMuted: "#536250",
  menuLine: "#c9d6dc",
  // O botão escuro (o filtro escolhido)
  ink: "#1f2937",
  // A linha das tabelas e o trilho das barras (os do web)
  rowLine: "#e8eef0",
  track: "#eef1ef",
};

// O nome da marca, na fonte do logo (a mesma do web, só o peso 500), carregada no _layout da raiz
export const brandFont = "CormorantGaramond_500Medium";

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 18, sheet: 28, pill: 999 };

export const fontSize = { caption: 12, small: 14, body: 16, title: 20, heading: 26 };

// A sombra dos cartões (iOS usa shadow*; Android, elevation)
export const cardShadow = {
  shadowColor: "#101828",
  shadowOpacity: 0.08,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

// A sombra mais marcada: a barra de navegação flutuante e a folha do login
export const raisedShadow = {
  shadowColor: "#101828",
  shadowOpacity: 0.16,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 8,
};
