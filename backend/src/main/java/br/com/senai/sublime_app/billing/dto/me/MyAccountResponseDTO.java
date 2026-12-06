package br.com.senai.sublime_app.billing.dto.me;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import br.com.senai.sublime_app.billing.domain.AccountStatus;
import br.com.senai.sublime_app.billing.dto.PatientAccountResponseDTO;
import br.com.senai.sublime_app.billing.dto.PatientAccountResponseDTO.ContractAccountDTO;
import br.com.senai.sublime_app.billing.dto.PatientAccountResponseDTO.InstallmentsSummaryDTO;
import br.com.senai.sublime_app.billing.dto.PatientAccountResponseDTO.ItemDTO;
import br.com.senai.sublime_app.billing.dto.PatientAccountResponseDTO.SingleSessionDTO;
import br.com.senai.sublime_app.billing.dto.SituationItemResponseDTO;
import br.com.senai.sublime_app.contract.enums.ContractStatus;
import br.com.senai.sublime_app.contract.enums.PaymentMethod;
import br.com.senai.sublime_app.contract.enums.SessionFrequency;

// A conta vista pelo próprio paciente, no app: um recorte da conta do Financeiro (os mesmos
// números, do mesmo cálculo), sem o que é da clínica: as sugestões de pagamento e os avisos
// internos. Ver "As leituras do app" em Payment, no domain-model
public record MyAccountResponseDTO(String patientName, List<MyContractDTO> contracts,
        MySingleSessionDTO singleSession) {

    // Um contrato da conta: o vigente primeiro, como no Financeiro; com o detalhe da contratação
    // (a aba Contratos) e a situação do paciente (vazia = em dia)
    public record MyContractDTO(
            Long contractId,
            String planName,
            int amendmentNumber,
            LocalDate startDate,
            LocalDate endDate,
            // o dia do aditivo e o fim da versão anterior (nulos na original)
            LocalDate amendedOn,
            LocalDate previousEndDate,
            boolean active,
            PaymentMethod paymentMethod,
            ContractStatus contractStatus,
            BigDecimal totalValue,
            BigDecimal paid,
            BigDecimal due,
            BigDecimal balance,
            AccountStatus status,
            List<SituationItemResponseDTO> situation,
            InstallmentsSummaryDTO installments,
            List<MyItemDTO> items) {

        static MyContractDTO fromAccount(ContractAccountDTO contract) {
            return new MyContractDTO(contract.contractId(), contract.planName(), contract.amendmentNumber(),
                    contract.startDate(), contract.endDate(), contract.amendedOn(), contract.previousEndDate(),
                    contract.active(), contract.paymentMethod(),
                    contract.contractStatus(), contract.totalValue(), contract.paid(), contract.due(), contract.balance(),
                    contract.status(), contract.situation(), contract.installments(),
                    contract.items().stream().map(MyItemDTO::fromItem).toList());
        }
    }

    // As sessões de um item: usadas e contratadas, e as além do contratado (no Grupo, por aula); a
    // frequência, o valor da sessão e o total do item (o detalhe do contrato). addedInCurrentVersion:
    // o item que o aditivo incluiu
    public record MyItemDTO(String techniqueName, Integer durationMinutes, SessionFrequency frequency,
            Integer weeklyFrequency, boolean groupItem, boolean addedInCurrentVersion, int used, int contracted,
            int extraCount, BigDecimal sessionValue, BigDecimal contractedValue) {

        static MyItemDTO fromItem(ItemDTO item) {
            return new MyItemDTO(item.techniqueName(), item.durationMinutes(), item.frequency(), item.weeklyFrequency(),
                    item.groupItem(), item.addedInCurrentVersion(), item.used(), item.contracted(), item.extraCount(),
                    item.sessionValue(), item.contractedValue());
        }
    }

    // O avulso (as sessões sem contrato): uma conta separada
    public record MySingleSessionDTO(BigDecimal due, BigDecimal paid, BigDecimal balance,
            List<SituationItemResponseDTO> situation) {

        static MySingleSessionDTO fromAccount(SingleSessionDTO singleSession) {
            return new MySingleSessionDTO(singleSession.due(), singleSession.paid(), singleSession.balance(),
                    singleSession.situation());
        }
    }

    public static MyAccountResponseDTO fromAccount(PatientAccountResponseDTO account) {
        return new MyAccountResponseDTO(account.patientName(),
                account.contracts().stream().map(MyContractDTO::fromAccount).toList(),
                account.singleSession() != null ? MySingleSessionDTO.fromAccount(account.singleSession()) : null);
    }
}
