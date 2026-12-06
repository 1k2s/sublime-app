// Os dados de exemplo do tour: com ele aberto, as leituras destas rotas são respondidas aqui, no formato
// dos DTOs da API, e nada vem do banco nem vai para ele. O catálogo (técnicas, planos, preços) vem da API,
// procurado pelo nome, e os valores dos contratos, da prévia do backend. As datas são relativas ao dia, e
// os totais são somados dos mesmos atendimentos e parcelas que aparecem: só aqui o front soma, porque não
// há backend por trás de um exemplo
import { addDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subDays } from "date-fns";
import { getContractPreview } from "@/domain/contract/api/contractApi";
import { getTechniquePrices, listPlans, listTechniques } from "@/domain/pricing/api/pricingApi";

// As chaves do TanStack Query que mostram estes dados: trocadas ao abrir e ao fechar o tour
export const TOUR_QUERY_KEYS = ["patients", "providers", "consultations", "contracts", "billing", "users"];

// Os ids de exemplo começam aqui, longe dos do banco
const FIRST_ID = 9001;
const FIRST_USER_ID = FIRST_ID + 100;

// As pessoas que a demonstração ao vivo usa (a prestadora Bruna, o Rafael e o Gustavo) estão aqui, com os
// mesmos nomes da massa de teste da homologação: o tour e a demonstração contam a mesma história
const PROVIDERS = ["Bruna Tavares Moreira", "Carlos Eduardo Nunes", "Camila Nogueira"].map((name, index) => ({
  id: FIRST_ID + index,
  userId: FIRST_USER_ID + index,
  name,
  commissionPercentage: 40,
  referralCommissionPercentage: 45,
  active: true,
}));

function toEmail(name) {
  return `${name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/ /g, ".")}@exemplo.com`;
}

// Os usuários dos prestadores, nos ids que eles citam, e mais quatro: dois administradores, um usuário
// que ainda não virou prestador (o cadastro de prestador o oferece) e um inativo
const USERS = [
  ...PROVIDERS.map(({ userId, name }) => ({ id: userId, email: toEmail(name), role: "PROVIDER", active: true })),
  { email: "admin@exemplo.com", role: "ADMIN", active: true, defaultAdmin: true },
  { email: "recepcao@exemplo.com", role: "ADMIN", active: true },
  { email: toEmail("Henrique Lima"), role: "PROVIDER", active: true },
  { email: toEmail("Paula Ramos"), role: "PROVIDER", active: false },
].map((user, index) => ({ id: FIRST_USER_ID + index, defaultAdmin: false, ...user }));

// [nome, CPF, nascimento, telefone, rua, número, prestador que trouxe (a posição), ativo]
const PATIENTS = [
  ["Ana Beatriz Rocha", "48033617291", "1983-12-30", "16987136620", "Rua Treze de Maio", "388", null, true],
  ["Débora Lins", "90711354608", "1996-02-23", "16991078834", "Avenida São Carlos", "2310", 0, true],
  ["Eduardo Prado", "64520098172", "1969-09-08", "16984205561", "Rua Conde do Pinhal", "915", null, true],
  ["Fernanda Alves", "21195863024", "1992-05-15", "16999501147", "Rua Dona Alexandrina", "1204", 1, true],
  ["Gustavo Martins Teixeira", "31844290715", "1987-10-16", "16996312210", "Rua Episcopal", "1820", null, true],
  ["Larissa Moura", "52607184933", "2001-01-18", "16992240617", "Rua Padre Teixeira", "630", null, false],
  ["Lucas Menezes", "05277138940", "1975-11-19", "16988450172", "Rua Sete de Setembro", "742", null, true],
  ["Rafael Almeida Souza", "71825340617", "1992-07-22", "16993458120", "Rua Marechal Deodoro", "1450", null, true],
].map(([name, cpf, birthDate, phone, street, numberHouse, providerIndex, active], index) => ({
  id: FIRST_ID + index,
  name,
  cpf,
  birthDate,
  phone,
  email: `${name.split(" ")[0].normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()}@exemplo.com`,
  address: { street, numberHouse, complement: null, city: "São Carlos", cep: "13560049" },
  referringProviderId: PROVIDERS[providerIndex]?.id ?? null,
  referringProviderName: PROVIDERS[providerIndex]?.name ?? null,
  active,
}));

function findPatient(name) {
  return PATIENTS.find((patient) => patient.name === name);
}

