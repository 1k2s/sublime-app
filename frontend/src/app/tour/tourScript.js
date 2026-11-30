// O roteiro do tour: só dados, sem importar componentes. Um capítulo por tela, na ordem do menu.
// Cada passo funciona sozinho a partir da sua "prepare" (voltar, repetir e pular dependem disso): o
// nome de uma preparação da tela, { name, ...opções } ou uma lista delas. "demo" são as ações do cursor
// (tourActions). Nenhuma ação clica num botão que grava: o passo para antes dele.
// Os alvos usam o que a tela já tem (id do campo, papel acessível) e, sem isso, um data-tour; nunca
// classes de estilo.
import { ROLES } from "@/domain/auth/roles";

const ADMIN = ROLES.ADMIN.value;

const SEARCH = 'main input[placeholder^="Buscar"]';
const STATUS_PILL = "main button[aria-pressed]";
const STATUS_PILLS = "main div:has(> button[aria-pressed])";
const TABLE = "main table";
const MODAL = 'main [role="dialog"]';

const OPEN_PANEL = 'main [role="tabpanel"]:not([inert])';
const PERIOD = 'main [role="group"][aria-label="Período"]';
const DASHBOARD_TABS = 'main [role="tablist"]';
const EARNINGS = `${OPEN_PANEL} [aria-live="polite"]`;
const PROVIDER_EARNINGS = `${OPEN_PANEL} section[aria-label="Rendimento por prestador"]`;
const PERIOD_CONSULTATIONS = `${OPEN_PANEL} section[aria-label="Atendimentos do período"]`;
const CHART = `${OPEN_PANEL} [role="img"]`;
const CHART_CARD = `${OPEN_PANEL} section:has([role="img"])`;
const CHART_LEGEND = `${CHART_CARD} ul > li`;
// A série 0 do anel é o trilho
const PAYOUT_SERIES = 1;

const LAUNCH_BAR = 'main section[aria-label="Novo lançamento"]';
const LAUNCH_OPTION = `${LAUNCH_BAR} [role="option"]`;
const TODAY = 'main section[aria-label="Lançamentos de hoje"]';

const PATIENT_PERSONAL_DATA = {
  name: "Mariana Costa Lopes",
  cpf: "529.982.247-25",
  birthDate: "12/03/1991",
  phone: "(16) 99812-3344",
  email: "mariana.lopes@exemplo.com",
};
const PATIENT_ADDRESS = {
  cep: "13560-049",
  street: "Rua Episcopal",
  numberHouse: "1800",
  complement: "Apto 42",
  city: "São Carlos",
};

const dashboard = {
  id: "dashboard",
  title: "Dashboard",
  route: "/dashboard",
  roles: [ADMIN],
  steps: [
    {
      id: "dashboard.period",
      target: PERIOD,
      title: "O período define a tela",
      description: "Hoje, a semana ou o mês: os números, a lista e o gráfico acompanham.",
      presenterNotes: ["O período é pela data do lançamento", "Os limites de cada período vêm do backend"],
      placement: "bottom",
      prepare: { name: "showTab", tab: "summary" },
      demo: [
        { action: "clickText", target: `${PERIOD} button`, text: "Hoje" },
        { action: "wait", ms: 1200 },
        { action: "clickText", target: `${PERIOD} button`, text: "Este mês" },
      ],
    },
    {
      id: "dashboard.numbers",
      target: EARNINGS,
      title: "O repasse em três números",
      description: "O rendimento dos atendimentos, as faltas cobradas e o total a repassar.",
      presenterNotes: ["A falta cobrada também gera repasse", "Os totais vêm somados do backend"],
      placement: "bottom",
      prepare: { name: "showTab", tab: "summary" },
    },
    {
      id: "dashboard.providers",
      target: PROVIDER_EARNINGS,
      title: "Cada prestador, em um clique",
      description: "Escolher um prestador filtra os números e a lista de atendimentos.",
      presenterNotes: ["O prestador só vê o próprio rendimento", "O administrador vê todos"],
      placement: "left",
      prepare: { name: "showTab", tab: "summary" },
      demo: [
        { action: "clickText", target: `${PROVIDER_EARNINGS} button`, text: "Juliana Martins" },
        { action: "highlight", target: EARNINGS },
        { action: "wait", ms: 1400 },
        { action: "clickText", target: `${PROVIDER_EARNINGS} button`, text: "Todos" },
      ],
    },
    {
      id: "dashboard.consultations",
      target: PERIOD_CONSULTATIONS,
      title: "Todo número tem origem",
      description: "A lista mostra os atendimentos que formam o total. Dá para ver só as faltas.",
      presenterNotes: ["Mostra a data do atendimento e a do lançamento", "O valor é gravado no lançamento e não muda depois"],
      placement: "top",
      prepare: { name: "showTab", tab: "summary" },
      demo: [
        { action: "select", target: `${PERIOD_CONSULTATIONS} select`, value: "NO_SHOW" },
        { action: "wait", ms: 1400 },
        { action: "select", target: `${PERIOD_CONSULTATIONS} select`, value: "ALL" },
      ],
    },
    {
      id: "dashboard.panorama",
      target: DASHBOARD_TABS,
      title: "Panorama executivo",
      description: "A segunda aba mostra a composição do repasse em um gráfico.",
      presenterNotes: ["O gráfico só é baixado quando a aba abre"],
      placement: "bottom",
      prepare: { name: "showTab", tab: "summary" },
      demo: [
        { action: "clickText", target: `${DASHBOARD_TABS} button`, text: "Panorama executivo" },
        { action: "chartWait", target: CHART },
        { action: "highlight", target: CHART_CARD },
      ],
    },
    {
      id: "dashboard.chart",
      target: CHART_CARD,
      title: "O gráfico responde",
      description: "Cada fatia se destaca, e o centro mostra o valor dela.",
      presenterNotes: ["Verde: atendimentos. Areia: faltas cobradas", "Os valores também estão em texto, ao lado"],
      placement: "right",
      prepare: { name: "showTab", tab: "panorama" },
      demo: [1, 0].flatMap((dataIndex) => [
        { action: "chartPoint", target: CHART, legend: CHART_LEGEND, seriesIndex: PAYOUT_SERIES, dataIndex },
        { action: "chartHighlight", legend: CHART_LEGEND, dataIndex },
        { action: "wait", ms: 1500 },
      ]),
    },
  ],
};

