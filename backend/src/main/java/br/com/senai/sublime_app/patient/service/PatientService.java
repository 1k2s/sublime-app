package br.com.senai.sublime_app.patient.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.senai.sublime_app.patient.domain.Address;
import br.com.senai.sublime_app.patient.domain.PatientEntity;
import br.com.senai.sublime_app.patient.dto.AddressDTO;
import br.com.senai.sublime_app.patient.dto.AppAccessRequestDTO;
import br.com.senai.sublime_app.patient.dto.PatientRequestDTO;
import br.com.senai.sublime_app.patient.dto.PatientResponseDTO;
import br.com.senai.sublime_app.patient.repository.PatientRepository;
import br.com.senai.sublime_app.provider.domain.ProviderEntity;
import br.com.senai.sublime_app.provider.repository.ProviderRepository;
import br.com.senai.sublime_app.shared.exception.ConflictException;
import br.com.senai.sublime_app.shared.exception.ResourceNotFoundException;
import br.com.senai.sublime_app.user.enums.Role;
import br.com.senai.sublime_app.user.service.UserService;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final ProviderRepository providerRepository;
    private final UserService userService;

    public PatientService(PatientRepository patientRepository, ProviderRepository providerRepository,
            UserService userService) {
        this.patientRepository = patientRepository;
        this.providerRepository = providerRepository;
        this.userService = userService;
    }

    /**
     * Cadastra um novo paciente:
     * 1. Garante que o CPF ainda não está cadastrado.
     * 2. Cria a entidade pelo construtor de negócio (nasce ativa).
     * 3. Persiste e retorna o DTO de resposta.
     */
    @Transactional
    public PatientResponseDTO create(PatientRequestDTO dto) {
        if (patientRepository.existsByCpf(dto.cpf())) {
            throw new ConflictException("Já existe um paciente cadastrado com o CPF: " + dto.cpf());
        }

        PatientEntity patient = new PatientEntity(
                dto.name(),
                dto.cpf(),
                dto.birthDate(),
                dto.phone(),
                dto.email(),
                toAddress(dto.address()),
                findReferringProvider(dto.referringProviderId()));

        patientRepository.save(patient);
        return PatientResponseDTO.fromEntity(patient);
    }

    /**
     * Lista todos os pacientes, ativos e inativos.
     */
    @Transactional(readOnly = true)
    public List<PatientResponseDTO> findAll() {
        return patientRepository.findAll().stream()
                .map(PatientResponseDTO::fromEntity)
                .toList();
    }

    /**
     * Busca um paciente por ID, mesmo que esteja inativo (o histórico continua consultável).
     */
    @Transactional(readOnly = true)
    public PatientResponseDTO findById(Long id) {
        return PatientResponseDTO.fromEntity(getPatientOrThrow(id));
    }

    /**
     * Atualiza os dados do paciente pelos métodos de domínio da entidade.
     * O endereço (Value Object) só é substituído quando enviado; se vier nulo,
     * o endereço atual é preservado. A mudança é gravada pelo dirty checking do
     * Hibernate, pois a entidade foi carregada nesta transação.
     */
    @Transactional
    public PatientResponseDTO update(Long id, PatientRequestDTO dto) {
        PatientEntity patient = getPatientOrThrow(id);

        if (patientRepository.existsByCpfAndIdNot(dto.cpf(), id)) {
            throw new ConflictException("Já existe um paciente cadastrado com o CPF: " + dto.cpf());
        }

        patient.updatePersonalInfo(dto.name(), dto.cpf(), dto.birthDate());
        patient.updateContactInfo(dto.phone(), dto.email());

        if (dto.address() != null) {
            patient.updateAddress(toAddress(dto.address()));
        }

        // Origem segue a regra geral do PUT: vazio = paciente da clínica
        patient.updateReferringProvider(findReferringProvider(dto.referringProviderId()));

        return PatientResponseDTO.fromEntity(patient);
    }

    /**
     * Soft delete: o paciente é desativado, não removido do banco, para preservar
     * o histórico de contratos e atendimentos que o referenciam. Gravado pelo
     * dirty checking do Hibernate.
     */
    @Transactional
    public void deactivate(Long id) {
        PatientEntity patient = getPatientOrThrow(id);
        patient.deactivate();
    }

    // Reativação (ex: paciente que volta à clínica). Gravado pelo dirty checking.
    @Transactional
    public void activate(Long id) {
        PatientEntity patient = getPatientOrThrow(id);
        patient.activate();
    }

    // O acesso do paciente ao app: a entidade confere as regras e só então o usuário PATIENT é
    // criado, com o e-mail do cadastro e a senha provisória, na mesma transação (se o e-mail já
    // é de outro usuário, o 409 desfaz tudo). Ver "Acesso ao app" em Patient, no domain-model
    @Transactional
    public PatientResponseDTO grantAppAccess(Long id, AppAccessRequestDTO dto) {
        PatientEntity patient = getPatientOrThrow(id);
        patient.grantAppAccess(email -> userService.createWithProvisionalPassword(email, dto.password(), Role.PATIENT));
        return PatientResponseDTO.fromEntity(patient);
    }

    // Centraliza a busca + erro de "não encontrado", usada por findById, update e deactivate
    private PatientEntity getPatientOrThrow(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Paciente não encontrado com id: " + id));
    }

    // Monta o Value Object a partir do DTO (o DTO de request não cria objeto de
    // domínio, como no pricing com Money.of). Endereço é opcional no cadastro.
    private Address toAddress(AddressDTO dto) {
        if (dto == null) {
            return null;
        }
        return new Address(dto.street(), dto.numberHouse(), dto.city(), dto.complement(), dto.cep());
    }

    // Origem do paciente: null = paciente da clínica; id informado precisa existir (404).
    // Se o prestador está ativo é regra da PatientEntity (que sabe se é o mesmo de antes).
    private ProviderEntity findReferringProvider(Long providerId) {
        if (providerId == null) {
            return null;
        }
        return providerRepository.findById(providerId)
                .orElseThrow(() -> new ResourceNotFoundException("Prestador não encontrado com id: " + providerId));
    }
}
