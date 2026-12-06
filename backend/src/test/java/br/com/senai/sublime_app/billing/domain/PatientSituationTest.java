package br.com.senai.sublime_app.billing.domain;

import static br.com.senai.sublime_app.billing.domain.BillingTestData.SPECIALIZED_GROUP_ID;
import static br.com.senai.sublime_app.billing.domain.BillingTestData.STANDARD_GROUP_ID;
import static br.com.senai.sublime_app.billing.domain.BillingTestData.START;
import static br.com.senai.sublime_app.billing.domain.BillingTestData.money;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.groups.Tuple.tuple;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import br.com.senai.sublime_app.billing.domain.PatientSituation.Kind;
import br.com.senai.sublime_app.billing.domain.PatientSituation.Origin;
import br.com.senai.sublime_app.consultation.domain.ConsultationConsumption;
import br.com.senai.sublime_app.consultation.domain.PricingSource;
import br.com.senai.sublime_app.contract.domain.ContractEntity;
import br.com.senai.sublime_app.pricing.domain.Money;

// A divisão do pago pelo destino do pagamento e a situação do paciente (ver "Destino do pagamento"
// e "Situação do paciente" em Payment, no domain-model). O cenário: a Ana (BillingTestData), 3
// parcelas de R$ 668,00 (02/11, 02/12, 02/01), RPG a R$ 167,00 e a Quiropraxia fora do contrato
// (o de-para) a R$ 132,00. Antes do vencimento da 2ª = 25/11; depois = 10/12
class PatientSituationTest {

    private static final LocalDate BEFORE_SECOND_DUE = LocalDate.of(2026, 11, 25);
    private static final LocalDate AFTER_SECOND_DUE = LocalDate.of(2026, 12, 10);
    // depois do fim do contrato (12 semanas a partir de 02/11)
    private static final LocalDate AFTER_END = LocalDate.of(2027, 3, 1);
    private static final Money ZERO = Money.of(BigDecimal.ZERO);

    private final AtomicLong ids = new AtomicLong(5000);
    private BillingTestData data;
    private ContractEntity contract;

    @BeforeEach
    void setUp() {
        data = new BillingTestData();
        contract = data.anaContract();
    }

    @Test
    @DisplayName("Antes do vencimento, usou mais do que pagou: em dia (sem saldo negativo na situação)")
    void upToDateEvenWithNegativeBalance() {
        ContractAccount account = account(rpg(5), "668.00", "0.00", BEFORE_SECOND_DUE);

        assertThat(account.balance()).isEqualByComparingTo("-167.00");
        assertThat(account.situation().items()).isEmpty();
    }

    @Test
    @DisplayName("Antes do vencimento, com a Quiropraxia: só o em aberto, fora do contrato")
    void openBeforeDue() {
        ContractAccount account = account(withChiropractic(rpg(4)), "668.00", "0.00", BEFORE_SECOND_DUE);

        assertSituation(account, tuple(Kind.OPEN, "132.00", List.of(Origin.OUT_OF_CONTRACT)));
    }

    @Test
    @DisplayName("Depois do vencimento, sem pagar a 2ª: em atraso pela parcela")
    void lateAfterDue() {
        ContractAccount account = account(rpg(6), "668.00", "0.00", AFTER_SECOND_DUE);

        assertSituation(account, tuple(Kind.LATE, "668.00", List.of(Origin.INSTALLMENTS)));
    }

    @Test
    @DisplayName("Depois do vencimento, com a Quiropraxia: em atraso e em aberto, cada um com o seu valor")
    void lateAndOpen() {
        ContractAccount account = account(withChiropractic(rpg(6)), "668.00", "0.00", AFTER_SECOND_DUE);

        assertSituation(account,
                tuple(Kind.LATE, "668.00", List.of(Origin.INSTALLMENTS)),
                tuple(Kind.OPEN, "132.00", List.of(Origin.OUT_OF_CONTRACT)));
    }

