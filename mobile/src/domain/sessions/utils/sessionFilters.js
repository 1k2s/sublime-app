// Os filtros da lista de sessões: o período, a técnica e a duração. Escolhem o que mostrar entre as
// sessões que a API já devolveu (não é regra de negócio)
import { isInPeriod, PERIODS } from "@/shared/utils/period";

export const EMPTY_SESSION_FILTERS = { period: PERIODS.ALL, from: "", to: "", technique: null, duration: null };

export function filterSessions(sessions, filters) {
  return sessions.filter(
    (session) =>
      isInPeriod(session.occurredAt, filters) &&
      (!filters.technique || session.techniqueName === filters.technique) &&
      (!filters.duration || session.durationMinutes === filters.duration)
  );
}

// Quantos filtros estão ligados (a bolinha do botão "Filtrar")
export function countActiveFilters(filters) {
  return [filters.period !== PERIODS.ALL, Boolean(filters.technique), Boolean(filters.duration)].filter(Boolean).length;
}

// As técnicas e as durações que aparecem nas sessões (as opções dos filtros)
export function techniqueOptions(sessions) {
  return [...new Set(sessions.map((session) => session.techniqueName))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function durationOptions(sessions) {
  return [...new Set(sessions.map((session) => session.durationMinutes).filter(Boolean))].sort((a, b) => a - b);
}
