package br.com.senai.sublime_app.billing.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.senai.sublime_app.billing.domain.ContractSessions;
import br.com.senai.sublime_app.billing.domain.PaymentEntity;
import br.com.senai.sublime_app.billing.dto.me.MyAccountResponseDTO;
import br.com.senai.sublime_app.billing.dto.me.MyPaymentResponseDTO;
import br.com.senai.sublime_app.billing.dto.me.MySessionResponseDTO;
import br.com.senai.sublime_app.billing.repository.PaymentRepository;
import br.com.senai.sublime_app.consultation.domain.ConsultationEntity;
import br.com.senai.sublime_app.consultation.repository.ConsultationRepository;
import br.com.senai.sublime_app.contract.domain.ContractEntity;
import br.com.senai.sublime_app.contract.repository.ContractRepository;
import br.com.senai.sublime_app.patient.domain.PatientEntity;
import br.com.senai.sublime_app.patient.repository.PatientRepository;
import br.com.senai.sublime_app.shared.exception.ResourceNotFoundException;
import br.com.senai.sublime_app.user.domain.CurrentUser;

// As leituras do próprio paciente no app: o paciente sai do token (o usuário logado), nunca da URL,
// e as contas são as mesmas do Financeiro, do mesmo cálculo. Ver "As leituras do app" em Payment,
// no domain-model
@Service
public class MyAccountService {

    // A lista do app: da sessão mais recente para a mais antiga
    private static final Comparator<MySessionResponseDTO> MOST_RECENT_FIRST = Comparator
            .comparing(MySessionResponseDTO::occurredAt)
            .thenComparing(MySessionResponseDTO::consultationId)
            .reversed();

    private final PatientRepository patientRepository;
    private final ContractRepository contractRepository;
    private final ConsultationRepository consultationRepository;
    private final PaymentRepository paymentRepository;
    private final BillingAccountService billingAccountService;

    public MyAccountService(PatientRepository patientRepository, ContractRepository contractRepository,
            ConsultationRepository consultationRepository, PaymentRepository paymentRepository,
            BillingAccountService billingAccountService) {
        this.patientRepository = patientRepository;
        this.contractRepository = contractRepository;
        this.consultationRepository = consultationRepository;
        this.paymentRepository = paymentRepository;
        this.billingAccountService = billingAccountService;
    }

    // A conta: o recorte da conta do Financeiro para o paciente
    @Transactional(readOnly = true)
    public MyAccountResponseDTO findAccount(CurrentUser currentUser) {
        PatientEntity patient = patientOf(currentUser);
        return MyAccountResponseDTO.fromAccount(billingAccountService.findPatientAccount(patient.getId()));
    }

    // As sessões dos contratos em que ele é titular (as do beneficiário também), numeradas como no
    // Financeiro, mais os avulsos dele. Os atendimentos de todos os contratos numa consulta só
    @Transactional(readOnly = true)
    public List<MySessionResponseDTO> findSessions(CurrentUser currentUser) {
        PatientEntity patient = patientOf(currentUser);
        List<ContractEntity> currents = contractRepository.findCurrentVersionsByPatientId(patient.getId());
        // Cada versão (as anteriores do aditivo também) aponta para o id da versão atual da cadeia
        Map<Long, Long> currentIdByVersionId = new HashMap<>();
        currents.forEach(current -> current.getVersionChainIds()
                .forEach(versionId -> currentIdByVersionId.put(versionId, current.getId())));

        Map<Long, List<ConsultationEntity>> consultationsByCurrentId = new HashMap<>();
        if (!currentIdByVersionId.isEmpty()) {
            consultationRepository
                    .findByContractIdInAndActiveTrueOrderByOccurredAtAscIdAsc(List.copyOf(currentIdByVersionId.keySet()))
                    .forEach(consultation -> consultationsByCurrentId
                            .computeIfAbsent(currentIdByVersionId.get(consultation.getContract().getId()),
                                    currentId -> new ArrayList<>())
                            .add(consultation));
        }

        Stream<MySessionResponseDTO> contractSessions = currents.stream()
                .flatMap(current -> ContractSessions
                        .of(current, consultationsByCurrentId.getOrDefault(current.getId(), List.of()))
                        .sessions().stream()
                        .map(session -> MySessionResponseDTO.fromSession(current, session)));
        Stream<MySessionResponseDTO> singleSessions = consultationRepository
                .findByPatientIdAndContractIsNullAndActiveTrueOrderByOccurredAtAscIdAsc(patient.getId()).stream()
                .map(MySessionResponseDTO::fromSingleSession);
        return Stream.concat(contractSessions, singleSessions).sorted(MOST_RECENT_FIRST).toList();
    }

    // Os pagamentos ativos (os inativados foram correções de registro, não pagamentos)
    @Transactional(readOnly = true)
    public List<MyPaymentResponseDTO> findPayments(CurrentUser currentUser) {
        PatientEntity patient = patientOf(currentUser);
        return paymentRepository.search(patient.getId(), null).stream()
                .filter(PaymentEntity::isActive)
                .map(MyPaymentResponseDTO::fromEntity)
                .toList();
    }

    // O paciente do usuário logado. Sem vínculo (um PATIENT solto não nasce pela API, mas o banco
    // permitiria): 404
    private PatientEntity patientOf(CurrentUser currentUser) {
        return patientRepository.findByUserId(currentUser.userId())
                .orElseThrow(() -> new ResourceNotFoundException("Nenhum paciente ligado a este acesso."));
    }
}