    @Test
    @DisplayName("Pagou a 2ª parcela antes do vencimento, com a Quiropraxia: a parcela paga, a Quiropraxia em aberto")
    void installmentPaymentKeepsOpenSessions() {
        ContractAccount account = account(withChiropractic(rpg(5)), "1336.00", "0.00", BEFORE_SECOND_DUE);

        assertThat(account.installments()).extracting(InstallmentState::status).containsExactly(
                InstallmentState.Status.PAID, InstallmentState.Status.PAID, InstallmentState.Status.NEXT);
        assertSituation(account, tuple(Kind.OPEN, "132.00", List.of(Origin.OUT_OF_CONTRACT)));
    }

    @Test
    @DisplayName("Pagou a Quiropraxia para as sessões em aberto: em dia, e a 2ª parcela continua inteira")
    void openSessionsPaymentDoesNotTouchInstallments() {
        ContractAccount account = account(withChiropractic(rpg(4)), "800.00", "132.00", BEFORE_SECOND_DUE);

        assertThat(account.situation().items()).isEmpty();
        assertThat(account.installments().get(1).paid().amount()).isEqualByComparingTo("0.00");
        assertThat(account.suggestions()).extracting(PaymentSuggestion::type)
                .doesNotContain(PaymentSuggestion.Type.OPEN_SESSIONS);
    }

    @Test
    @DisplayName("O que passa do em aberto vai para as parcelas")
    void openSessionsExcessGoesToInstallments() {
        ContractAccount account = account(withChiropractic(rpg(4)), "868.00", "200.00", BEFORE_SECOND_DUE);

        assertThat(account.situation().items()).isEmpty();
        assertThat(account.installments().get(1).paid().amount()).isEqualByComparingTo("68.00");
    }

    @Test
    @DisplayName("O que passa do total das parcelas abate o em aberto")
    void installmentsExcessGoesToOpenSessions() {
        ContractAccount account = account(withChiropractic(rpg(12)), "2136.00", "0.00", BEFORE_SECOND_DUE);

        assertThat(account.openSessions().amount()).isEqualByComparingTo("0.00");
        assertThat(account.situation().items()).isEmpty();
    }

    @Test
    @DisplayName("A 13ª sessão de RPG num contrato de 12: em aberto pelo valor da sessão, além do contratado")
    void beyondContract() {
        ContractAccount account = account(rpg(13), "2004.00", "0.00", BEFORE_SECOND_DUE);

        assertSituation(account, tuple(Kind.OPEN, "167.00", List.of(Origin.BEYOND_CONTRACT)));
    }

    @Test
    @DisplayName("O pago das sessões em aberto quita a mais antiga: sobra só a origem da mais recente")
    void openSessionsPaidOldestFirst() {
        List<ConsultationConsumption> rows = rpg(13);
        rows.add(row(PricingSource.EQUIVALENT_PLAN, "132.00", SPECIALIZED_GROUP_ID, START.minusDays(1)));

        ContractAccount account = account(rows, "2136.00", "132.00", BEFORE_SECOND_DUE);

        assertSituation(account, tuple(Kind.OPEN, "167.00", List.of(Origin.BEYOND_CONTRACT)));
    }

    @Test
    @DisplayName("A sugestão das sessões em aberto aparece mesmo com o valor de outra sugestão")
    void openSessionsSuggestion() {
        List<ConsultationConsumption> rows = rpg(4);
        rows.add(row(PricingSource.EQUIVALENT_PLAN, "668.00", SPECIALIZED_GROUP_ID, START));

        ContractAccount account = account(rows, "668.00", "0.00", BEFORE_SECOND_DUE);

        assertThat(account.suggestions()).extracting(PaymentSuggestion::type, s -> s.amount().amount().toPlainString())
                .contains(tuple(PaymentSuggestion.Type.OPEN_INSTALLMENT, "668.00"),
                        tuple(PaymentSuggestion.Type.OPEN_SESSIONS, "668.00"));
    }

