package br.com.senai.sublime_app.billing.domain;

// O status de uma conta (um contrato ou o avulso) e do paciente na lista: o caso mais grave da
// situação (PatientSituation), nesta ordem, que é a prioridade: em atraso → devendo → em aberto →
// com crédito → em dia. Ver "Situação do paciente" em Payment, no domain-model.
public enum AccountStatus {

    LATE,
    OWING,
    OPEN,
    CREDIT,
    UP_TO_DATE;

    public static AccountStatus of(PatientSituation.Kind kind) {
        return switch (kind) {
            case LATE -> LATE;
            case OWING -> OWING;
            case OPEN -> OPEN;
            case CREDIT -> CREDIT;
        };
    }
}
