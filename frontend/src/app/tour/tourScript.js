// O roteiro do tour: só dados, sem importar componentes. Um capítulo por tela, na ordem do menu.
// Cada passo funciona sozinho a partir da sua "prepare" (voltar, repetir e pular dependem disso): o
// nome de uma preparação da tela, { name, ...opções } ou uma lista delas. "demo" são as ações do cursor
// (tourActions). Nenhuma ação clica num botão que grava: o passo para antes dele (a exceção é a
// liberação de retroativo, que os dados de exemplo simulam só na tela). "screen" ({ id, route }): o
// passo que mostra o efeito em outra tela.
// Os alvos usam o que a tela já tem (id do campo, papel acessível) e, sem isso, um data-tour; nunca
// classes de estilo.
import { addDays, subDays } from "date-fns";
import { ROLES } from "@/domain/auth/roles";
import { toDateInputValue } from "@/shared/utils/date";
import {
  TOUR_AMENDED_CONTRACT,
  TOUR_CONTRACT_BENEFICIARY,
  TOUR_CONTRACT_HOLDER,
  TOUR_FREE_USER,
  TOUR_HISTORY_CONTRACT,
  TOUR_LAUNCH_PATIENT,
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
const STATUS_FILTER = `${PERIOD_CONSULTATIONS} [role="combobox"]`;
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

const OPTION = 'main [role="option"]';
const PRICE_FORM = `${MODAL}:has(#plan-price-form)`;
// O plano e a técnica que o detalhe e o reajuste mostram (do catálogo)
const PRICE_EXAMPLE = { technique: "RPG", plan: "Essencial" };

const PROVIDER_NEW = '[data-tour="provider-new"]';
const PROVIDER_FORM = `${MODAL}[aria-label="Novo prestador"]`;
const RETROACTIVE_GRANT = `${MODAL} [data-tour="retroactive-grant"]`;
// A quantidade liberada no roteiro (o lançamento a usaria toda) e o dia lançado com ela
const RETROACTIVE_COUNT = 1;
const RETROACTIVE_DATE = toDateInputValue(subDays(new Date(), 2));
// A liberação de cada momento: antes de liberar, liberada e já usada (preparação dos exemplos)
const NO_GRANT = { name: "setRetroactiveGrant", providerId: TOUR_PROVIDER.id, allowedCount: 0 };
const GRANTED = { ...NO_GRANT, allowedCount: RETROACTIVE_COUNT };
const GRANT_USED = { ...GRANTED, usedCount: RETROACTIVE_COUNT };
const OPEN_PROVIDER = { name: "openDetails", providerId: TOUR_PROVIDER.id };
// O lançamento na visão do prestador
const RETROACTIVE_LAUNCH = { patient: TOUR_LAUNCH_PATIENT.name, technique: "RPG", duration: "60 min", status: "Atendido" };

const USER_NEW = '[data-tour="user-new"]';
const USER_FORM = `${MODAL}[aria-label="Novo usuário"]`;
const ROLE_FILTER = 'main select[aria-label="Perfil"]';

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
        { action: "clickText", target: `${PROVIDER_EARNINGS} button`, text: TOUR_PROVIDER.name },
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
      // O filtro é um RichSelect: abre a lista e escolhe a opção, como na técnica de Preços
      demo: [
        { action: "click", target: STATUS_FILTER },
        { action: "clickText", target: OPTION, text: "Faltou" },
        { action: "wait", ms: 1400 },
        { action: "click", target: STATUS_FILTER },
        { action: "clickText", target: OPTION, text: "Todos" },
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
      description: "Uma linha por paciente: a situação, o que há a receber, o saldo de atendimentos e o próximo vencimento.",
      presenterNotes: [
        "Os em atraso vêm primeiro",
        "A receber é o que o paciente precisa acertar agora",
        "O saldo de atendimentos é o pago menos o consumido",
      ],
      placement: "bottom",
      prepare: "cleanScreen",
    },
    {
      id: "billing.filters",
      target: STATUS_PILLS,
      title: "Direto ao que precisa de atenção",
      description: "Os filtros separam os em atraso, os em aberto, os que devem e os que têm crédito.",
      presenterNotes: ["Cada filtro mostra quantos pacientes tem"],
      placement: "bottom",
      prepare: "cleanScreen",
      demo: [
        { action: "clickText", target: STATUS_PILL, text: "Em atraso" },
        { action: "wait", ms: 1500 },
        { action: "clickText", target: STATUS_PILL, text: "Todos" },
      ],
    },
  ],
};