const RPG = { technique: "RPG", durationMinutes: 60, frequency: "ONCE_A_WEEK" };
const CHIROPRACTIC = { technique: "Quiropraxia", durationMinutes: 30, frequency: "ONCE_A_WEEK" };
const MASSAGE = { technique: "Massoterapia", durationMinutes: 30, frequency: "ONCE_A_WEEK" };
const PILATES = { technique: "Pilates Individual", durationMinutes: 60, frequency: "TWICE_A_WEEK" };
const GROUP_PILATES = { technique: "Pilates em Grupo", groupPlan: "Trimestral", weeklyFrequency: 2 };

// versions: da original à atual (id, itens, parcelas e há quantos dias foi criada). As parcelas pagas
// (paidInstallments) e as sessões usadas por item (usedSessions) são da versão atual. Um aditivo aqui é
// sempre de antes do primeiro pagamento: a prévia do cadastro não desconta o já pago
const CONTRACTS = [
  {
    patient: "Gustavo Martins Teixeira",
    plan: "Evolução",
    startDaysAgo: 28,
    firstDueInDays: -5,
    paymentMethod: "PIX",
    versions: [
      { id: FIRST_ID, createdDaysAgo: 28, items: [RPG] },
      { id: FIRST_ID + 1, createdDaysAgo: 20, items: [RPG, CHIROPRACTIC] },
    ],
    paidInstallments: 1,
    usedSessions: [4, 2],
  },
  {
    patient: "Lucas Menezes",
    plan: "Transformação",
    startDaysAgo: 50,
    paymentMethod: "CREDIT_CARD",
    versions: [{ id: FIRST_ID + 2, createdDaysAgo: 50, items: [PILATES] }],
    paidInstallments: 1,
    usedSessions: [12],
  },
  {
    patient: "Débora Lins",
    plan: "Evolução",
    startDaysAgo: 10,
    firstDueInDays: 15,
    paymentMethod: "PIX",
    versions: [{ id: FIRST_ID + 3, createdDaysAgo: 10, installments: 2, items: [RPG] }],
    paidInstallments: 0,
    usedSessions: [1],
  },
  {
    patient: "Fernanda Alves",
    beneficiary: "Ana Beatriz Rocha",
    plan: "Evolução Familiar",
    startDaysAgo: 70,
    paymentMethod: "DEBIT_CARD",
    versions: [{ id: FIRST_ID + 4, createdDaysAgo: 70, items: [RPG] }],
    paidInstallments: 3,
    usedSessions: [11],
  },
  {
    patient: "Ana Beatriz Rocha",
    plan: "Trimestral",
    startDaysAgo: 40,
    paymentMethod: "PIX",
    versions: [{ id: FIRST_ID + 5, createdDaysAgo: 40, items: [GROUP_PILATES] }],
    paidInstallments: 2,
    usedSessions: [10],
  },
  {
    patient: "Larissa Moura",
    plan: "Evolução",
    startDaysAgo: 150,
    paymentMethod: "PIX",
    versions: [{ id: FIRST_ID + 6, createdDaysAgo: 150, items: [MASSAGE] }],
    paidInstallments: 2,
    usedSessions: [10],
  },
  {
    patient: "Lucas Menezes",
    plan: "Essencial",
    startDaysAgo: 120,
    paymentMethod: "PIX",
    versions: [{ id: FIRST_ID + 7, createdDaysAgo: 120, items: [MASSAGE] }],
    paidInstallments: 1,
    usedSessions: [4],
  },
  {
    patient: "Débora Lins",
    plan: "Essencial",
    startDaysAgo: 90,
    canceledDaysAgo: 85,
    paymentMethod: "PIX",
    versions: [{ id: FIRST_ID + 8, createdDaysAgo: 90, items: [CHIROPRACTIC] }],
    paidInstallments: 0,
    usedSessions: [0],
  },
  // O da demonstração ao vivo: 12 sessões, 3 parcelas, a 1ª paga e 6 sessões feitas (usou mais do que
  // pagou, mas em dia: a 2ª parcela não venceu)
  {
    patient: "Rafael Almeida Souza",
    plan: "Evolução",
    startDaysAgo: 20,
    paymentMethod: "PIX",
    versions: [{ id: FIRST_ID + 9, createdDaysAgo: 20, installments: 3, items: [RPG] }],
    paidInstallments: 1,
    usedSessions: [6],
  },
];

