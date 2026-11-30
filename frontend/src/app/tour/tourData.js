// Os dados de exemplo do tour: com ele aberto, as leituras destas rotas são respondidas aqui, no formato
// dos DTOs da API, e nada vem do banco nem vai para ele. O catálogo (técnicas, planos, preços) continua
// vindo da API. As datas são relativas ao dia, e os totais são somados dos mesmos atendimentos da
// lista: só aqui o front soma, porque não há backend por trás de um exemplo
import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subDays } from "date-fns";

// As chaves do TanStack Query que mostram estes dados: trocadas ao abrir e ao fechar o tour
export const TOUR_QUERY_KEYS = ["patients", "providers", "consultations"];

const PROVIDERS = [
  { id: 1, userId: 11, name: "Juliana Martins", commissionPercentage: 40, referralCommissionPercentage: 45, active: true },
  { id: 2, userId: 12, name: "Rafael Souza", commissionPercentage: 40, referralCommissionPercentage: 45, active: true },
  { id: 3, userId: 13, name: "Camila Nogueira", commissionPercentage: 40, referralCommissionPercentage: 45, active: true },
];

// [nome, CPF, nascimento, telefone, rua, número, prestador que trouxe, ativo]
const PATIENTS = [
  ["Ana Beatriz Rocha", "31844290715", "1988-07-04", "16996312210", "Rua Episcopal", "1820", null, true],
  ["Carlos Menezes", "05277138940", "1975-11-19", "16988450172", "Rua Sete de Setembro", "742", null, true],
  ["Débora Lins", "90711354608", "1996-02-23", "16991078834", "Avenida São Carlos", "2310", 1, true],
  ["Eduardo Prado", "64520098172", "1969-09-08", "16984205561", "Rua Conde do Pinhal", "915", null, true],
  ["Fernanda Alves", "21195863024", "1992-05-15", "16999501147", "Rua Dona Alexandrina", "1204", 2, true],
  ["Gustavo Reis", "48033617291", "1983-12-30", "16987136620", "Rua Treze de Maio", "388", null, true],
  ["Larissa Moura", "52607184933", "2001-01-18", "16992240617", "Rua Padre Teixeira", "630", null, false],
].map(([name, cpf, birthDate, phone, street, numberHouse, referringProviderId, active], index) => ({
  id: index + 1,
  name,
  cpf,
  birthDate,
  phone,
  email: `${name.split(" ")[0].normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()}@exemplo.com`,
  address: { street, numberHouse, complement: null, city: "São Carlos", cep: "13560049" },
  referringProviderId,
  referringProviderName: PROVIDERS.find((provider) => provider.id === referringProviderId)?.name ?? null,
  active,
}));

// Valor da sessão no plano Evolução, do catálogo inicial
const SERVICES = [
  { techniqueId: 2, techniqueName: "RPG", durationMinutes: 60, baseValue: 167 },
  { techniqueId: 4, techniqueName: "Pilates Individual", durationMinutes: 60, baseValue: 167 },
  { techniqueId: 5, techniqueName: "Quiropraxia", durationMinutes: 30, baseValue: 132 },
  { techniqueId: 3, techniqueName: "Massoterapia", durationMinutes: 30, baseValue: 100 },
];

const HISTORY_DAYS = 35;
const CONSULTATIONS_PER_DAY = 5;
const CONSULTATIONS_TODAY = 8;

function toIsoDate(date) {
  return format(date, "yyyy-MM-dd");
}

function getStatus(index) {
  if (index % 9 === 4) return "NO_SHOW";
  if (index % 14 === 10) return "CANCELED_LATE";
  return "ATTENDED";
}

function buildConsultation(index, day, slot) {
  const patients = PATIENTS.filter((patient) => patient.active);
  const patient = patients[index % patients.length];
  const provider = PROVIDERS[(index + Math.floor(index / 5)) % PROVIDERS.length];
  const service = SERVICES[(index + Math.floor(index / 7)) % SERVICES.length];
  const percentage =
    patient.referringProviderId === provider.id ? provider.referralCommissionPercentage : provider.commissionPercentage;
  return {
    id: index + 1,
    patientId: patient.id,
    patientName: patient.name,
    contractId: patient.id,
    providerId: provider.id,
    providerName: provider.name,
    launchedByUserId: provider.userId,
    ...service,
    occurredAt: toIsoDate(day),
    launchedAt: `${toIsoDate(day)}T${String(8 + slot).padStart(2, "0")}:${slot % 2 === 0 ? "05" : "35"}:00`,
    status: getStatus(index),
    pricingSource: "CONTRACT_ITEM",
    sessionDurationPriceId: 1,
    sessionFrequencyPriceId: null,
    planName: "Evolução",
    commissionPercentageApplied: percentage,
    payoutValue: Math.round(service.baseValue * percentage) / 100,
    active: true,
    remainingSessions: null,
  };
}