const pricing = {
  id: "pricing",
  title: "Preços",
  route: "/pricing",
  roles: [ADMIN],
  steps: [
    {
      id: "pricing.list",
      target: TABLE,
      title: "O preço de cada técnica",
      description: "Uma linha por técnica e plano, com o valor de cada duração.",
      presenterNotes: ["O preço é do grupo de atendimento: vale para todas as técnicas dele", "É o catálogo de verdade"],
      placement: "top",
      prepare: "cleanScreen",
    },
    {
      id: "pricing.technique",
      target: "#technique",
      title: "Direto à técnica",
      description: "Escolher a técnica leva o grupo dela junto, e a tabela mostra só os planos dela.",
      presenterNotes: ["Os grupos separam o preço: individual, especializado, em dupla e em grupo"],
      placement: "bottom",
      prepare: "cleanScreen",
      demo: [
        { action: "click", target: "#technique" },
        { action: "clickText", target: OPTION, text: "Quiropraxia" },
        { action: "highlight", target: "#pricingGroup" },
      ],
    },
    {
      id: "pricing.status",
      target: STATUS_PILLS,
      title: "Um reajuste não apaga",
      description: "O preço antigo fica encerrado, e cada contrato mantém o valor com que foi feito.",
      presenterNotes: ["Vencido: sem reajuste há mais de 12 meses", "O histórico mostra quanto valia em cada período"],
      placement: "bottom",
      prepare: "cleanScreen",
      demo: [
        { action: "clickText", target: STATUS_PILL, text: "Todos" },
        { action: "wait", ms: 1200 },
        { action: "clickText", target: STATUS_PILL, text: "Vigentes" },
      ],
    },
    {
      id: "pricing.details",
      target: TABLE,
      title: "O plano em detalhe",
      description: "A linha abre o valor de cada duração e desde quando ele vale.",
      presenterNotes: ["O contrato usa o valor vigente no dia em que é feito"],
      placement: "top",
      prepare: "cleanScreen",
      demo: [
        { action: "click", target: "#technique" },
        { action: "clickText", target: OPTION, text: PRICE_EXAMPLE.technique },
        { action: "clickText", target: `${TABLE} tbody tr`, text: PRICE_EXAMPLE.plan },
        { action: "highlight", target: MODAL, replace: true },
      ],
    },
    {
      id: "pricing.adjust",
      target: MODAL,
      title: "Reajustar o plano",
      description: "O valor novo vale a partir de hoje. Na apresentação, paramos antes de salvar.",
      presenterNotes: ["O reajuste vale para o grupo todo", "Nada foi gravado: o tour para antes do botão"],
      placement: "left",
      prepare: ["cleanScreen", { name: "openPrice", ...PRICE_EXAMPLE }],
      demo: [
        { action: "clickText", target: `${MODAL} button`, text: "Editar plano" },
        { action: "highlight", target: PRICE_FORM, replace: true },
        { action: "clear", target: `${PRICE_FORM} input` },
        { action: "type", target: `${PRICE_FORM} input`, text: "150,00" },
        { action: "move", target: `${PRICE_FORM} button`, text: "Salvar alterações" },
      ],
    },
  ],
};