// O que o roteiro cita
export const TOUR_PROVIDER = PROVIDERS[0];
export const TOUR_CONTRACT_HOLDER = findPatient("Eduardo Prado");
export const TOUR_CONTRACT_BENEFICIARY = findPatient("Fernanda Alves");
export const TOUR_HISTORY_CONTRACT = { id: FIRST_ID + 1, patientName: "Gustavo Martins Teixeira" };
export const TOUR_AMENDED_CONTRACT = { id: FIRST_ID + 3, patientName: "Débora Lins" };
// O paciente dos lançamentos, o mesmo da demonstração ao vivo
export const TOUR_LAUNCH_PATIENT = findPatient("Rafael Almeida Souza");
// O usuário ainda sem prestador, que o cadastro de prestador oferece
export const TOUR_FREE_USER = { email: toEmail("Henrique Lima"), name: "Henrique Lima" };

const SERVICES = [RPG, PILATES, CHIROPRACTIC, MASSAGE];
const SERVICES_PLAN = "Evolução";

const HISTORY_DAYS = 35;
const CONSULTATIONS_PER_DAY = 5;
const CONSULTATIONS_TODAY = 8;
const LOW_REMAINING_SESSIONS = 2;

const NO_EXTENSION_MESSAGE = "Na apresentação, a prorrogação não é calculada.";
const AMENDMENT_MESSAGE = `Na apresentação, o aditivo é demonstrado no contrato de ${TOUR_AMENDED_CONTRACT.patientName}.`;

function toIsoDate(date) {
  return format(date, "yyyy-MM-dd");
}

function sumMoney(values) {
  return Math.round(values.reduce((total, value) => total + Number(value) * 100, 0)) / 100;
}

// Guarda a Promise da primeira chamada; se ela falhar, a próxima tenta de novo
function once(load) {
  let promise = null;
  return () => {
    promise ??= load().catch((error) => {
      promise = null;
      throw error;
    });
    return promise;
  };
}

function getStatus(index) {
  if (index % 9 === 4) return "NO_SHOW";
  if (index % 14 === 10) return "CANCELED_LATE";
  return "ATTENDED";
}

// As técnicas citadas acima, com os preços, e os planos: do catálogo, pelo nome
async function loadCatalog() {
  const names = new Set([RPG, CHIROPRACTIC, MASSAGE, PILATES, GROUP_PILATES].map(({ technique }) => technique));
  const [allTechniques, plans] = await Promise.all([listTechniques(), listPlans()]);
  const techniques = allTechniques.filter(({ name, active }) => active && names.has(name));
  const pricesByTechnique = new Map(
    await Promise.all(techniques.map(async ({ id, name }) => [name, (await getTechniquePrices(id)).prices])),
  );

  // A técnica e a linha de preço de um item, ou null se o catálogo não tem mais
  function resolveItem(item, planName) {
    const technique = techniques.find(({ name }) => name === item.technique);
    const line = pricesByTechnique
      .get(item.technique)
      ?.find(
        (price) =>
          price.planName === (item.groupPlan ?? planName) &&
          (item.groupPlan
            ? price.weeklyFrequency === item.weeklyFrequency
            : price.durationMinutes === item.durationMinutes),
      );
    return technique && line ? { item, technique, line } : null;
  }

  return { findPlan: (name) => plans.find((plan) => plan.name === name) ?? null, resolveItem };
}

function toItemRequest({ item, technique, line }) {
  return item.groupPlan
    ? { techniqueId: technique.id, sessionFrequencyPriceId: line.id }
    : { techniqueId: technique.id, sessionDurationPriceId: line.id, frequency: item.frequency };
}

function toItemResponse({ item, technique, line }, id, value) {
  return {
    id,
    pricingGroupId: technique.pricingGroupId,
    pricingGroupName: technique.pricingGroupName,
    techniqueId: technique.id,
    techniqueName: technique.name,
    sessionDurationPriceId: item.groupPlan ? null : line.id,
    sessionFrequencyPriceId: item.groupPlan ? line.id : null,
    planId: line.planId,
    planName: line.planName,
    durationMinutes: line.durationMinutes ?? null,
    weeklyFrequency: line.weeklyFrequency ?? null,
    frequency: item.frequency ?? null,
    sessionValue: value.sessionValue,
    sessionCount: value.sessionCount,
    totalValue: value.totalValue,
  };
}

