package br.com.senai.sublime_app.patient;

import static br.com.senai.sublime_app.ApiTestClient.body;
import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;

import br.com.senai.sublime_app.ApiScenario;
import br.com.senai.sublime_app.ApiScenario.AppPatient;
import br.com.senai.sublime_app.ApiTestClient.ApiResponse;
import br.com.senai.sublime_app.IntegrationTest;

// A criação do acesso do paciente ao app pela API: o usuário PATIENT com o e-mail do cadastro e o
// primeiro acesso, os erros e quem pode criar. Ver "Acesso ao app" em Patient, no domain-model
@IntegrationTest
class PatientAppAccessApiIntegrationTest {

    private static final String PROVISIONAL = "Provisoria@2026";

    @Autowired
    private ApplicationContext context;

    private ApiScenario scenario;

    @BeforeEach
    void setUp() {
        scenario = new ApiScenario(context);
    }

    @Test
    @DisplayName("Admin cria o acesso: 201 com appAccess; o login pede o primeiro acesso, que devolve o token")
    void grantsAccessAndRequiresFirstAccess() {
        AppPatient patient = scenario.patientWithEmail("Rafael Almeida Souza");

        ApiResponse granted = scenario.grantAppAccess(patient.id()).expect(201);

        assertThat(granted.<Boolean>read("$.appAccess")).isTrue();
        assertThat(scenario.api.get("/api/patients/" + patient.id()).expect(200).<Boolean>read("$.appAccess")).isTrue();
        ApiResponse login = scenario.api.post("/api/auth/login", body("email", patient.email(), "password", PROVISIONAL))
                .expect(403);
        assertThat(login.<Boolean>read("$.firstAccessRequired")).isTrue();
        ApiResponse firstAccess = scenario.api.post("/api/auth/first-access", body("email", patient.email(),
                "provisionalPassword", PROVISIONAL, "newPassword", "Paciente@2026")).expect(200);
        assertThat(firstAccess.<String>read("$.token")).isNotBlank();
    }

    @Test
    @DisplayName("De novo para o mesmo paciente: 409")
    void onlyOneAccess() {
        AppPatient patient = scenario.patientWithEmail("Paciente Duplicado");
        scenario.grantAppAccess(patient.id()).expect(201);

        scenario.grantAppAccess(patient.id()).expectError(409, "O paciente já tem acesso ao app.");
    }

    @Test
    @DisplayName("Paciente sem e-mail: 400, sem criar usuário")
    void requiresEmail() {
        Long patientId = scenario.patient("Paciente Sem Email");

        scenario.grantAppAccess(patientId)
                .expectError(400, "O paciente precisa de um e-mail no cadastro para ter acesso ao app.");
        assertThat(scenario.api.get("/api/patients/" + patientId).expect(200).<Boolean>read("$.appAccess")).isFalse();
    }

    @Test
    @DisplayName("Paciente inativo: 400")
    void requiresActivePatient() {
        AppPatient patient = scenario.patientWithEmail("Paciente Inativo");
        scenario.api.delete("/api/patients/" + patient.id()).expect(204);

        scenario.grantAppAccess(patient.id()).expectError(400, "O paciente está inativo.");
    }

    @Test
    @DisplayName("E-mail do paciente já usado por outro usuário: 409, e o paciente continua sem acesso")
    void emailAlreadyInUse() {
        AppPatient patient = scenario.patientWithEmail("Paciente Email Usado");
        scenario.api.post("/api/users", body("email", patient.email(), "password", "Usuario@2026", "role", "PROVIDER"))
                .expect(201);

        scenario.grantAppAccess(patient.id())
                .expectError(409, "Já existe um usuário cadastrado com o e-mail: " + patient.email());
        assertThat(scenario.api.get("/api/patients/" + patient.id()).expect(200).<Boolean>read("$.appAccess"))
                .isFalse();
    }

    @Test
    @DisplayName("Senha provisória fraca: 400 da senha forte")
    void requiresStrongPassword() {
        AppPatient patient = scenario.patientWithEmail("Paciente Senha Fraca");

        scenario.api.post("/api/patients/" + patient.id() + "/app-access", body("password", "123")).expect(400);
    }

    @Test
    @DisplayName("Pela tela de Usuários, o perfil PATIENT é recusado (o acesso nasce pelo cadastro do paciente)")
    void usersScreenRefusesPatientRole() {
        scenario.api.post("/api/users", body("email", "paciente-solto@api.test", "password", "Usuario@2026",
                "role", "PATIENT")).expectError(400, "O acesso do paciente é criado pelo cadastro do paciente.");
    }

    @Test
    @DisplayName("O paciente logado não cria acesso nem lê pacientes: 403")
    void patientCannotUseAdminRoutes() {
        AppPatient patient = scenario.patientWithEmail("Paciente Curioso");
        AppPatient other = scenario.patientWithEmail("Outro Paciente");
        scenario.enterAsPatient(patient);

        scenario.grantAppAccess(other.id()).expect(403);
        scenario.api.get("/api/patients").expect(403);
        scenario.api.get("/api/patients/" + other.id()).expect(403);
    }
}
