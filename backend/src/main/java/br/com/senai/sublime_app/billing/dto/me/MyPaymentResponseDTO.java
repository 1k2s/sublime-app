package br.com.senai.sublime_app.billing.dto.me;

import java.math.BigDecimal;
import java.time.LocalDate;

import br.com.senai.sublime_app.billing.domain.PaymentEntity;
import br.com.senai.sublime_app.contract.domain.ContractEntity;
import br.com.senai.sublime_app.contract.enums.PaymentMethod;

// Um pagamento do paciente no app: o valor pago (o que abate a conta dele), a forma e o contrato.
// Sem o líquido e a taxa do cartão, que são da clínica. contractId nulo: o do avulso. Ver "As
// leituras do app" em Payment, no domain-model
public record MyPaymentResponseDTO(
        Long id,
        LocalDate paidAt,
        BigDecimal amount,
        PaymentMethod paymentMethod,
        int cardInstallments,
        Long contractId,
        String contractPlanName,
        Integer contractAmendmentNumber) {

    public static MyPaymentResponseDTO fromEntity(PaymentEntity payment) {
        ContractEntity contract = payment.getContract();
        return new MyPaymentResponseDTO(payment.getId(), payment.getPaidAt(), payment.getAmount().amount(),
                payment.getPaymentMethod(), payment.getCardInstallments(),
                contract != null ? contract.getId() : null,
                contract != null ? contract.getPlan().getName() : null,
                contract != null ? contract.getAmendmentNumber() : null);
    }
}
