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
import br.com.senai.sublime_app.contract.enums.ContractStatus;

// A conta vista pelo próprio paciente, no app: um recorte da conta do Financeiro (os mesmos
// números, do mesmo cálculo), sem o que é da clínica: as sugestões de pagamento, os avisos internos
// e o valor de cada item. Ver "As leituras do app" em Payment, no domain-model
public record MyAccountResponseDTO(String patientName, List<MyContractDTO> contracts,
        MySingleSessionDTO singleSession) {

    // Um contrato da conta: o vigente primeiro, como no Financeiro
    public record MyContractDTO(
            Long contractId,
            String planName,
            int amendmentNumber,
            LocalDate endDate,
            boolean active,
            ContractStatus contractStatus,
            BigDecimal totalValue,
            BigDecimal paid,
            BigDecimal due,
            BigDecimal balance,
            AccountStatus status,
            InstallmentsSummaryDTO installments,
            List<MyItemDTO> items) {

        static MyContractDTO fromAccount(ContractAccountDTO contract) {
            return new MyContractDTO(contract.contractId(), contract.planName(), contract.amendmentNumber(),
                    contract.endDate(), contract.active(), contract.contractStatus(), contract.totalValue(),
                    contract.paid(), contract.due(), contract.balance(), contract.status(), contract.installments(),
                    contract.items().stream().map(MyItemDTO::fromItem).toList());
        }
    }

    // As sessões de um item: usadas e contratadas, e as além do contratado (no Grupo, por aula)
    public record MyItemDTO(String techniqueName, Integer durationMinutes, Integer weeklyFrequency, boolean groupItem,
            int used, int contracted, int extraCount) {

        static MyItemDTO fromItem(ItemDTO item) {
            return new MyItemDTO(item.techniqueName(), item.durationMinutes(), item.weeklyFrequency(), item.groupItem(),
                    item.used(), item.contracted(), item.extraCount());
        }
    }

    // O avulso (as sessões sem contrato): uma conta separada
    public record MySingleSessionDTO(BigDecimal due, BigDecimal paid, BigDecimal balance) {

        static MySingleSessionDTO fromAccount(SingleSessionDTO singleSession) {
            return new MySingleSessionDTO(singleSession.due(), singleSession.paid(), singleSession.balance());
        }
    }

    public static MyAccountResponseDTO fromAccount(PatientAccountResponseDTO account) {
        return new MyAccountResponseDTO(account.patientName(),
                account.contracts().stream().map(MyContractDTO::fromAccount).toList(),
                account.singleSession() != null ? MySingleSessionDTO.fromAccount(account.singleSession()) : null);
    }
}