// A conta de um contrato pela versão atual: o devido são as sessões usadas e, no Grupo, as mensalidades
// vencidas; um contrato que terminou não tem parcela em atraso nem a vencer
function toAccount({ contract, paidInstallments, usedSessions }, today) {
  const schedule = contract.installmentSchedule;
  const isCharging = contract.active && contract.endDate >= today;
  const unpaid = isCharging ? schedule.slice(paidInstallments) : [];
  const overdue = unpaid.filter(({ dueDate }) => dueDate < today);
  const next = overdue[0] ?? unpaid[0] ?? null;
  const dueByItem = contract.items.map((item, index) =>
    item.frequency
      ? usedSessions[index] * item.sessionValue
      : sumMoney(schedule.filter(({ dueDate }) => dueDate <= today).map(({ value }) => value)),
  );
  const due = sumMoney(dueByItem);
  const paid = sumMoney(schedule.slice(0, paidInstallments).map(({ value }) => value));
  return { due, paid, balance: sumMoney([paid, -due]), overdue, next };
}

function getContractStatus({ contract, balance }, today) {
  if (!contract.active) return "CANCELED";
  if (contract.endDate >= today) return "CURRENT";
  return balance === 0 ? "CLOSED" : "EXPIRED";
}

// A situação de uma conta, como a do backend (PatientSituation): no contrato vigente, o em atraso (as
// parcelas vencidas); no terminado, o saldo (devendo ou com crédito). Os exemplos não têm sessão fora
// do contrato nem avulso, então não há "em aberto". [{ kind, amount }]
function situationOf(account, today) {
  const { contract, balance, overdue } = account;
  if (contract.active && contract.endDate >= today) {
    return overdue.length > 0 ? [{ kind: "LATE", amount: sumMoney(overdue.map(({ value }) => value)) }] : [];
  }
  if (balance < 0) return [{ kind: "OWING", amount: -balance }];
  return balance > 0 ? [{ kind: "CREDIT", amount: balance }] : [];
}

// Os casos na ordem da prioridade (o primeiro é o status do paciente)
const SITUATION_KINDS = ["LATE", "OWING", "OPEN", "CREDIT"];

// A linha de um paciente na lista do Financeiro (AccountListItemResponseDTO)
function toAccountRow(patient, accounts, today) {
  const situation = accounts.flatMap((account) => situationOf(account, today));
  const situationKinds = SITUATION_KINDS.filter((kind) => situation.some((item) => item.kind === kind));
  const overdue = accounts.flatMap((account) => account.overdue);
  const overdueAmount = sumMoney(overdue.map(({ value }) => value));
  const byDate = (first, second) => first.dueDate.localeCompare(second.dueDate);
  const [oldestOverdue] = [...overdue].sort(byDate);
  const [next] = accounts.flatMap((account) => account.next ?? []).sort(byDate);
  return {
    patientId: patient.id,
    patientName: patient.name,
    patientActive: patient.active,
    contracts: accounts.map(({ contract }) => ({
      contractId: contract.id,
      planName: contract.planName,
      amendmentNumber: contract.amendmentNumber,
      active: contract.active,
      status: contract.status,
    })),
    due: sumMoney(accounts.map((account) => account.due)),
    paid: sumMoney(accounts.map((account) => account.paid)),
    balance: sumMoney(accounts.map((account) => account.balance)),
    receivable: sumMoney(situation.filter(({ kind }) => kind !== "CREDIT").map(({ amount }) => amount)),
    situationKinds,
    status: situationKinds[0] ?? "UP_TO_DATE",
    hasOverdue: overdue.length > 0,
    overdueCount: overdue.length,
    overdueAmount,
    oldestOverdueDate: oldestOverdue?.dueDate ?? null,
    nextDue: next ? { dueDate: next.dueDate, amount: next.value } : null,
    warnings: oldestOverdue
      ? [{ type: "OVERDUE_INSTALLMENTS", count: overdue.length, amount: overdueAmount, date: oldestOverdue.dueDate }]
      : [],
  };
}

// Os em atraso, do vencimento mais antigo; os devendo e os em aberto, do maior a receber; os outros,
// por nome
function compareAccountRows(first, second) {
  const rank = ({ status }) => ["LATE", "OWING", "OPEN"].indexOf(status) + 1 || 4;
  if (rank(first) !== rank(second)) return rank(first) - rank(second);
  if (first.status === "LATE") return first.oldestOverdueDate.localeCompare(second.oldestOverdueDate);
  if (first.status === "OWING" || first.status === "OPEN") return second.receivable - first.receivable;
  return first.patientName.localeCompare(second.patientName, "pt-BR");
}