// Do dia mais antigo até hoje, sem os domingos; hoje sempre tem atendimentos
function buildConsultations(today) {
  const consultations = [];
  for (let daysAgo = HISTORY_DAYS; daysAgo >= 0; daysAgo -= 1) {
    const day = subDays(today, daysAgo);
    const isToday = daysAgo === 0;
    const count = isToday ? CONSULTATIONS_TODAY : day.getDay() === 0 ? 0 : CONSULTATIONS_PER_DAY;
    for (let slot = 0; slot < count; slot += 1) consultations.push(buildConsultation(consultations.length, day, slot));
  }
  return consultations;
}

function sumPayout(consultations) {
  return Math.round(consultations.reduce((total, { payoutValue }) => total + payoutValue * 100, 0)) / 100;
}

function toEarnings(consultations) {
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

// Devolve respond({ url, params }): os dados da rota, ou undefined se ela não é de exemplo
export function createTourData(now = new Date()) {
  const today = toIsoDate(now);
  const consultations = buildConsultations(now);

  function filterConsultations({ providerId, from, to, launchedFrom, launchedTo, status } = {}) {
    return consultations.filter((consultation) => {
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

  function getEarnings({ providerId, from, to } = {}) {
    const period = filterConsultations({ providerId, launchedFrom: from, launchedTo: to });
    const byProvider = PROVIDERS.map((provider) => ({
      providerId: provider.id,
      providerName: provider.name,
      ...toEarnings(period.filter((consultation) => consultation.providerId === provider.id)),
    })).sort((first, second) => second.payoutTotal - first.payoutTotal);
    return { from, to, ...toEarnings(period), byProvider: providerId ? [] : byProvider };
  }

  function getEarningsSummary({ providerId } = {}) {
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const week = { from: toIsoDate(weekStart), to: toIsoDate(endOfWeek(weekStart, { weekStartsOn: 1 })) };
    const month = { from: toIsoDate(startOfMonth(now)), to: toIsoDate(endOfMonth(now)) };
    return {
      today: getEarnings({ providerId, from: today, to: today }),
      week: getEarnings({ providerId, ...week }),
      month: getEarnings({ providerId, ...month }),
    };
  }

  function getDaySummary({ providerId } = {}) {
    const { consultationCount, payoutTotal, chargedAbsenceCount, chargedAbsencePayoutTotal } = toEarnings(
      filterConsultations({ providerId, launchedFrom: today, launchedTo: today }),
    );
    return {
      date: today,
      consultationCount,
      payoutTotal,
      chargedAbsenceCount,
      chargedAbsencePayoutTotal,
      retroactiveLaunchesRemaining: 0,
    };
  }

  function getRecentPatients({ providerId } = {}) {
    const latestByPatient = new Map();
    filterConsultations({ providerId }).forEach((consultation) => latestByPatient.set(consultation.patientId, consultation));
    return [...latestByPatient.values()].slice(-4).map((consultation) => ({
      patientId: consultation.patientId,
      patientName: consultation.patientName,
      techniqueId: consultation.techniqueId,
      techniqueName: consultation.techniqueName,
      durationMinutes: consultation.durationMinutes,
      lastOccurredAt: consultation.occurredAt,
    }));
  }

  function getLaunchOptions({ patientId } = {}) {
    const patient = PATIENTS.find(({ id }) => String(id) === String(patientId));
    return [
      {
        contractId: patient?.id ?? null,
        holderId: patient?.id ?? null,
        holderName: patient?.name ?? null,
        patientIsHolder: true,
        planName: "Evolução",
        pricingSource: "CONTRACT_ITEM",
        remainingSessions: 2,
        durationOptions: [30, 60],
        anyDurationAllowed: false,
        suggestedDurationMinutes: null,
        unavailableReason: null,
      },
    ];
  }

  const routes = {
    "/patients": () => PATIENTS,
    "/providers": () => PROVIDERS,
    "/consultations": (params) => [...filterConsultations(params)].reverse(),
    "/consultations/patients": () =>
      PATIENTS.filter(({ active }) => active).map(({ id, name, birthDate }) => ({ id, name, birthDate })),
    "/consultations/recent-patients": getRecentPatients,
    "/consultations/launch-options": getLaunchOptions,
    "/consultations/day-summary": getDaySummary,
    "/consultations/earnings-summary": getEarningsSummary,
    "/consultations/earnings": getEarnings,
  };

  return ({ url, params }) => routes[url]?.(params ?? {});
}
