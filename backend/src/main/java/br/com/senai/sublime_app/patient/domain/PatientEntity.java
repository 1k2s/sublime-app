package br.com.senai.sublime_app.patient.domain;

import java.time.LocalDate;
import java.util.function.Function;

import br.com.senai.sublime_app.provider.domain.ProviderEntity;
import br.com.senai.sublime_app.shared.exception.BusinessRuleException;
import br.com.senai.sublime_app.shared.exception.ConflictException;
import br.com.senai.sublime_app.user.domain.UserEntity;
import br.com.senai.sublime_app.user.enums.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "patient")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class PatientEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true, length = 11)
    private String cpf;

    @Column(name = "birth_date", nullable = false)
    private LocalDate birthDate;

    @Column(length = 20)
    private String phone;

    private String email;

    @Embedded
    private Address address;

    // Origem: prestador que trouxe o paciente (null = paciente da clínica). Define o
    // percentual de repasse dos atendimentos. Ver domain-model.md, "Origem do paciente".
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "referring_provider_id")
    private ProviderEntity referringProvider;

    @Column(nullable = false)
    private boolean active;

    // O acesso ao app: o usuário do paciente (null = sem acesso). Opcional, ao contrário do
    // prestador: nem todo paciente usa o app. Ver "Acesso ao app" em Patient, no domain-model
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", unique = true)
    private UserEntity user;

    // Construtor de negócio: todo paciente novo nasce ativo e sem id (gerado pelo banco)
    public PatientEntity(String name, String cpf, LocalDate birthDate, String phone, String email,
            Address address, ProviderEntity referringProvider) {
        validatePersonalInfo(name, cpf, birthDate);
        validateReferringProvider(referringProvider, null);
        this.name = name;
        this.cpf = cpf;
        this.birthDate = birthDate;
        this.phone = phone;
        this.email = email;
        this.address = address;
        this.referringProvider = referringProvider;
        this.active = true;
    }

    // Dados cadastrais básicos, atualizados juntos no fluxo de edição do paciente
    public void updatePersonalInfo(String name, String cpf, LocalDate birthDate) {
        validatePersonalInfo(name, cpf, birthDate);
        this.name = name;
        this.cpf = cpf;
        this.birthDate = birthDate;
    }

    // Substitui telefone e e-mail juntos, em vez de dois setters soltos: os dois
    // costumam ser atualizados no mesmo fluxo de "atualizar contato" do paciente.
    public void updateContactInfo(String phone, String email) {
        this.phone = phone;
        this.email = email;
    }

    // Endereço é Value Object: sempre substituído por inteiro, nunca editado
    // campo a campo (ver Address).
    public void updateAddress(Address newAddress) {
        this.address = newAddress;
    }

    // Troca a origem (ex: corrigir um cadastro). null = paciente da clínica. Os
    // atendimentos já lançados não mudam: o percentual aplicado é snapshot.
    public void updateReferringProvider(ProviderEntity newReferringProvider) {
        validateReferringProvider(newReferringProvider, this.referringProvider);
        this.referringProvider = newReferringProvider;
    }

    // Reativação: o paciente volta a poder entrar em contratos e atendimentos novos
    public void activate() {
        requireInactive();
        this.active = true;
    }

    public void deactivate() {
        requireActive();
        this.active = false;
    }

    // Dá ao paciente o acesso ao app. As regras são conferidas antes de criar o usuário: quem
    // chama informa como criá-lo (o service, com a senha), e recebe o e-mail do cadastro, que é o
    // login. Ver "Acesso ao app" em Patient, no domain-model
    public void grantAppAccess(Function<String, UserEntity> createUserWithEmail) {
        requireActiveForAppAccess();
        requireEmailForAppAccess();
        requireNoAppAccess();
        UserEntity appUser = createUserWithEmail.apply(email);
        validateAppUser(appUser);
        this.user = appUser;
    }

    public boolean hasAppAccess() {
        return user != null;
    }

    // Paciente inativo não entra em nada novo (como no contrato e no lançamento)
    private void requireActiveForAppAccess() {
        if (!active) {
            throw new BusinessRuleException("O paciente está inativo.");
        }
    }

    // O e-mail do cadastro é o login do app
    private void requireEmailForAppAccess() {
        if (email == null || email.isBlank()) {
            throw new BusinessRuleException("O paciente precisa de um e-mail no cadastro para ter acesso ao app.");
        }
    }

    // Um usuário por paciente: criar de novo é 409 (o estado já era esse)
    private void requireNoAppAccess() {
        if (user != null) {
            throw new ConflictException("O paciente já tem acesso ao app.");
        }
    }

    // O usuário do app é sempre um PATIENT com o e-mail do cadastro: um usuário da tela de
    // Usuários (admin ou prestador) nunca vira o acesso de um paciente
    private void validateAppUser(UserEntity appUser) {
        if (appUser == null || appUser.getRole() != Role.PATIENT) {
            throw new BusinessRuleException("O acesso ao app precisa de um usuário com o perfil de paciente.");
        }
        if (!appUser.getEmail().equalsIgnoreCase(email)) {
            throw new BusinessRuleException("O usuário do app precisa ter o e-mail do cadastro do paciente.");
        }
    }

    // Inativar duas vezes não é uma operação válida: 409 avisa que o estado já era esse
    private void requireActive() {
        if (!active) {
            throw new ConflictException("O paciente já está inativo.");
        }
    }

    // Reativar um paciente já ativo não é uma operação válida: 409 avisa que o estado já era esse
    private void requireInactive() {
        if (active) {
            throw new ConflictException("O paciente já está ativo.");
        }
    }

    // Invariantes do paciente, válidas para qualquer caminho que crie ou edite o
    // cadastro. O CPF é a identidade do paciente (base da checagem de duplicidade),
    // por isso o formato é garantido aqui e não só no DTO.
    private static void validatePersonalInfo(String name, String cpf, LocalDate birthDate) {
        if (name == null || name.isBlank()) {
            throw new BusinessRuleException("O nome do paciente é obrigatório.");
        }
        if (cpf == null || !cpf.matches("\\d{11}")) {
            throw new BusinessRuleException("O CPF deve conter exatamente 11 dígitos, sem pontuação.");
        }
        if (birthDate == null || birthDate.isAfter(LocalDate.now())) {
            throw new BusinessRuleException("A data de nascimento é obrigatória e não pode ser futura.");
        }
    }

    // Prestador atribuído como origem precisa estar ativo; manter o mesmo de antes é
    // permitido mesmo que ele tenha sido inativado depois (o que é novo precisa ser
    // válido — mesma ideia do aditivo de contrato). Compara ids: relação LAZY pode vir
    // como proxy do Hibernate.
    private static void validateReferringProvider(ProviderEntity newProvider, ProviderEntity currentProvider) {
        if (newProvider == null) {
            return;
        }
        boolean sameAsCurrent = currentProvider != null && currentProvider.getId().equals(newProvider.getId());
        if (!newProvider.isActive() && !sameAsCurrent) {
            throw new BusinessRuleException("O prestador informado como origem do paciente está inativo.");
        }
    }
}