function buildConsultation({ index, day, slot, services }) {
  const patients = PATIENTS.filter((patient) => patient.active);
  const patient = patients[index % patients.length];
  const provider = PROVIDERS[(index + Math.floor(index / 5)) % PROVIDERS.length];
  const { item, technique, line } = services[(index + Math.floor(index / 7)) % services.length];
  const percentage =
    patient.referringProviderId === provider.id ? provider.referralCommissionPercentage : provider.commissionPercentage;
  return {
    id: FIRST_ID + index,
    patientId: patient.id,
    patientName: patient.name,
    contractId: patient.id,
    providerId: provider.id,
    providerName: provider.name,
    launchedByUserId: provider.userId,
    techniqueId: technique.id,
    techniqueName: technique.name,
    durationMinutes: item.durationMinutes,
    baseValue: line.sessionValue,
    occurredAt: toIsoDate(day),
    launchedAt: `${toIsoDate(day)}T${String(8 + slot).padStart(2, "0")}:${slot % 2 === 0 ? "05" : "35"}:00`,
    status: getStatus(index),
    pricingSource: "CONTRACT_ITEM",
    sessionDurationPriceId: line.id,
    sessionFrequencyPriceId: null,
    planName: line.planName,
    commissionPercentageApplied: percentage,
    payoutValue: Math.round(line.sessionValue * percentage) / 100,
    active: true,
    remainingSessions: null,
  };
}

// Do dia mais antigo até hoje, sem os domingos; hoje sempre tem atendimentos
function buildConsultations(today, services) {
  const consultations = [];
  for (let daysAgo = HISTORY_DAYS; daysAgo >= 0; daysAgo -= 1) {
    const day = subDays(today, daysAgo);
    const isToday = daysAgo === 0;
    const count = isToday ? CONSULTATIONS_TODAY : day.getDay() === 0 ? 0 : CONSULTATIONS_PER_DAY;
    for (let slot = 0; slot < count; slot += 1) {
      consultations.push(buildConsultation({ index: consultations.length, day, slot, services }));
    }
  }
  return consultations;
}

function toEarnings(consultations) {
  const sumPayout = (list) => sumMoney(list.map(({ payoutValue }) => payoutValue));
  const attended = consultations.filter(({ status }) => status === "ATTENDED");
  const absences = consultations.filter(({ status }) => status !== "ATTENDED");
  return {
    consultationCount: attended.length,
    payoutTotal: sumPayout(attended),
    chargedAbsenceCount: absences.length,
    chargedAbsencePayoutTotal: sumPayout(absences),
    totalPayout: sumPayout(consultations),
  };
}

