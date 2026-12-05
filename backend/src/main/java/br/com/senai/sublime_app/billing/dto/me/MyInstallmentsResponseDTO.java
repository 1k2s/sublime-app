package br.com.senai.sublime_app.billing.dto.me;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import br.com.senai.sublime_app.billing.domain.InstallmentState;
import br.com.senai.sublime_app.billing.dto.ContractVersionInstallmentsResponseDTO;

// As parcelas de um contrato no app: o recorte da versão atual das parcelas do Financeiro (o mesmo
// cálculo). As versões substituídas por aditivo não entram; o que já foi pago antes do aditivo vem
// no paidBeforeAmendment. Ver "As leituras do app" em Payment, no domain-model
public record MyInstallmentsResponseDTO(

        // a versão atual do contrato
        Long contractId,
        int amendmentNumber,
        // zero na versão original
        BigDecimal paidBeforeAmendment,
        List<MyInstallmentDTO> installments

) {
    // remaining: o que falta da parcela (valor − pago)
    public record MyInstallmentDTO(int number, LocalDate dueDate, BigDecimal value, BigDecimal paid,
            BigDecimal remaining, InstallmentState.Status status) {
    }

    public static MyInstallmentsResponseDTO fromVersion(ContractVersionInstallmentsResponseDTO version) {
        return new MyInstallmentsResponseDTO(
                version.contractId(),
                version.amendmentNumber(),
                version.paidBeforeAmendment(),
                version.installments().stream()
                        .map(installment -> new MyInstallmentDTO(installment.number(), installment.dueDate(),
                                installment.value(), installment.paid(), installment.remaining(),
                                installment.status()))
                        .toList());
    }
}