    @Test
    @DisplayName("O destino de cada sugestão: as parcelas nas de parcela; as sessões em aberto nela e no saldo devedor")
    void suggestionDestinations() {
        ContractAccount withOpen = account(withChiropractic(rpg(4)), "0.00", "0.00", BEFORE_SECOND_DUE);
        ContractAccount withoutOpen = account(rpg(5), "668.00", "0.00", AFTER_END);

        assertThat(withOpen.suggestions()).extracting(PaymentSuggestion::type, PaymentSuggestion::destination)
                .containsExactly(
                        tuple(PaymentSuggestion.Type.OPEN_INSTALLMENT, PaymentDestination.INSTALLMENTS),
                        tuple(PaymentSuggestion.Type.ALL_OPEN_INSTALLMENTS, PaymentDestination.INSTALLMENTS),
                        tuple(PaymentSuggestion.Type.OPEN_SESSIONS, PaymentDestination.OPEN_SESSIONS),
                        tuple(PaymentSuggestion.Type.BALANCE_DUE, PaymentDestination.OPEN_SESSIONS));
        assertThat(withoutOpen.suggestions()).extracting(PaymentSuggestion::type, PaymentSuggestion::destination)
                .containsExactly(tuple(PaymentSuggestion.Type.BALANCE_DUE, PaymentDestination.INSTALLMENTS));
    }

    @Test
    @DisplayName("Contrato terminado com saldo negativo: devendo, uma linha só pelo saldo")
    void owingAfterEnd() {
        ContractAccount account = account(withChiropractic(rpg(12)), "1804.00", "0.00", AFTER_END);

        assertSituation(account, tuple(Kind.OWING, "332.00", List.of(Origin.CONTRACT_BALANCE)));
    }

    @Test
    @DisplayName("Contrato terminado com saldo positivo: com crédito")
    void creditAfterEnd() {
        ContractAccount account = account(rpg(10), "2004.00", "0.00", AFTER_END);

        assertSituation(account, tuple(Kind.CREDIT, "334.00", List.of(Origin.CONTRACT_BALANCE)));
    }

    @Test
    @DisplayName("Avulso com saldo devedor: em aberto, sessão avulsa")
    void singleSessionOpen() {
        SingleSessionAccount account = SingleSessionAccount.of(
                List.of(row(PricingSource.SINGLE_SESSION, "231.00", SPECIALIZED_GROUP_ID, START)), ZERO);

        assertThat(account.situation().items()).extracting(item -> item.kind(),
                item -> item.amount().amount().toPlainString(), item -> item.origins())
                .containsExactly(tuple(Kind.OPEN, "231.00", List.of(Origin.SINGLE_SESSION)));
    }

    // ---------------------------------------------------------------------------

    // chainPayments = todos os pagamentos; openSessionsPayments = a parte para as sessões em aberto
    private ContractAccount account(List<ConsultationConsumption> rows, String chainPayments,
            String openSessionsPayments, LocalDate today) {
        return ContractAccount.of(contract, rows, money(chainPayments), money(openSessionsPayments), ZERO, ZERO,
                today);
    }

    private static void assertSituation(ContractAccount account, org.assertj.core.groups.Tuple... expected) {
        assertThat(account.situation().items()).extracting(item -> item.kind(),
                item -> item.amount().amount().toPlainString(), item -> item.origins())
                .containsExactly(expected);
    }

    // As sessões de RPG, uma por dia a partir do início (a ordem do atendimento)
    private List<ConsultationConsumption> rpg(int count) {
        List<ConsultationConsumption> rows = new ArrayList<>();
        for (int index = 0; index < count; index++) {
            rows.add(row(PricingSource.CONTRACT_ITEM, "167.00", STANDARD_GROUP_ID, START.plusDays(index)));
        }
        return rows;
    }

    // Mais uma Quiropraxia fora do contrato, depois das sessões dadas
    private List<ConsultationConsumption> withChiropractic(List<ConsultationConsumption> rows) {
        rows.add(row(PricingSource.EQUIVALENT_PLAN, "132.00", SPECIALIZED_GROUP_ID, START.plusDays(rows.size())));
        return rows;
    }

    private ConsultationConsumption row(PricingSource source, String value, Long groupId, LocalDate occurredAt) {
        Long contractId = source == PricingSource.SINGLE_SESSION ? null : 1L;
        return new ConsultationConsumption(ids.incrementAndGet(), contractId, data.ana.getId(), source, money(value),
                true, groupId, occurredAt);
    }
}
