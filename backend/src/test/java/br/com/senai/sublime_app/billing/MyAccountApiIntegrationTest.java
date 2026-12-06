package br.com.senai.sublime_app.billing;

import static br.com.senai.sublime_app.ApiTestClient.body;
import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.security.crypto.password.PasswordEncoder;

import br.com.senai.sublime_app.ApiScenario;
import br.com.senai.sublime_app.ApiScenario.AppPatient;
import br.com.senai.sublime_app.ApiTestClient.ApiResponse;
import br.com.senai.sublime_app.IntegrationTest;
import br.com.senai.sublime_app.user.domain.UserEntity;
import br.com.senai.sublime_app.user.enums.Role;
import br.com.senai.sublime_app.user.repository.UserRepository;

// As leituras do app do paciente pela API (/api/me): a conta, as sessões e os pagamentos do próprio
// paciente, sem os dados da clínica, e quem pode lê-las. O contrato padrão do cenário: Evolução, RPG
// 60 min semanal = 12 × R$ 167,00 = R$ 2.004,00 em 3 parcelas de R$ 668,00. Ver "As leituras do app"
// em Payment, no domain-model
@IntegrationTest
class MyAccountApiIntegrationTest {

    // O que é da clínica e nunca vai para o paciente (o valor da sessão e o do contrato vão)
    private static final String[] CLINIC_ONLY_FIELDS = {"paymentSuggestions", "warnings", "usedValue",
            "baseValue", "payout", "commission", "netAmount", "fee" };

    @Autowired
    private ApplicationContext context;

    private ApiScenario scenario;
    private LocalDate start;

    @BeforeEach
    void setUp() {
        scenario = new ApiScenario(context);
        // 1º vencimento (a 1ª parcela) há 20 dias; a 2ª ainda não venceu
        start = scenario.today.minusDays(20);
    }

    @Test
    @DisplayName("A conta: 6 de 12 sessões e R$ 668,00 pagos antes do 2º vencimento → em dia na situação (saldo − R$ 334,00), com o detalhe do contrato, sem os dados da clínica")
    void account() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Almeida Souza");
        Long contract = scenario.contract(rafael.id(), 20);
        scenario.launchMany(rafael.id(), contract, "RPG", start, 6);
        scenario.pay(rafael.id(), contract, "668.00");
        scenario.enterAsPatient(rafael);

        ApiResponse account = scenario.api.get("/api/me/account").expect(200);

