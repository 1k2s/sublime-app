// O roteiro do tour: só dados, sem importar componentes. Um capítulo por tela, na ordem do menu.
// Cada passo funciona sozinho a partir da sua "prepare" (voltar, repetir e pular dependem disso): o
// nome de uma preparação da tela, { name, ...opções } ou uma lista delas. "demo" são as ações do cursor
// (tourActions). Nenhuma ação clica num botão que grava: o passo para antes dele.
// Os alvos usam o que a tela já tem (id do campo, papel acessível) e, sem isso, um data-tour; nunca
// classes de estilo.
import { addDays } from "date-fns";
import { ROLES } from "@/domain/auth/roles";
import { toDateInputValue } from "@/shared/utils/date";
import {
  TOUR_AMENDED_CONTRACT,
  TOUR_CONTRACT_BENEFICIARY,
  TOUR_CONTRACT_HOLDER,
  TOUR_HISTORY_CONTRACT,
  TOUR_PROVIDER,
} from "./tourData";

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

const CONTRACT_NEW = '[data-tour="contract-new"]';
const CONTRACT_MODAL = `${MODAL}[aria-label="Novo contrato"]`;
const AMENDMENT_MODAL = `${MODAL}[aria-label^="Aditivo"]`;
const REVIEW_MODAL = `${MODAL}[aria-label^="Revisar aditivo"]`;
const CONTRACT_OPTION = `${CONTRACT_MODAL} [role="option"]`;
const VERSIONS = `${MODAL} ol[aria-label="Versões do contrato"]`;
const CONTRACT_RESULT = '[data-tour="contract-result"]';
// O resultado em dia: a prévia não está recalculando
const CONTRACT_RESULT_READY = `${CONTRACT_RESULT}[aria-busy="false"]`;

// A seção do formulário que tem o campo
function sectionOf(modal, field) {
  return `${modal} section:has(${field})`;
}

function itemField(label, itemNumber) {
  return `select[aria-label="${label} do item ${itemNumber}"]`;
}

// O que cada passo do contrato encontra já preenchido: o que os anteriores demonstraram
const CONTRACT_PEOPLE = {
  patient: pickPerson(TOUR_CONTRACT_HOLDER),
  beneficiary: pickPerson(TOUR_CONTRACT_BENEFICIARY),
};
const CONTRACT_WITH_PLAN = { ...CONTRACT_PEOPLE, planName: "Evolução Familiar" };
const CONTRACT_WITH_ITEMS = {
  ...CONTRACT_WITH_PLAN,
  items: [{ techniqueName: "RPG", durationMinutes: "60", frequency: "ONCE_A_WEEK" }],
};
const CONTRACT_START = toDateInputValue(new Date());
const CONTRACT_FIRST_DUE = toDateInputValue(addDays(new Date(), 10));
const CONTRACT_COMPLETE = {
  ...CONTRACT_WITH_ITEMS,
  startDate: CONTRACT_START,
  paymentMethod: "PIX",
  installments: "2",
  firstDueDate: CONTRACT_FIRST_DUE,
};
const AMENDMENT_ITEM = { techniqueName: "Quiropraxia", durationMinutes: "30", frequency: "ONCE_A_WEEK" };
const OPEN_AMENDMENT = ["cleanScreen", { name: "openAmendment", contractId: TOUR_AMENDED_CONTRACT.id }];

function pickPerson({ id, name, cpf }) {
  return { id, name, cpf };
}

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