const patients = {
  id: "patients",
  title: "Pacientes",
  route: "/patients",
  roles: [ADMIN],
  steps: [
    {
      id: "patients.list",
      target: TABLE,
      title: "Todos os pacientes num só lugar",
      description: "A lista reúne contato, cidade e situação de cada paciente da clínica.",
      presenterNotes: ["A mesma tabela é usada em todas as listagens", "A rolagem é da tabela: o cabeçalho fica parado"],
      placement: "bottom",
      prepare: "cleanScreen",
    },
    {
      id: "patients.search",
      target: SEARCH,
      title: "Busca por nome ou CPF",
      description: "A lista filtra enquanto se digita, sem diferenciar acentos.",
      presenterNotes: ["A lista já está carregada: o filtro é imediato"],
      placement: "bottom",
      prepare: "cleanScreen",
      demo: [
        { action: "type", target: SEARCH, text: "debora" },
        { action: "wait", ms: 1400 },
        { action: "clear", target: SEARCH },
      ],
    },
    {
      id: "patients.status",
      target: STATUS_PILLS,
      title: "Ninguém é apagado",
      description: "Um paciente que sai da clínica fica inativo, e o histórico dele continua guardado.",
      presenterNotes: ["Inativar preserva contratos e atendimentos antigos", "O inativo não entra em contrato novo"],
      placement: "bottom",
      prepare: "cleanScreen",
      demo: [
        { action: "clickText", target: STATUS_PILL, text: "Todos" },
        { action: "wait", ms: 900 },
        { action: "clickText", target: STATUS_PILL, text: "Ativos" },
      ],
    },
    {
      id: "patients.details",
      target: TABLE,
      title: "O cadastro completo a um clique",
      description: "A linha abre os dados pessoais, o endereço e quem trouxe o paciente.",
      presenterNotes: ["A origem do paciente define o percentual de repasse do prestador"],
      placement: "right",
      prepare: "cleanScreen",
      demo: [
        { action: "click", target: `${TABLE} tbody tr` },
        { action: "highlight", target: MODAL, replace: true },
      ],
    },
    {
      id: "patients.new",
      target: '[data-tour="patient-new"]',
      title: "Cadastro em três etapas",
      description: "Dados pessoais, endereço e confirmação, com a prévia ao lado.",
      presenterNotes: ["O formulário longo é dividido para não cansar quem cadastra"],
      placement: "left",
      prepare: "cleanScreen",
      demo: [
        { action: "click", target: '[data-tour="patient-new"]' },
        { action: "highlight", target: '[data-tour="patient-form"]', replace: true },
      ],
    },
    {
      id: "patients.personal",
      target: '[data-tour="patient-form"]',
      title: "Os dados pessoais",
      description: "Digitamos só os números: o CPF, a data e o telefone se formatam sozinhos.",
      presenterNotes: [
        "O formato é conferido na tela",
        "A regra que vale, como o CPF repetido, é do backend",
        "A origem do paciente define o repasse",
      ],
      placement: "right",
      prepare: ["openForm", { name: "fillForm", step: 1, values: {} }],
      demo: [
        { action: "type", target: "#name", text: PATIENT_PERSONAL_DATA.name },
        { action: "type", target: "#cpf", text: "52998224725" },
        { action: "type", target: "#birthDate", text: "12031991" },
        { action: "type", target: "#phone", text: "16998123344" },
        { action: "type", target: "#email", text: PATIENT_PERSONAL_DATA.email },
        { action: "select", target: "#referringProviderId" },
      ],
    },
    {
      id: "patients.address",
      target: '[data-tour="patient-form"]',
      title: "O CEP traz o endereço",
      description: "Com o CEP, a rua e a cidade são preenchidas. Completamos o número e o complemento.",
      presenterNotes: ["Consulta ao ViaCEP", "Sem internet, o endereço é digitado normalmente"],
      placement: "right",
      prepare: ["openForm", { name: "fillForm", step: 2, values: PATIENT_PERSONAL_DATA }],
      demo: [
        { action: "type", target: "#cep", text: "13560049" },
        { action: "wait", ms: 1800 },
        { action: "type", target: "#street", text: PATIENT_ADDRESS.street, onlyIfEmpty: true },
        { action: "type", target: "#numberHouse", text: PATIENT_ADDRESS.numberHouse },
        // O CEP também traz um complemento (o trecho da rua)
        { action: "clear", target: "#complement" },
        { action: "type", target: "#complement", text: PATIENT_ADDRESS.complement },
        { action: "type", target: "#city", text: PATIENT_ADDRESS.city, onlyIfEmpty: true },
      ],
    },
    {
      id: "patients.confirmation",
      target: '[data-tour="patient-form"]',
      title: "Conferir antes de salvar",
      description: "A última etapa mostra tudo o que vai ser gravado. Na apresentação, paramos aqui.",
      presenterNotes: ["Nada foi gravado: o tour para antes do botão"],
      placement: "right",
      prepare: [
        "openForm",
        { name: "fillForm", step: 3, values: { ...PATIENT_PERSONAL_DATA, ...PATIENT_ADDRESS } },
      ],
      demo: [{ action: "move", target: '[data-tour="patient-form"] button', text: "Salvar paciente" }],
    },
  ],
};

