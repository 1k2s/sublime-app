package br.com.senai.sublime_app.billing.dto.me;

import java.math.BigDecimal;
import java.time.LocalDate;

import br.com.senai.sublime_app.billing.domain.ContractSessions;
import br.com.senai.sublime_app.consultation.domain.ConsultationEntity;
import br.com.senai.sublime_app.consultation.domain.ConsultationStatus;
import br.com.senai.sublime_app.consultation.domain.PricingSource;
import br.com.senai.sublime_app.contract.domain.ContractEntity;

// Uma sessão do paciente no app: quem foi atendido (o titular ou o beneficiário), por quem, o status
// o número no contrato ("3ª de 12") e o valor (o que entra na conta; nulo na aula do Grupo, cuja
// dívida é a mensalidade). Sem o repasse. contractId nulo: o avulso (sem número). Ver "As leituras do app" em Payment, no domain-model
public record MySessionResponseDTO(
        Long consultationId,
        Long contractId,
        String planName,
        LocalDate occurredAt,
        String techniqueName,
        int durationMinutes,
        String patientName,
        String providerName,
        ConsultationStatus status,
        Integer number,
        Integer contractedCount,
        ContractSessions.Tag tag,
        BigDecimal value) {

    public static MySessionResponseDTO fromSession(ContractEntity contract, ContractSessions.Session session) {
        ConsultationEntity consultation = session.consultation();
        return new MySessionResponseDTO(consultation.getId(), contract.getId(), contract.getPlan().getName(),
                consultation.getOccurredAt(), consultation.getTechnique().getName(), consultation.getDurationMinutes(),
                consultation.getPatient().getName(), consultation.getProvider().getName(), consultation.getStatus(),
                session.number(), session.contractedCount(), session.tag(), valueOf(consultation));
    }

    public static MySessionResponseDTO fromSingleSession(ConsultationEntity consultation) {
        return new MySessionResponseDTO(consultation.getId(), null, null, consultation.getOccurredAt(),
                consultation.getTechnique().getName(), consultation.getDurationMinutes(),
                consultation.getPatient().getName(), consultation.getProvider().getName(), consultation.getStatus(),
                null, null, null, valueOf(consultation));
    }

    // A aula do Grupo pelo contrato não cobra por aula (ver "Saldo de sessões" em Consultation, no
    // domain-model)
    private static BigDecimal valueOf(ConsultationEntity consultation) {
        boolean groupClass = consultation.getPricingSource() == PricingSource.CONTRACT_ITEM
                && consultation.getSessionDurationPrice() == null;
        return groupClass ? null : consultation.getBaseValue().amount();
    }
}