const contracts = {
  id: "contracts",
  title: "Contratos",
  route: "/contracts",
  roles: [ADMIN],
  steps: [
    {
      id: "contracts.list",
      target: TABLE,
      title: "O que cada paciente contratou",
      description: "Titular, plano, itens, vigência e valor de cada contrato, numa linha só.",
      presenterNotes: ["Um contrato pode ter beneficiário", "A lista mostra sempre a versão atual"],
      placement: "bottom",
      prepare: "cleanScreen",
    },
    {
      id: "contracts.status",
      target: STATUS_PILLS,
      title: "Vigente, vencido ou encerrado",
      description: "O contrato que termina com saldo fica vencido; com tudo acertado, fica encerrado.",
      presenterNotes: ["O status é calculado pelo backend, com o saldo da conta", "Um contrato cancelado não some"],
      placement: "bottom",
      prepare: "cleanScreen",
      demo: [
        { action: "clickText", target: STATUS_PILL, text: "Vencidos" },
        { action: "wait", ms: 1200 },
        { action: "clickText", target: STATUS_PILL, text: "Todos" },
        { action: "wait", ms: 1200 },
        { action: "clickText", target: STATUS_PILL, text: "Vigentes" },
      ],
    },
    {
      id: "contracts.details",
      target: TABLE,
      title: "O contrato por inteiro",
      description: "A linha abre os itens, as sessões, o valor e o calendário das parcelas.",
      presenterNotes: ["O preço fica travado: um reajuste não muda o contrato", "Daqui se chega à conta do paciente"],
      placement: "right",
      prepare: "cleanScreen",
      demo: [
        { action: "clickText", target: `${TABLE} tbody tr`, text: TOUR_HISTORY_CONTRACT.patientName },
        { action: "highlight", target: MODAL, replace: true },
      ],
    },
    {
      id: "contracts.history",
      target: MODAL,
      title: "Cada mudança vira uma versão",
      description: "O histórico guarda o contrato original e os aditivos, com o que mudou marcado.",
      presenterNotes: ["O aditivo não altera o contrato: cria uma versão nova"],
      placement: "left",
      prepare: ["cleanScreen", { name: "openDetails", contractId: TOUR_HISTORY_CONTRACT.id }],
      demo: [
        { action: "clickText", target: `${MODAL} [role="tab"]`, text: "Histórico" },
        { action: "waitForElement", target: VERSIONS },
        { action: "wait", ms: 1400 },
        { action: "clickText", target: `${VERSIONS} button`, text: "Original" },
        { action: "wait", ms: 1200 },
      ],
    },
    {
      id: "contracts.new",
      target: CONTRACT_NEW,
      title: "Um contrato novo",
      description: "O formulário segue a ordem da conversa com o paciente.",
      presenterNotes: ["Paciente, plano, itens, vigência e pagamento"],
      placement: "left",
      prepare: "cleanScreen",
      demo: [
        { action: "click", target: CONTRACT_NEW },
        { action: "highlight", target: CONTRACT_MODAL, replace: true },
      ],
    },
    {
      id: "contracts.people",
      // Pelo rótulo: a busca sai da tela depois da escolha
      target: sectionOf(CONTRACT_MODAL, 'label[for="contract-patient"]'),
      title: "Titular e beneficiário",
      description: "Quem responde pelo contrato e, se houver, quem mais usa as sessões.",
      presenterNotes: ["A busca é por nome ou CPF", "O titular não aparece na busca do beneficiário"],
      placement: "right",
      prepare: ["openForm", { name: "fillForm" }],
      demo: [
        { action: "type", target: "#contract-patient", text: "eduardo" },
        { action: "clickText", target: CONTRACT_OPTION, text: TOUR_CONTRACT_HOLDER.name },
        { action: "type", target: "#contract-beneficiary", text: "fernanda" },
        { action: "clickText", target: CONTRACT_OPTION, text: TOUR_CONTRACT_BENEFICIARY.name },
      ],
    },
    {
      id: "contracts.plan",
      target: sectionOf(CONTRACT_MODAL, "#contract-plan"),
      title: "O plano define o preço",
      description: "Pacotes de sessões ou mensalidades, na versão individual ou familiar.",
      presenterNotes: ["Trocar o plano mantém os itens e atualiza os valores"],
      placement: "left",
      prepare: ["openForm", { name: "fillForm", ...CONTRACT_PEOPLE }],
      demo: [
        { action: "clickText", target: `${CONTRACT_MODAL} [role="radio"]`, text: "Familiar" },
        { action: "click", target: "#contract-plan" },
        { action: "clickText", target: CONTRACT_OPTION, text: CONTRACT_WITH_PLAN.planName },
      ],
    },
    {
      id: "contracts.items",
      target: sectionOf(CONTRACT_MODAL, itemField("Técnica", 1)),
      title: "Os itens do contrato",
      description: "A técnica, a duração e a frequência. O valor da sessão vem da tabela de preços.",
      presenterNotes: ["Um item por grupo de preço", "O preço nunca é digitado"],
      placement: "top",
      prepare: ["openForm", { name: "fillForm", ...CONTRACT_WITH_PLAN }],
      demo: [
        { action: "select", target: itemField("Técnica", 1), text: "RPG" },
        { action: "select", target: itemField("Duração", 1), value: "60" },
        { action: "select", target: itemField("Frequência", 1), value: "ONCE_A_WEEK" },
      ],
    },
    {
      id: "contracts.term",
      target: sectionOf(CONTRACT_MODAL, "#contract-start-date"),
      title: "Vigência e pagamento",
      description: "Informamos o início, a forma de pagamento, as parcelas e o primeiro vencimento.",
      presenterNotes: ["O fim não é digitado: sai do plano e da frequência", "O máximo de parcelas são os meses do contrato"],
      placement: "top",
      prepare: ["openForm", { name: "fillForm", ...CONTRACT_WITH_ITEMS }],
      demo: [
        { action: "fillDate", target: "#contract-start-date", value: CONTRACT_START },
        { action: "select", target: "#contract-payment", value: "PIX" },
        { action: "select", target: "#contract-installments", value: "2" },
        { action: "fillDate", target: "#contract-first-due-date", value: CONTRACT_FIRST_DUE },
      ],
    },
    {
      id: "contracts.result",
      target: CONTRACT_RESULT,
      title: "O resultado, sempre à vista",
      description: "O fim, o valor total e as parcelas. Na apresentação, paramos antes de criar.",
      presenterNotes: ["Os valores são calculados pelo backend, sem gravar", "Nada foi gravado: o tour para antes do botão"],
      placement: "top",
      prepare: ["openForm", { name: "fillForm", ...CONTRACT_COMPLETE }],
      demo: [
        { action: "waitForElement", target: CONTRACT_RESULT_READY },
        { action: "move", target: `${CONTRACT_RESULT} button`, text: "Criar contrato" },
      ],
    },
    {
      id: "contracts.amendment",
      target: MODAL,
      title: "Mudar sem perder o combinado",
      description: "Um contrato em andamento muda por aditivo, a partir do detalhe dele.",
      presenterNotes: ["Titular, plano e início não mudam no aditivo"],
      placement: "left",
      prepare: ["cleanScreen", { name: "openDetails", contractId: TOUR_AMENDED_CONTRACT.id }],
      demo: [
        { action: "clickText", target: `${MODAL} button`, text: "Editar" },
        { action: "highlight", target: AMENDMENT_MODAL, replace: true },
      ],
    },
    {
      id: "contracts.amendmentItem",
      target: sectionOf(AMENDMENT_MODAL, itemField("Técnica", 1)),
      title: "Incluir um item",
      description: "O item novo entra com o preço de hoje; o que já estava contratado mantém o dele.",
      presenterNotes: ["O saldo de sessões soma todas as versões", "O rodapé mostra o antes e o depois"],
      placement: "top",
      prepare: OPEN_AMENDMENT,
      demo: [
        { action: "clickText", target: `${AMENDMENT_MODAL} button`, text: "Adicionar item" },
        { action: "select", target: itemField("Técnica", 2), text: AMENDMENT_ITEM.techniqueName },
        { action: "select", target: itemField("Duração", 2), value: AMENDMENT_ITEM.durationMinutes },
        { action: "select", target: itemField("Frequência", 2), value: AMENDMENT_ITEM.frequency },
        { action: "waitForElement", target: CONTRACT_RESULT_READY },
        { action: "highlight", target: CONTRACT_RESULT },
      ],
    },
    {
      id: "contracts.amendmentReview",
      target: CONTRACT_RESULT,
      title: "Revisar antes de confirmar",
      description: "A revisão mostra só o que muda. Na apresentação, paramos antes de confirmar.",
      presenterNotes: ["Nada foi gravado: o tour para antes do botão"],
      placement: "top",
      prepare: [...OPEN_AMENDMENT, { name: "fillForm", addedItems: [AMENDMENT_ITEM] }],
      demo: [
        { action: "waitForElement", target: CONTRACT_RESULT_READY },
        { action: "clickText", target: `${CONTRACT_RESULT} button`, text: "Prosseguir" },
        { action: "highlight", target: REVIEW_MODAL, replace: true },
        { action: "move", target: `${REVIEW_MODAL} button`, text: "Confirmar aditivo" },
      ],
    },
  ],
};