        assertThat(account.<String>read("$.patientName")).isEqualTo("Rafael Almeida Souza");
        assertThat(account.<String>read("$.contracts[0].planName")).isEqualTo("Evolução");
        assertThat(account.decimal("$.contracts[0].totalValue")).isEqualByComparingTo("2004.00");
        assertThat(account.decimal("$.contracts[0].paid")).isEqualByComparingTo("668.00");
        assertThat(account.decimal("$.contracts[0].balance")).isEqualByComparingTo("-334.00");
        assertThat(account.<String>read("$.contracts[0].status")).isEqualTo("UP_TO_DATE");
        assertThat(account.<Integer>read("$.contracts[0].items[0].used")).isEqualTo(6);
        assertThat(account.<Integer>read("$.contracts[0].items[0].contracted")).isEqualTo(12);
        assertThat(account.<Integer>read("$.contracts[0].installments.paidCount")).isEqualTo(1);
        assertThat(account.<List<Object>>read("$.contracts[0].situation")).isEmpty();
        assertThat(account.<String>read("$.contracts[0].startDate")).isEqualTo(start.toString());
        assertThat(account.<String>read("$.contracts[0].paymentMethod")).isEqualTo("PIX");
        assertThat(account.<String>read("$.contracts[0].installments.firstDueDate")).isEqualTo(start.toString());
        assertThat(account.decimal("$.contracts[0].installments.firstValue")).isEqualByComparingTo("668.00");
        assertThat(account.<String>read("$.contracts[0].items[0].frequency")).isEqualTo("ONCE_A_WEEK");
        assertThat(account.decimal("$.contracts[0].items[0].sessionValue")).isEqualByComparingTo("167.00");
        assertThat(account.decimal("$.contracts[0].items[0].contractedValue")).isEqualByComparingTo("2004.00");
        assertThat(account.<Object>read("$.singleSession")).isNull();
        assertThat(account.body()).doesNotContain(CLINIC_ONLY_FIELDS);
    }

    @Test
    @DisplayName("As sessões: da mais recente para a mais antiga, numeradas (6ª de 12), com o valor")
    void sessions() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Sessões");
        Long contract = scenario.contract(rafael.id(), 20);
        scenario.launchMany(rafael.id(), contract, "RPG", start, 6);
        scenario.enterAsPatient(rafael);

        ApiResponse sessions = scenario.api.get("/api/me/sessions").expect(200);

        assertThat(sessions.<List<Object>>read("$")).hasSize(6);
        assertThat(sessions.<String>read("$[0].occurredAt")).isEqualTo(start.plusDays(5).toString());
        assertThat(sessions.<Integer>read("$[0].number")).isEqualTo(6);
        assertThat(sessions.<Integer>read("$[0].contractedCount")).isEqualTo(12);
        assertThat(sessions.<Integer>read("$[5].number")).isEqualTo(1);
        assertThat(sessions.<String>read("$[0].techniqueName")).isEqualTo("RPG");
        assertThat(sessions.<String>read("$[0].providerName")).isEqualTo("Prestador de teste");
        assertThat(sessions.<String>read("$[0].status")).isEqualTo("ATTENDED");
        assertThat(sessions.decimal("$[0].value")).isEqualByComparingTo("167.00");
        assertThat(sessions.body()).doesNotContain(CLINIC_ONLY_FIELDS);
    }

    @Test
    @DisplayName("A situação antes do 2º vencimento, com uma Quiropraxia fora do contrato: só o em aberto (R$ 132,00)")
    void situationWithOpenSessions() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Em Aberto");
        Long contract = scenario.contract(rafael.id(), 20);
        scenario.launchMany(rafael.id(), contract, "RPG", start, 4);
        scenario.launch(rafael.id(), contract, "Quiropraxia", start.plusDays(5));
        scenario.pay(rafael.id(), contract, "668.00");
        scenario.enterAsPatient(rafael);

        ApiResponse account = scenario.api.get("/api/me/account").expect(200);
        ApiResponse sessions = scenario.api.get("/api/me/sessions").expect(200);

        assertThat(account.<List<String>>read("$.contracts[0].situation[*].kind")).containsExactly("OPEN");
        assertThat(account.decimal("$.contracts[0].situation[0].amount")).isEqualByComparingTo("132.00");
        assertThat(account.<List<String>>read("$.contracts[0].situation[0].origins"))
                .containsExactly("OUT_OF_CONTRACT");
        assertThat(sessions.<String>read("$[0].tag")).isEqualTo("OUT_OF_CONTRACT");
        assertThat(sessions.decimal("$[0].value")).isEqualByComparingTo("132.00");
    }

    @Test
    @DisplayName("A situação com a 2ª parcela vencida e a Quiropraxia: em atraso (R$ 668,00) e em aberto (R$ 132,00)")
    void situationLateAndOpen() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Atraso");
        // 1º vencimento há 40 dias: a 2ª parcela venceu; a 3ª, não
        LocalDate earlier = scenario.today.minusDays(40);
        Long contract = scenario.contract(rafael.id(), 40);
        scenario.launchMany(rafael.id(), contract, "RPG", earlier, 6);
        scenario.launch(rafael.id(), contract, "Quiropraxia", earlier.plusDays(7));
        scenario.pay(rafael.id(), contract, "668.00");
        scenario.enterAsPatient(rafael);

        ApiResponse account = scenario.api.get("/api/me/account").expect(200);

        assertThat(account.<List<String>>read("$.contracts[0].situation[*].kind")).containsExactly("LATE", "OPEN");
        assertThat(account.decimal("$.contracts[0].situation[0].amount")).isEqualByComparingTo("668.00");
        assertThat(account.<List<String>>read("$.contracts[0].situation[0].origins")).containsExactly("INSTALLMENTS");
        assertThat(account.decimal("$.contracts[0].situation[1].amount")).isEqualByComparingTo("132.00");
    }

    @Test
    @DisplayName("O pagamento das sessões em aberto: em dia, e a 2ª parcela continua inteira (no app e no Financeiro)")
    void openSessionsPayment() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Destino");
        Long contract = scenario.contract(rafael.id(), 20);
        scenario.launchMany(rafael.id(), contract, "RPG", start, 4);
        scenario.launch(rafael.id(), contract, "Quiropraxia", start.plusDays(5));
        scenario.pay(rafael.id(), contract, "668.00");
        Map<String, Object> chiropractic = scenario.paymentBody(rafael.id(), contract, "132.00");
        chiropractic.put("destination", "OPEN_SESSIONS");
        scenario.api.post("/api/payments", chiropractic).expect(201);
        ApiResponse clinicInstallments = scenario.api.get("/api/billing/contracts/" + contract + "/installments")
                .expect(200);
        scenario.enterAsPatient(rafael);

        ApiResponse account = scenario.api.get("/api/me/account").expect(200);
        ApiResponse installments = scenario.api.get("/api/me/contracts/" + contract + "/installments").expect(200);

        assertThat(account.<List<Object>>read("$.contracts[0].situation")).isEmpty();
        assertThat(installments.decimal("$.installments[1].remaining")).isEqualByComparingTo("668.00");
        assertThat(clinicInstallments.decimal("$[0].installments[1].remaining")).isEqualByComparingTo("668.00");
    }

    @Test
    @DisplayName("O titular vê as sessões do beneficiário e os avulsos dele; o inativado sai")
    void beneficiaryAndSingleSessions() {
        AppPatient paulo = scenario.patientWithEmail("Paulo Titular");
        Long sofia = scenario.patient("Sofia Beneficiária");
        Map<String, Object> request = scenario.contractBody(paulo.id(), start);
        request.put("beneficiaryId", sofia);
        Long contract = scenario.contract(request).id();
        scenario.launch(sofia, contract, "RPG", start.plusDays(1));
        scenario.launch(paulo.id(), contract, "RPG", start.plusDays(2), "NO_SHOW");
        Long inactivated = scenario.launch(paulo.id(), contract, "RPG", start.plusDays(3));
        scenario.api.delete("/api/consultations/" + inactivated).expect(204);
        // O avulso antes do contrato (com contrato vigente na data, o lançamento pede o contrato)
        scenario.launch(paulo.id(), null, "RPG", start.minusDays(2));
        scenario.enterAsPatient(paulo);

        ApiResponse sessions = scenario.api.get("/api/me/sessions").expect(200);

        assertThat(sessions.<List<Object>>read("$")).hasSize(3);
        assertThat(sessions.<String>read("$[0].status")).isEqualTo("NO_SHOW");
        assertThat(sessions.<Integer>read("$[0].number")).isEqualTo(2);
        assertThat(sessions.<String>read("$[1].patientName")).isEqualTo("Sofia Beneficiária");
        assertThat(sessions.<Integer>read("$[1].number")).isEqualTo(1);
        assertThat(sessions.<Object>read("$[2].contractId")).isNull();
        assertThat(sessions.<Object>read("$[2].number")).isNull();
    }

    @Test
    @DisplayName("Os pagamentos: só os ativos, com o valor pago e sem o líquido e a taxa")
    void payments() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Pagamentos");
        Long contract = scenario.contract(rafael.id(), 20);
        Map<String, Object> card = scenario.paymentBody(rafael.id(), contract, "668.00");
        card.put("paymentMethod", "CREDIT_CARD");
        card.put("netAmount", "641.28");
        card.put("cardInstallments", 3);
        scenario.api.post("/api/payments", card).expect(201);
        Long wrong = scenario.pay(rafael.id(), contract, "66.80");
        scenario.api.delete("/api/payments/" + wrong).expect(204);
        scenario.enterAsPatient(rafael);

        ApiResponse payments = scenario.api.get("/api/me/payments").expect(200);

        assertThat(payments.<List<Object>>read("$")).hasSize(1);
        assertThat(payments.decimal("$[0].amount")).isEqualByComparingTo("668.00");
        assertThat(payments.<String>read("$[0].paymentMethod")).isEqualTo("CREDIT_CARD");
        assertThat(payments.<Integer>read("$[0].cardInstallments")).isEqualTo(3);
        assertThat(payments.<String>read("$[0].contractPlanName")).isEqualTo("Evolução");
        assertThat(payments.body()).doesNotContain(CLINIC_ONLY_FIELDS);
    }

    @Test
    @DisplayName("As parcelas: 3 de R$ 668,00, a 1ª paga, a 2ª a próxima e a 3ª a vencer")
    void installments() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Parcelas");
        Long contract = scenario.contract(rafael.id(), 20);
        scenario.pay(rafael.id(), contract, "668.00");
        scenario.enterAsPatient(rafael);

        ApiResponse installments = scenario.api.get("/api/me/contracts/" + contract + "/installments").expect(200);

        assertThat(installments.longAt("$.contractId")).isEqualTo(contract);
        assertThat(installments.<Integer>read("$.amendmentNumber")).isZero();
        assertThat(installments.decimal("$.paidBeforeAmendment")).isEqualByComparingTo("0");
        assertThat(installments.<List<String>>read("$.installments[*].status"))
                .containsExactly("PAID", "NEXT", "UPCOMING");
        assertThat(installments.<String>read("$.installments[0].dueDate")).isEqualTo(start.toString());
        assertThat(installments.decimal("$.installments[1].value")).isEqualByComparingTo("668.00");
        assertThat(installments.decimal("$.installments[1].remaining")).isEqualByComparingTo("668.00");
        assertThat(installments.body()).doesNotContain(CLINIC_ONLY_FIELDS);
    }

    @Test
    @DisplayName("As parcelas do contrato com aditivo: só a versão atual, com o pago antes do aditivo (pelo id de qualquer versão)")
    void installmentsOfAmendedContract() {
        AppPatient ana = scenario.patientWithEmail("Ana Aditivo");
        Long original = scenario.contract(ana.id(), 20);
        scenario.pay(ana.id(), original, "668.00");
        Long amended = scenario.amend(original, "PIX", 1, null,
                List.of(scenario.rpgItem(), scenario.chiropracticItem("ONCE_A_WEEK"))).expect(201).id();
        scenario.enterAsPatient(ana);

        ApiResponse installments = scenario.api.get("/api/me/contracts/" + original + "/installments").expect(200);

        assertThat(installments.longAt("$.contractId")).isEqualTo(amended);
        assertThat(installments.<Integer>read("$.amendmentNumber")).isEqualTo(1);
        assertThat(installments.decimal("$.paidBeforeAmendment")).isEqualByComparingTo("668.00");
        assertThat(installments.<List<String>>read("$.installments[*].status")).hasSize(1).doesNotContain("REPLACED");
        // O pagamento de antes do aditivo: a versão em que foi feito e a versão atual (a do contrato no app)
        ApiResponse payments = scenario.api.get("/api/me/payments").expect(200);
        assertThat(payments.longAt("$[0].contractId")).isEqualTo(original);
        assertThat(payments.longAt("$[0].currentContractId")).isEqualTo(amended);
    }

    @Test
    @DisplayName("A conta do contrato com aditivo: o dia do aditivo, o fim da versão anterior e o item incluído")
    void accountOfAmendedContract() {
        AppPatient ana = scenario.patientWithEmail("Ana Prorrogada");
        Long original = scenario.contract(ana.id(), 20);
        String originalEnd = scenario.api.get("/api/contracts/" + original).expect(200).read("$.endDate");
        scenario.amend(original, "PIX", 1, null,
                List.of(scenario.rpgItem(), scenario.chiropracticItem("ONCE_A_WEEK"))).expect(201);
        scenario.enterAsPatient(ana);

        ApiResponse account = scenario.api.get("/api/me/account").expect(200);

        assertThat(account.<String>read("$.contracts[0].amendedOn")).isEqualTo(scenario.today.toString());
        assertThat(account.<String>read("$.contracts[0].previousEndDate")).isEqualTo(originalEnd);
        // A Quiropraxia, incluída no aditivo, depois de o fim novo (a vigência cresce com ela)
        assertThat(account.<String>read("$.contracts[0].endDate")).isGreaterThan(originalEnd);
        assertThat(account.<List<String>>read("$.contracts[0].items[?(@.addedInCurrentVersion == true)].techniqueName"))
                .containsExactly("Quiropraxia");
        assertThat(account.<List<String>>read("$.contracts[0].items[?(@.addedInCurrentVersion == false)].techniqueName"))
                .containsExactly("RPG");
    }

    @Test
    @DisplayName("A conta do contrato original: sem o dia do aditivo e sem o fim anterior")
    void accountOfOriginalContract() {
        AppPatient ana = scenario.patientWithEmail("Ana Original");
        scenario.contract(ana.id(), 20);
        scenario.enterAsPatient(ana);

        ApiResponse account = scenario.api.get("/api/me/account").expect(200);

        assertThat(account.<Object>read("$.contracts[0].amendedOn")).isNull();
        assertThat(account.<Object>read("$.contracts[0].previousEndDate")).isNull();
    }

    @Test
    @DisplayName("As parcelas do contrato de outro paciente, ou de um que não existe: 404, a mesma resposta")
    void installmentsOfOtherPatientContract() {
        AppPatient ana = scenario.patientWithEmail("Ana Parcelas");
        AppPatient bruno = scenario.patientWithEmail("Bruno Parcelas");
        Long brunoContract = scenario.contract(bruno.id(), 20);
        scenario.enterAsPatient(ana);

        scenario.api.get("/api/me/contracts/" + brunoContract + "/installments")
                .expectError(404, "Contrato não encontrado.");
        scenario.api.get("/api/me/contracts/999999/installments").expectError(404, "Contrato não encontrado.");
    }

    @Test
    @DisplayName("Cada paciente só vê o que é dele")
    void onlyOwnData() {
        AppPatient ana = scenario.patientWithEmail("Ana Própria");
        AppPatient bruno = scenario.patientWithEmail("Bruno Outro");
        Long anaContract = scenario.contract(ana.id(), 20);
        Long brunoContract = scenario.contract(bruno.id(), 20);
        scenario.launchMany(ana.id(), anaContract, "RPG", start, 2);
        scenario.launchMany(bruno.id(), brunoContract, "RPG", start, 5);
        scenario.pay(bruno.id(), brunoContract, "668.00");
        scenario.enterAsPatient(ana);

        assertThat(scenario.api.get("/api/me/sessions").expect(200).<List<Object>>read("$")).hasSize(2);
        assertThat(scenario.api.get("/api/me/payments").expect(200).<List<Object>>read("$")).isEmpty();
        assertThat(scenario.api.get("/api/me/account").expect(200).<String>read("$.patientName"))
                .isEqualTo("Ana Própria");
    }

    @Test
    @DisplayName("O paciente não lê o Financeiro, os lançamentos nem os pacientes: 403")
    void patientOnlyReadsOwnRoutes() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Bloqueado");
        scenario.enterAsPatient(rafael);

        scenario.api.get("/api/billing/accounts").expect(403);
        scenario.api.get("/api/billing/patients/" + rafael.id() + "/account").expect(403);
        scenario.api.get("/api/consultations").expect(403);
        scenario.api.get("/api/payments?patientId=" + rafael.id()).expect(403);
        scenario.api.get("/api/users/me").expect(403);
    }

    @Test
    @DisplayName("Admin em /api/me: 403 (as leituras são só do perfil PATIENT)")
    void adminCannotReadMe() {
        scenario.api.get("/api/me/account").expect(403);
        scenario.api.get("/api/me/sessions").expect(403);
        scenario.api.get("/api/me/payments").expect(403);
        scenario.api.get("/api/me/contracts/1/installments").expect(403);
    }

    @Test
    @DisplayName("Usuário PATIENT sem paciente ligado: 404")
    void patientUserWithoutPatient() {
        String email = "paciente-solto-" + System.nanoTime() + "@api.test";
        context.getBean(UserRepository.class).save(new UserEntity(email,
                context.getBean(PasswordEncoder.class).encode("Solto@2026"), Role.PATIENT));
        scenario.api.login(email, "Solto@2026");

        scenario.api.get("/api/me/account").expectError(404, "Nenhum paciente ligado a este acesso.");
    }

    @Test
    @DisplayName("O primeiro acesso do paciente pela API e a troca da senha: o token devolvido já lê a conta")
    void firstAccessTokenReadsAccount() {
        AppPatient rafael = scenario.patientWithEmail("Rafael Primeiro Acesso");
        scenario.grantAppAccess(rafael.id()).expect(201);
        ApiResponse firstAccess = scenario.api.post("/api/auth/first-access", body("email", rafael.email(),
                "provisionalPassword", "Provisoria@2026", "newPassword", "Paciente@2026")).expect(200);

        assertThat(firstAccess.<String>read("$.user.role")).isEqualTo("PATIENT");
        scenario.api.login(rafael.email(), "Paciente@2026");
        scenario.api.get("/api/me/account").expect(200);
    }
}