// Devolve { respond, preparations, preload }. respond({ method, url, params, data }): { data } (os dados da rota,
// ou a Promise deles), { refusal } (a mensagem) ou null, se a rota não é de exemplo. preparations: as que
// mudam os exemplos (ex: a liberação de retroativo), citadas no "prepare" do roteiro
export function createTourData(now = new Date()) {
  const today = toIsoDate(now);
  const getCatalog = once(loadCatalog);

  const getConsultations = once(async () => {
    const { resolveItem } = await getCatalog();
    const services = SERVICES.map((service) => resolveItem(service, SERVICES_PLAN)).filter(Boolean);
    if (services.length === 0) throw new Error("O catálogo não tem as técnicas dos exemplos do tour.");
    return buildConsultations(now, services);
  });

  // Todas as versões de um contrato de exemplo, com os valores da prévia do backend
  async function buildContract(definition) {
    const { findPlan, resolveItem } = await getCatalog();
    const { patient, beneficiary, startDaysAgo, firstDueInDays, canceledDaysAgo, paymentMethod } = definition;
    const plan = findPlan(definition.plan);
    const patientId = findPatient(patient).id;
    const startDate = toIsoDate(subDays(now, startDaysAgo));
    const firstDueDate = firstDueInDays === undefined ? null : toIsoDate(addDays(now, firstDueInDays));

    const versions = await Promise.all(
      definition.versions.map(async ({ id, createdDaysAgo, installments = null, items }, index) => {
        const resolved = items.map((item) => resolveItem(item, definition.plan));
        if (!plan || resolved.includes(null)) throw new Error(`Fora do catálogo: contrato de exemplo de ${patient}.`);
        const preview = await getContractPreview({
          planId: plan.id,
          startDate,
          items: resolved.map(toItemRequest),
          installments,
          firstDueDate,
          patientId,
        });
        const isLatest = index === definition.versions.length - 1;
        const nextVersion = definition.versions[index + 1];
        const deactivatedDaysAgo = isLatest ? canceledDaysAgo : nextVersion.createdDaysAgo;
        return {
          id,
          patientId,
          beneficiaryId: beneficiary ? findPatient(beneficiary).id : null,
          planId: plan.id,
          planName: plan.name,
          startDate,
          endDate: preview.endDate,
          paymentMethod,
          totalValue: preview.totalValue,
          installments: preview.installments,
          installmentBase: preview.installmentBase,
          firstInstallmentValue: preview.firstInstallmentValue,
          installmentValue: preview.installmentValue,
          firstDueDate: preview.firstDueDate,
          installmentSchedule: preview.installmentSchedule,
          active: deactivatedDaysAgo === undefined,
          deactivatedOn: deactivatedDaysAgo === undefined ? null : toIsoDate(subDays(now, deactivatedDaysAgo)),
          current: isLatest && canceledDaysAgo === undefined && preview.endDate >= today,
          status: "SUPERSEDED",
          previousContractId: definition.versions[index - 1]?.id ?? null,
          amendmentNumber: index,
          createdAt: toIsoDate(subDays(now, createdDaysAgo)),
          superseded: !isLatest,
          items: resolved.map((item, itemIndex) =>
            toItemResponse(item, id * 10 + itemIndex, preview.items[itemIndex]),
          ),
        };
      }),
    );

    const contract = versions.at(-1);
    const account = { contract, ...toAccount({ ...definition, contract }, today) };
    contract.status = getContractStatus(account, today);
    return { ...definition, contract, versions: versions.reverse(), account };
  }

  // Um contrato que saiu do catálogo some da lista; sem nenhum, o erro aparece na tela
  const getContracts = once(async () => {
    const results = await Promise.allSettled(CONTRACTS.map(buildContract));
    const failures = results.filter(({ status }) => status === "rejected");
    failures.forEach(({ reason }) => console.warn("Tour, contrato de exemplo:", reason));
    if (failures.length === results.length) throw failures[0].reason;
    return results.flatMap(({ value }) => value ?? []);
  });

  async function findContract(id) {
    const found = (await getContracts()).find(({ contract }) => contract.id === Number(id));
    if (!found) throw new Error(`Contrato de exemplo ${id} não encontrado.`);
    return found;
  }

  async function getSessionBalance({ contractId }) {
    const { contract, usedSessions } = await findContract(contractId);
    return contract.items.map((item, index) => ({
      pricingGroupId: item.pricingGroupId,
      pricingGroupName: item.pricingGroupName,
      techniqueId: item.techniqueId,
      techniqueName: item.techniqueName,
      groupItem: !item.frequency,
      sessionCount: item.sessionCount,
      usedSessions: usedSessions[index],
      remainingSessions: item.sessionCount - usedSessions[index],
    }));
  }

  // A prévia do aditivo exige um contrato do banco: quem calcula é a do cadastro. Só no contrato sem
  // nada pago, em que as duas contas são a mesma (ela não desconta o pago nem conhece a prorrogação)
  async function previewAmendment(id, { items, installments, firstDueDate }) {
    const { contract } = await findContract(id);
    const preview = await getContractPreview({
      planId: contract.planId,
      startDate: contract.startDate,
      items,
      installments,
      firstDueDate: firstDueDate ?? contract.firstDueDate,
      patientId: contract.patientId,
    });
    return {
      ...preview,
      paidSoFar: 0,
      suggestedFirstDueDate: contract.firstDueDate,
      availableCredit: null,
      creditApplied: null,
    };
  }

  // Uma linha por paciente; o contrato cancelado só entra com saldo, e o ativo vem primeiro
  async function getAccounts() {
    const contracts = await getContracts();
    return PATIENTS.flatMap((patient) => {
      const accounts = contracts
        .map(({ account }) => account)
        .filter(({ contract, balance }) => contract.patientId === patient.id && (contract.active || balance !== 0))
        .sort((first, second) => second.contract.startDate.localeCompare(first.contract.startDate));
      return accounts.length > 0 ? [toAccountRow(patient, accounts, today)] : [];
    }).sort(compareAccountRows);
  }

  async function filterConsultations({ providerId, from, to, launchedFrom, launchedTo, status } = {}) {
    return (await getConsultations()).filter((consultation) => {
      const launchedOn = consultation.launchedAt.slice(0, 10);
      return (
        (!providerId || String(consultation.providerId) === String(providerId)) &&
        (!status || consultation.status === status) &&
        (!from || consultation.occurredAt >= from) &&
        (!to || consultation.occurredAt <= to) &&
        (!launchedFrom || launchedOn >= launchedFrom) &&
        (!launchedTo || launchedOn <= launchedTo)
      );
    });
  }

  async function getEarnings({ providerId, from, to } = {}) {
    const period = await filterConsultations({ providerId, launchedFrom: from, launchedTo: to });
    const byProvider = PROVIDERS.map((provider) => ({
      providerId: provider.id,
      providerName: provider.name,
      ...toEarnings(period.filter((consultation) => consultation.providerId === provider.id)),
    })).sort((first, second) => second.payoutTotal - first.payoutTotal);
    return { from, to, ...toEarnings(period), byProvider: providerId ? [] : byProvider };
  }

  async function getEarningsSummary({ providerId } = {}) {
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const week = { from: toIsoDate(weekStart), to: toIsoDate(endOfWeek(weekStart, { weekStartsOn: 1 })) };
    const month = { from: toIsoDate(startOfMonth(now)), to: toIsoDate(endOfMonth(now)) };
    return {
      today: await getEarnings({ providerId, from: today, to: today }),
      week: await getEarnings({ providerId, ...week }),
      month: await getEarnings({ providerId, ...month }),
    };
  }

  async function getDaySummary({ providerId } = {}) {
    const { consultationCount, payoutTotal, chargedAbsenceCount, chargedAbsencePayoutTotal } = toEarnings(
      await filterConsultations({ providerId, launchedFrom: today, launchedTo: today }),
    );
    return {
      date: today,
      consultationCount,
      payoutTotal,
      chargedAbsenceCount,
      chargedAbsencePayoutTotal,
      retroactiveLaunchesRemaining: getRetroactiveGrant(providerId)?.remaining ?? 0,
    };
  }

  async function getRecentPatients({ providerId } = {}) {
    const latestByPatient = new Map();
    (await filterConsultations({ providerId })).forEach((consultation) =>
      latestByPatient.set(consultation.patientId, consultation),
    );
    return [...latestByPatient.values()].slice(-4).map((consultation) => ({
      patientId: consultation.patientId,
      patientName: consultation.patientName,
      techniqueId: consultation.techniqueId,
      techniqueName: consultation.techniqueName,
      durationMinutes: consultation.durationMinutes,
      lastOccurredAt: consultation.occurredAt,
    }));
  }

  // O saldo do item da técnica no contrato de exemplo vigente do paciente; sem um, um saldo baixo, que
  // mostra o aviso de saldo
  async function getRemainingSessions(patientId, techniqueId) {
    const found = (await getContracts().catch(() => [])).find(
      ({ contract }) =>
        contract.active &&
        [contract.patientId, contract.beneficiaryId].includes(Number(patientId)) &&
        contract.items.some((item) => item.techniqueId === Number(techniqueId)),
    );
    if (!found) return LOW_REMAINING_SESSIONS;
    const index = found.contract.items.findIndex((item) => item.techniqueId === Number(techniqueId));
    return found.contract.items[index].sessionCount - found.usedSessions[index];
  }

  async function getLaunchOptions({ patientId, techniqueId } = {}) {
    const patient = PATIENTS.find(({ id }) => String(id) === String(patientId));
    return [
      {
        contractId: patient?.id ?? null,
        holderId: patient?.id ?? null,
        holderName: patient?.name ?? null,
        patientIsHolder: true,
        planName: SERVICES_PLAN,
        pricingSource: "CONTRACT_ITEM",
        remainingSessions: await getRemainingSessions(patientId, techniqueId),
        durationOptions: [30, 60],
        suggestedDurationMinutes: null,
        unavailableReason: null,
      },
    ];
  }

  // As liberações de retroativo de hoje, por prestador: nenhuma ao abrir. O "Liberar" é simulado aqui,
  // só na tela; o roteiro também as define na preparação de um passo
  const retroactiveGrants = new Map();

  function hasRetroactiveLeft(grant) {
    return Boolean(grant) && grant.usedCount < grant.allowedCount;
  }

  // RetroactiveGrantResponseDTO. Sem liberação com saldo hoje, a API responde 204: o front lê como null
  function getRetroactiveGrant(providerId) {
    const grant = retroactiveGrants.get(Number(providerId));
    if (!hasRetroactiveLeft(grant)) return null;
    return {
      id: FIRST_ID,
      providerId: Number(providerId),
      grantedOn: today,
      allowedCount: grant.allowedCount,
      usedCount: grant.usedCount,
      remaining: grant.allowedCount - grant.usedCount,
      grantedByUserId: USERS.find(({ defaultAdmin }) => defaultAdmin).id,
    };
  }

  // Liberar substitui a de hoje (ver "Liberação de lançamento retroativo" em Provider, no domain-model).
  // allowedCount 0: sem liberação
  function setRetroactiveGrant({ providerId, allowedCount = 0, usedCount = 0 }) {
    if (allowedCount > 0) retroactiveGrants.set(Number(providerId), { allowedCount, usedCount });
    else retroactiveGrants.delete(Number(providerId));
  }

  function grantRetroactiveLaunches(providerId, { allowedCount }) {
    setRetroactiveGrant({ providerId, allowedCount: Number(allowedCount) });
    return getRetroactiveGrant(providerId);
  }

  // O que o roteiro pode deixar pronto num passo (a "prepare"), além das telas
  const preparations = { setRetroactiveGrant };

  const routes = {
    "/patients": () => PATIENTS,
    "/providers": () => PROVIDERS,
    "/users": () => USERS,
    "/contracts": async () => (await getContracts()).map(({ contract }) => contract),
    "/billing/accounts": getAccounts,
    "/consultations": async (params) => [...(await filterConsultations(params))].reverse(),
    "/consultations/patients": () =>
      PATIENTS.filter(({ active }) => active).map(({ id, name, birthDate }) => ({ id, name, birthDate })),
    "/consultations/recent-patients": getRecentPatients,
    "/consultations/launch-options": getLaunchOptions,
    "/consultations/day-summary": getDaySummary,
    "/consultations/earnings-summary": getEarningsSummary,
    "/consultations/earnings": getEarnings,
    "/consultations/session-balance": getSessionBalance,
  };

  function respondToRead({ url, params }) {
    if (routes[url]) return { data: routes[url](params ?? {}) };
    const [, grantProviderId] = url.match(/^\/providers\/(\d+)\/retroactive-grant$/) ?? [];
    if (PROVIDERS.some(({ id }) => id === Number(grantProviderId))) {
      return { data: getRetroactiveGrant(grantProviderId) };
    }
    const [, versionsId] = url.match(/^\/contracts\/(\d+)\/versions$/) ?? [];
    const isExample = CONTRACTS.some(({ versions }) => versions.at(-1).id === Number(versionsId));
    return isExample ? { data: findContract(versionsId).then(({ versions }) => versions) } : null;
  }

  // A gravação que o roteiro demonstra, simulada só na tela: a liberação de retroativo de um prestador de
  // exemplo. As outras seguem para a trava
  function respondToWrite({ method, url, data }) {
    const [, grantProviderId] = url.match(/^\/providers\/(\d+)\/retroactive-grant$/) ?? [];
    if (method === "post" && PROVIDERS.some(({ id }) => id === Number(grantProviderId))) {
      return { data: grantRetroactiveLaunches(grantProviderId, data ?? {}) };
    }
    return respondToPreview({ url, data });
  }

  function respondToPreview({ url, data }) {
    const [, amendedId] = url.match(/^\/contracts\/(\d+)\/amendments\/preview$/) ?? [];
    if (!amendedId) return null;
    if (Number(amendedId) !== TOUR_AMENDED_CONTRACT.id) return { refusal: AMENDMENT_MESSAGE };
    if (data?.endDate) return { refusal: NO_EXTENSION_MESSAGE };
    return { data: previewAmendment(amendedId, data ?? {}) };
  }

  // Monta de uma vez, na abertura, o que custa buscar: o catálogo, os atendimentos e os contratos (com
  // uma prévia do backend por versão). Assim nenhuma tela fica carregando no meio da demonstração. Nunca
  // falha: a tela que precisar de um dado que não veio mostra o erro dela
  function preload() {
    return Promise.allSettled([getConsultations(), getContracts()]).then(() => undefined);
  }

  return {
    respond: (request) => (request.method === "get" ? respondToRead(request) : respondToWrite(request)),
    preparations,
    preload,
  };
}