const billing = {
  id: "billing",
  title: "Financeiro",
  route: "/billing",
  roles: [ADMIN],
  steps: [
    {
      id: "billing.list",
      target: TABLE,
      title: "Quem deve e quem pagou",
      description: "Uma linha por paciente: o saldo, o próximo vencimento e a situação da conta.",
      presenterNotes: ["Os atrasados vêm primeiro", "O saldo é o pago menos o devido"],
      placement: "bottom",
      prepare: "cleanScreen",
    },
    {
      id: "billing.filters",
      target: STATUS_PILLS,
      title: "Direto ao que precisa de atenção",
      description: "Os filtros separam os atrasados, os que devem e os que têm crédito.",
      presenterNotes: ["Cada filtro mostra quantos pacientes tem"],
      placement: "bottom",
      prepare: "cleanScreen",
      demo: [
        { action: "clickText", target: STATUS_PILL, text: "Atrasados" },
        { action: "wait", ms: 1200 },
        { action: "clickText", target: STATUS_PILL, text: "Com crédito" },
        { action: "wait", ms: 1200 },
        { action: "clickText", target: STATUS_PILL, text: "Todos" },
      ],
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
      prepare: { name: "cleanBar", providerId: String(TOUR_PROVIDER.id) },
      demo: [{ action: "click", target: `${LAUNCH_BAR} button[title^="Último"]` }],
    },
    {
      id: "consultations.today",
      target: TODAY,
      title: "O dia em um só lugar",
      description: "Os lançamentos de hoje, com o repasse de cada um. Um engano pode ser desfeito.",
      presenterNotes: ["Desfazer não apaga: o registro fica marcado", "No alto, o rendimento do dia"],
      placement: "top",
      prepare: { name: "cleanBar", providerId: String(TOUR_PROVIDER.id) },
    },
  ],
};

export const TOUR_SCRIPT = { chapters: [dashboard, patients, contracts, billing, consultations] };
