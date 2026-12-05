package br.com.senai.sublime_app.billing.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import br.com.senai.sublime_app.consultation.domain.ConsultationConsumption;
import br.com.senai.sublime_app.consultation.domain.PricingSource;
import br.com.senai.sublime_app.contract.domain.ContractEntity;
import br.com.senai.sublime_app.contract.domain.ContractItemEntity;
import br.com.senai.sublime_app.pricing.domain.Money;

// As sessões de um contrato que as parcelas não cobrem (o "em aberto"): as fora do contrato (o
// de-para, pelo valor da sessão) e as além do contratado (as de um item por duração acima das
// contratadas, pela ordem do atendimento, com o valor da sessão travado no item). O que foi pago
// para elas quita da mais antiga para a mais recente. Ver "Destino do pagamento" em Payment, no
// domain-model
final class OpenSessions {

    // O que falta pagar e de onde vem (as origens das sessões ainda não quitadas)
    record Remaining(Money amount, List<PatientSituation.Origin> origins) {
    }

    private record Charge(LocalDate occurredAt, Long consultationId, BigDecimal value,
            PatientSituation.Origin origin) {
    }

    private static final Comparator<Charge> ATTENDANCE_ORDER = Comparator.comparing(Charge::occurredAt)
            .thenComparing(Charge::consultationId);

    private final List<Charge> charges;

    private OpenSessions(List<Charge> charges) {
        this.charges = charges;
    }

    // contract = a versão atual; chainConsumption = os atendimentos ativos da cadeia de versões
    static OpenSessions of(ContractEntity contract, List<ConsultationConsumption> chainConsumption) {
        List<Charge> charges = new ArrayList<>();
        chainConsumption.stream()
                .filter(row -> row.pricingSource() == PricingSource.EQUIVALENT_PLAN && row.countsAsConsumed())
                .forEach(row -> charges.add(new Charge(row.occurredAt(), row.consultationId(),
                        row.baseValue().amount(), PatientSituation.Origin.OUT_OF_CONTRACT)));
        for (ContractItemEntity item : contract.getItems()) {
            if (item.isDurationBased()) {
                charges.addAll(beyondContractOf(item, chainConsumption));
            }
        }
        charges.sort(ATTENDANCE_ORDER);
        return new OpenSessions(List.copyOf(charges));
    }

    // O total das sessões em aberto, pagas ou não
    Money total() {
        return Money.of(charges.stream().map(Charge::value).reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    // O que falta depois de quitar com o pago, da mais antiga para a mais recente
    Remaining remainingAfter(Money paid) {
        BigDecimal left = paid.amount();
        BigDecimal remaining = BigDecimal.ZERO;
        Set<PatientSituation.Origin> origins = new LinkedHashSet<>();
        for (Charge charge : charges) {
            BigDecimal covered = left.min(charge.value()).max(BigDecimal.ZERO);
            left = left.subtract(covered);
            BigDecimal open = charge.value().subtract(covered);
            if (open.signum() > 0) {
                remaining = remaining.add(open);
                origins.add(charge.origin());
            }
        }
        return new Remaining(Money.of(remaining), List.copyOf(origins));
    }

    // As sessões do item acima das contratadas, pela ordem do atendimento (a mesma da numeração
    // das sessões)
    private static List<Charge> beyondContractOf(ContractItemEntity item, List<ConsultationConsumption> rows) {
        Long groupId = item.getPricingGroup().getId();
        BigDecimal sessionValue = item.getValue().sessionValue().amount();
        return rows.stream()
                .filter(row -> row.pricingSource() == PricingSource.CONTRACT_ITEM && groupId.equals(row.pricingGroupId()))
                .map(row -> new Charge(row.occurredAt(), row.consultationId(), sessionValue,
                        PatientSituation.Origin.BEYOND_CONTRACT))
                .sorted(ATTENDANCE_ORDER)
                .skip(item.getValue().sessionCount())
                .toList();
    }
}
