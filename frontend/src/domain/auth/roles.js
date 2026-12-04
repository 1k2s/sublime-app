export const ROLES = {
  // "value" idêntico ao enum Role do backend (vem no login, em user.role)
  ADMIN: { value: "ADMIN", label: "Administrador", homePath: "/patients" },
  PROVIDER: { value: "PROVIDER", label: "Prestador", homePath: "/consultations" },
  // O paciente entra só pelo app (o web não abre para ele), e o acesso nasce pelo cadastro do
  // paciente, nunca pela tela de Usuários
  PATIENT: { value: "PATIENT", label: "Paciente", homePath: null },
};

// Os perfis da equipe: os que a tela de Usuários cria e altera
export const STAFF_ROLES = [ROLES.ADMIN, ROLES.PROVIDER];

export function getRole(value) {
  return Object.values(ROLES).find((role) => role.value === value);
}

export function isPatientRole(value) {
  return value === ROLES.PATIENT.value;
}

export function getHomePath(value) {
  return getRole(value)?.homePath ?? "/login";
}