const providers = {
  id: "providers",
  title: "Prestadores",
  route: "/providers",
  roles: [ADMIN],
  steps: [
    {
      id: "providers.list",
      target: TABLE,
      title: "Quem atende e quanto recebe",
      description: "Cada prestador tem duas comissões: a padrão e a dos pacientes que ele trouxe.",
      presenterNotes: ["A comissão define o repasse de cada atendimento", "A dos pacientes que trouxe nunca é menor"],
      placement: "bottom",
      prepare: "cleanScreen",
    },
    {
      id: "providers.details",
      target: TABLE,
      title: "O prestador e o acesso dele",
      description: "O detalhe mostra as comissões e o usuário com que ele entra no sistema.",
      presenterNotes: ["Inativar preserva o histórico de atendimentos"],
      placement: "right",
      prepare: "cleanScreen",
      demo: [
        { action: "clickText", target: `${TABLE} tbody tr`, text: TOUR_PROVIDER.name },
        { action: "highlight", target: MODAL, replace: true },
      ],
    },
    {
      id: "providers.retroactive",
      target: RETROACTIVE_GRANT,
      title: "Lançar um dia que passou",
      description: "O prestador só lança com a data de hoje. Uma liberação permite alguns lançamentos atrasados.",
      presenterNotes: [
        "A liberação vale até 23:59 e substitui a anterior",
        "Na apresentação, a liberação é simulada: nada é gravado",
      ],
      placement: "left",
      prepare: [NO_GRANT, OPEN_PROVIDER],
      demo: [
        { action: "clear", target: "#retroactive-grant-count" },
        { action: "type", target: "#retroactive-grant-count", text: String(RETROACTIVE_COUNT) },
        { action: "clickText", target: `${RETROACTIVE_GRANT} button`, text: "Liberar" },
        { action: "waitForElement", target: `${RETROACTIVE_GRANT} strong`, text: `de ${RETROACTIVE_COUNT}` },
      ],
    },
    {
      id: "providers.retroactiveLaunch",
      // O efeito aparece na tela de Lançamentos, como o prestador a vê
      screen: { id: "consultations", route: "/consultations" },
      target: LAUNCH_BAR,
      title: "Na tela do prestador",
      description: `Assim ${TOUR_PROVIDER.name} vê o Lançamento: o retroativo liberado. Preenchemos um atendimento de dois dias atrás.`,
      presenterNotes: [
        "Ao lançar, o retroativo usa a unidade liberada",
        "Nada foi gravado: o tour para antes do botão",
        "O administrador lança em qualquer data",
      ],
      placement: "bottom",
      prepare: [GRANTED, { name: "viewAsProvider", providerId: TOUR_PROVIDER.id }],
      demo: [
        // O saldo fica à vista no botão antes do clique, que o troca pela data
        { action: "move", target: `${LAUNCH_BAR} button`, text: `Retroativo · ${RETROACTIVE_COUNT}` },
        { action: "wait", ms: 1500 },
        { action: "clickText", target: `${LAUNCH_BAR} button`, text: "Retroativo" },
        { action: "fillDate", target: "#launch-date", value: RETROACTIVE_DATE },
        { action: "type", target: "#launch-patient", text: "rafael" },
        { action: "clickText", target: LAUNCH_OPTION, text: RETROACTIVE_LAUNCH.patient },
        { action: "type", target: "#launch-technique", text: "rpg" },
        { action: "clickText", target: LAUNCH_OPTION, text: RETROACTIVE_LAUNCH.technique },
        { action: "click", target: "#launch-duration" },
        { action: "clickText", target: LAUNCH_OPTION, text: RETROACTIVE_LAUNCH.duration },
        { action: "click", target: "#launch-status" },
        { action: "clickText", target: LAUNCH_OPTION, text: RETROACTIVE_LAUNCH.status },
        // Só o cursor: o aviso de sucesso ficaria por cima do tour
        { action: "move", target: `${LAUNCH_BAR} button`, text: "Lançar" },
      ],
    },
    {
      id: "providers.retroactiveUsed",
      target: RETROACTIVE_GRANT,
      title: "A liberação acabou",
      description: "Lançado o atendimento, a unidade liberada é usada: a prestadora volta a lançar só com a data de hoje.",
      presenterNotes: ["A liberação também acaba às 23:59", "Desfazer o lançamento não devolve a unidade"],
      placement: "left",
      prepare: [GRANT_USED, OPEN_PROVIDER],
      demo: [{ action: "waitForElement", target: `${RETROACTIVE_GRANT} p`, text: "Sem liberação" }],
    },
    {
      id: "providers.new",
      target: PROVIDER_NEW,
      title: "Um prestador novo",
      description: "Ele nasce de um usuário de acesso. Na apresentação, paramos antes de cadastrar.",
      presenterNotes: ["Comissão em branco: vale o padrão da clínica", "Nada foi gravado: o tour para antes do botão"],
      placement: "left",
      prepare: "cleanScreen",
      demo: [
        { action: "click", target: PROVIDER_NEW },
        { action: "highlight", target: PROVIDER_FORM, replace: true },
        { action: "select", target: "#userId", text: TOUR_FREE_USER.email },
        { action: "type", target: "#name", text: TOUR_FREE_USER.name },
        { action: "type", target: "#commissionPercentage", text: "35" },
        { action: "type", target: "#referralCommissionPercentage", text: "45" },
        { action: "move", target: `${PROVIDER_FORM} button`, text: "Cadastrar prestador" },
      ],
    },
  ],
};

