package br.com.senai.sublime_app.billing.domain;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

import br.com.senai.sublime_app.contract.enums.ContractStatus;
import br.com.senai.sublime_app.pricing.domain.Money;

// A situação do paciente numa conta (um contrato ou o avulso), como o app mostra: uma linha por
// caso, cada uma com o valor e de onde ele vem; sem linhas, em dia. Ver "Situação do paciente" em
// Payment, no domain-model:
// - contrato vigente: em atraso (o que falta das parcelas vencidas) e em aberto (o que falta das
//   sessões que as parcelas não cobrem); o saldo negativo pelo consumo não aparece;
// - contrato terminado (vencido, encerrado ou cancelado): as parcelas acabaram, e vale o saldo:
//   devendo (negativo) ou com crédito (positivo);
// - avulso: em aberto (saldo negativo) ou com crédito (positivo).
public record PatientSituation(List<Item> items) {

    public enum Kind {
        LATE,
        OPEN,
        OWING,
        CREDIT
    }

    public enum Origin {
        // as parcelas do contrato
        INSTALLMENTS,
        // as sessões de uma técnica que o contrato não tem (o de-para)
        OUT_OF_CONTRACT,
        // as sessões de um item acima das contratadas
        BEYOND_CONTRACT,
        // o saldo do contrato terminado
        CONTRACT_BALANCE,
        // as sessões avulsas (sem contrato)
        SINGLE_SESSION
    }

    // origins: de onde vem o valor (o em aberto pode juntar as fora do contrato e as além do
    // contratado)
    public record Item(Kind kind, Money amount, List<Origin> origins) {
    }

    public PatientSituation {
        items = List.copyOf(items);
    }

    // O status da conta: o caso mais grave (na ordem do AccountStatus); sem casos, em dia
    public AccountStatus status() {
        return items.stream().map(item -> AccountStatus.of(item.kind()))
                .min(Comparator.naturalOrder())
                .orElse(AccountStatus.UP_TO_DATE);
    }

    public boolean has(Kind kind) {
        return items.stream().anyMatch(item -> item.kind() == kind);
    }

    // O que o paciente tem para acertar agora: em atraso + em aberto + devendo (o crédito fica de fora)
    public Money receivable() {
        return sumOf(items.stream().filter(item -> item.kind() != Kind.CREDIT));
    }

    private static Money sumOf(Stream<Item> selected) {
        return Money.of(selected.map(item -> item.amount().amount()).reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    // overdue = o que falta das parcelas vencidas; open = o que falta das sessões em aberto, com as
    // origens delas
    static PatientSituation ofContract(ContractStatus contractStatus, BigDecimal balance, Money overdue, Money open,
            List<Origin> openOrigins) {
        if (contractStatus != ContractStatus.CURRENT) {
            return ofBalance(balance, Kind.OWING, Origin.CONTRACT_BALANCE);
        }
        List<Item> items = new ArrayList<>();
        if (overdue.isPositive()) {
            items.add(new Item(Kind.LATE, overdue, List.of(Origin.INSTALLMENTS)));
        }
        if (open.isPositive()) {
            items.add(new Item(Kind.OPEN, open, List.copyOf(openOrigins)));
        }
        return new PatientSituation(items);
    }

    static PatientSituation ofSingleSession(BigDecimal balance) {
        return ofBalance(balance, Kind.OPEN, Origin.SINGLE_SESSION);
    }

    // Saldo negativo = debtKind; positivo = com crédito; zero = em dia
    private static PatientSituation ofBalance(BigDecimal balance, Kind debtKind, Origin origin) {
        if (balance.signum() < 0) {
            return new PatientSituation(List.of(new Item(debtKind, Money.of(balance.negate()), List.of(origin))));
        }
        if (balance.signum() > 0) {
            return new PatientSituation(List.of(new Item(Kind.CREDIT, Money.of(balance), List.of(origin))));
        }
        return new PatientSituation(List.of());
    }
}
