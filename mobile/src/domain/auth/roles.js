// O app é do paciente: o login de alguém da equipe (admin ou prestador) é recusado aqui, e a equipe
// usa o sistema web. O "value" é o do enum Role do backend
export const PATIENT_ROLE = "PATIENT";

export function isPatientSession(session) {
  return session?.user?.role === PATIENT_ROLE;
}