const consultations = {
  id: "consultations",
  title: "Lançamentos",
  route: "/consultations",
  roles: [ADMIN],
  steps: [
    {
      id: "consultations.bar",
      target: LAUNCH_BAR,
      title: "Lançar um atendimento",
      description: "Uma barra só, pensada para o teclado: digitar, Enter, próximo campo.",
      presenterNotes: ["É a tela mais usada no dia a dia", "Um atendimento por vez, gravado na hora"],
      placement: "bottom",
      prepare: "cleanBar",
    },
    {
      id: "consultations.fill",
      target: LAUNCH_BAR,
      title: "A barra preenchida",
      description: "Prestador, paciente, técnica, duração e status. O contrato é encontrado pelo sistema.",
      presenterNotes: [
        "O valor e o repasse são calculados pelo backend",
        "O aviso de saldo aparece quando as sessões estão acabando",
      ],
      placement: "bottom",
      prepare: "cleanBar",
      demo: [
        { action: "type", target: "#launch-provider", text: "juliana" },
        { action: "clickText", target: LAUNCH_OPTION, text: "Juliana Martins" },
        { action: "type", target: "#launch-patient", text: "debora" },
        { action: "clickText", target: LAUNCH_OPTION, text: "Débora Lins" },
        { action: "type", target: "#launch-technique", text: "rpg" },
        { action: "clickText", target: LAUNCH_OPTION, text: "RPG" },
        { action: "click", target: "#launch-duration" },
        { action: "clickText", target: LAUNCH_OPTION, text: "60 min" },
        { action: "click", target: "#launch-status" },
        { action: "clickText", target: LAUNCH_OPTION, text: "Atendido" },
        { action: "move", target: `${LAUNCH_BAR} button`, text: "Lançar" },
      ],
    },
    {
      id: "consultations.recent",
      target: LAUNCH_BAR,
      title: "Ainda mais rápido",
      description: "Um paciente recente já traz a técnica e a duração do último atendimento.",
      presenterNotes: ["A sugestão aparece em azul, e quem lança confirma"],
      placement: "bottom",
      prepare: { name: "cleanBar", providerId: "1" },
      demo: [{ action: "click", target: `${LAUNCH_BAR} button[title^="Último"]` }],
    },
    {
      id: "consultations.today",
      target: TODAY,
      title: "O dia em um só lugar",
      description: "Os lançamentos de hoje, com o repasse de cada um. Um engano pode ser desfeito.",
      presenterNotes: ["Desfazer não apaga: o registro fica marcado", "No alto, o rendimento do dia"],
      placement: "top",
      prepare: { name: "cleanBar", providerId: "1" },
    },
  ],
};

export const TOUR_SCRIPT = { chapters: [dashboard, patients, consultations] };