const users = {
  id: "users",
  title: "Usuários",
  route: "/users",
  roles: [ADMIN],
  steps: [
    {
      id: "users.list",
      target: TABLE,
      title: "Quem acessa o sistema",
      description: "O e-mail de entrada, o perfil e a situação de cada acesso.",
      presenterNotes: ["O administrador vê tudo", "O prestador vê só os lançamentos e o próprio rendimento"],
      placement: "bottom",
      prepare: "cleanScreen",
    },
    {
      id: "users.filters",
      target: ROLE_FILTER,
      title: "Por perfil e por situação",
      description: "Os filtros separam administradores e prestadores, ativos e inativos.",
      presenterNotes: ["Um usuário inativo não entra no sistema"],
      placement: "bottom",
      prepare: "cleanScreen",
      demo: [
        { action: "select", target: ROLE_FILTER, value: ROLES.PROVIDER.value },
        { action: "wait", ms: 1200 },
        { action: "select", target: ROLE_FILTER, value: "ALL" },
        { action: "highlight", target: STATUS_PILLS },
        { action: "clickText", target: STATUS_PILL, text: "Todos" },
        { action: "wait", ms: 1200 },
        { action: "clickText", target: STATUS_PILL, text: "Ativos" },
      ],
    },
    {
      id: "users.details",
      target: TABLE,
      title: "O administrador padrão",
      description: "O primeiro acesso da clínica não pode ser inativado nem mudar de perfil.",
      presenterNotes: ["Assim a clínica nunca fica sem administrador"],
      placement: "right",
      prepare: "cleanScreen",
      demo: [
        { action: "clickText", target: `${TABLE} tbody tr`, text: "admin@exemplo.com" },
        { action: "highlight", target: MODAL, replace: true },
      ],
    },
    {
      id: "users.new",
      target: USER_NEW,
      title: "Um acesso novo",
      description: "E-mail, perfil e uma senha provisória. Na apresentação, paramos antes de cadastrar.",
      presenterNotes: ["No primeiro login, a pessoa troca a senha provisória", "Nada foi gravado: o tour para antes do botão"],
      placement: "left",
      prepare: "cleanScreen",
      demo: [
        { action: "click", target: USER_NEW },
        { action: "highlight", target: USER_FORM, replace: true },
        { action: "type", target: "#email", text: "luiza.campos@exemplo.com" },
        { action: "select", target: "#role", value: ROLES.PROVIDER.value },
        { action: "type", target: "#password", text: "Sublime@2026" },
        { action: "move", target: `${USER_FORM} button`, text: "Cadastrar usuário" },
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
        { action: "type", target: "#launch-provider", text: "bruna" },
        { action: "clickText", target: LAUNCH_OPTION, text: TOUR_PROVIDER.name },
        { action: "type", target: "#launch-patient", text: "rafael" },
        { action: "clickText", target: LAUNCH_OPTION, text: TOUR_LAUNCH_PATIENT.name },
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

export const TOUR_SCRIPT = {
  chapters: [dashboard, patients, contracts, billing, pricing, consultations, providers, users],
};
