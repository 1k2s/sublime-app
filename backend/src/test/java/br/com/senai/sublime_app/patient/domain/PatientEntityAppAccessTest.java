package br.com.senai.sublime_app.patient.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.util.concurrent.atomic.AtomicBoolean;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import br.com.senai.sublime_app.shared.exception.BusinessRuleException;
import br.com.senai.sublime_app.shared.exception.ConflictException;
import br.com.senai.sublime_app.user.domain.UserEntity;
import br.com.senai.sublime_app.user.enums.Role;

// O acesso do paciente ao app: as regras da entidade, conferidas antes de o usuário ser criado.
// Ver "Acesso ao app" em Patient, no domain-model
class PatientEntityAppAccessTest {

    private static final String EMAIL = "rafael.souza@email.com";

    @Test
    @DisplayName("Paciente ativo, com e-mail e sem acesso: o usuário PATIENT criado com o e-mail do cadastro")
    void grantsAccessWithTheRegistrationEmail() {
        PatientEntity patient = patient(EMAIL);

        patient.grantAppAccess(email -> patientUser(email));

        assertThat(patient.hasAppAccess()).isTrue();
        assertThat(patient.getUser().getEmail()).isEqualTo(EMAIL);
        assertThat(patient.getUser().getRole()).isEqualTo(Role.PATIENT);
    }

    @Test
    @DisplayName("Paciente sem e-mail: recusado, e o usuário nem é criado")
    void requiresEmail() {
        PatientEntity patient = patient(null);
        AtomicBoolean created = new AtomicBoolean(false);

        assertThatThrownBy(() -> patient.grantAppAccess(email -> {
            created.set(true);
            return patientUser(email);
        }))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessage("O paciente precisa de um e-mail no cadastro para ter acesso ao app.");
        assertThat(created).isFalse();
        assertThat(patient.hasAppAccess()).isFalse();
    }

    @Test
    @DisplayName("Paciente inativo: recusado")
    void requiresActivePatient() {
        PatientEntity patient = patient(EMAIL);
        patient.deactivate();

        assertThatThrownBy(() -> patient.grantAppAccess(email -> patientUser(email)))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessage("O paciente está inativo.");
    }

    @Test
    @DisplayName("Paciente que já tem acesso: 409, e um segundo usuário nem é criado")
    void onlyOneAccess() {
        PatientEntity patient = patient(EMAIL);
        patient.grantAppAccess(email -> patientUser(email));
        AtomicBoolean createdAgain = new AtomicBoolean(false);

        assertThatThrownBy(() -> patient.grantAppAccess(email -> {
            createdAgain.set(true);
            return patientUser(email);
        }))
                .isInstanceOf(ConflictException.class)
                .hasMessage("O paciente já tem acesso ao app.");
        assertThat(createdAgain).isFalse();
    }

    @Test
    @DisplayName("Usuário que não é PATIENT (admin ou prestador): nunca vira o acesso de um paciente")
    void requiresPatientRole() {
        PatientEntity patient = patient(EMAIL);

        assertThatThrownBy(() -> patient.grantAppAccess(email -> new UserEntity(email, "hash", Role.PROVIDER)))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessage("O acesso ao app precisa de um usuário com o perfil de paciente.");
        assertThat(patient.hasAppAccess()).isFalse();
    }

    @Test
    @DisplayName("Usuário com outro e-mail: recusado (o login do app é o e-mail do cadastro)")
    void requiresSameEmail() {
        PatientEntity patient = patient(EMAIL);

        assertThatThrownBy(() -> patient.grantAppAccess(email -> patientUser("outro@email.com")))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessage("O usuário do app precisa ter o e-mail do cadastro do paciente.");
    }

    private static PatientEntity patient(String email) {
        return new PatientEntity("Rafael Almeida Souza", "12345678901", LocalDate.of(1992, 7, 22), null, email, null,
                null);
    }

    private static UserEntity patientUser(String email) {
        return new UserEntity(email, "hash", Role.PATIENT);
    }
}
