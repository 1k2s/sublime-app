package br.com.senai.sublime_app.billing.dto.me;

import java.time.LocalDate;

import br.com.senai.sublime_app.billing.domain.ContractSessions;
import br.com.senai.sublime_app.consultation.domain.ConsultationEntity;
import br.com.senai.sublime_app.consultation.domain.ConsultationStatus;
import br.com.senai.sublime_app.contract.domain.ContractEntity;

// Uma sessão do paciente no app: quem foi atendido (o titular ou o beneficiário), por quem, o status
// e o número no contrato ("3ª de 12"). Sem o valor da sessão e sem o repasse. contractId nulo: o
// avulso (sem número). Ver "As leituras do app" em Payment, no domain-model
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
        ContractSessions.Tag tag) {

    public static MySessionResponseDTO fromSession(ContractEntity contract, ContractSessions.Session session) {
        ConsultationEntity consultation = session.consultation();
        return new MySessionResponseDTO(consultation.getId(), contract.getId(), contract.getPlan().getName(),
                consultation.getOccurredAt(), consultation.getTechnique().getName(), consultation.getDurationMinutes(),
                consultation.getPatient().getName(), consultation.getProvider().getName(), consultation.getStatus(),
                session.number(), session.contractedCount(), session.tag());
    }

    public static MySessionResponseDTO fromSingleSession(ConsultationEntity consultation) {
        return new MySessionResponseDTO(consultation.getId(), null, null, consultation.getOccurredAt(),
                consultation.getTechnique().getName(), consultation.getDurationMinutes(),
                consultation.getPatient().getName(), consultation.getProvider().getName(), consultation.getStatus(),
                null, null, null);
    }
}
