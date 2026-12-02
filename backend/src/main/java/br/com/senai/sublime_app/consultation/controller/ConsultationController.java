package br.com.senai.sublime_app.consultation.controller;

import br.com.senai.sublime_app.consultation.domain.ConsultationStatus;
import br.com.senai.sublime_app.consultation.dto.ConsultationPatientResponseDTO;
import br.com.senai.sublime_app.consultation.dto.ConsultationRequestDTO;
import br.com.senai.sublime_app.consultation.dto.ConsultationResponseDTO;
import br.com.senai.sublime_app.consultation.dto.ContractSessionBalanceResponseDTO;
import br.com.senai.sublime_app.consultation.dto.DaySummaryResponseDTO;
import br.com.senai.sublime_app.consultation.dto.EarningsResponseDTO;
import br.com.senai.sublime_app.consultation.dto.EarningsSummaryResponseDTO;
import br.com.senai.sublime_app.consultation.dto.LaunchOptionResponseDTO;
import br.com.senai.sublime_app.consultation.dto.RecentPatientResponseDTO;
import br.com.senai.sublime_app.consultation.service.ConsultationService;
import br.com.senai.sublime_app.user.domain.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/consultations")
@Tag(name = "Atendimentos", description = """
        Lançamento dos atendimentos cobrados (preço, débito de sessão e repasse resolvidos
        pelo sistema). Regras: "Consultation" no `docs/domain-model.md`.
        """)
public class ConsultationController {

    private final ConsultationService consultationService;

    public ConsultationController(ConsultationService consultationService) {
        this.consultationService = consultationService;
    }

    @Operation(summary = "Lançar atendimento", description = """
            Lança um atendimento (`ATTENDED`, `NO_SHOW` ou `CANCELED_LATE`) e responde com ele. O
            `contractId` vem do `GET /api/consultations/launch-options` (nulo = Avulso).

            **Perfis:** ADMIN (informa o `providerId`) e PROVIDER (em nome próprio). Regras:
            "Consultation" no `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Atendimento lançado", content = @Content(schema = @Schema(implementation = ConsultationResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "Dados inválidos ou regra do lançamento violada (o `detail` diz qual)", content = @Content),
            @ApiResponse(responseCode = "403", description = "PROVIDER lançando para outro prestador, ou usuário sem prestador vinculado", content = @Content),
            @ApiResponse(responseCode = "404", description = "Paciente, prestador ou técnica não encontrado", content = @Content)
    })
    @PostMapping
    public ResponseEntity<ConsultationResponseDTO> create(@RequestBody @Valid ConsultationRequestDTO requestDTO,
            CurrentUser currentUser) {
        ConsultationResponseDTO response = consultationService.create(requestDTO, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @Operation(summary = "Listar atendimentos", description = """
            Retorna os atendimentos, ativos e inativos, do mais recente para o mais antigo; os
            filtros são opcionais. O período vai pela data do atendimento (`from`/`to`) ou pela
            do lançamento (`launchedFrom`/`launchedTo`).

            **Perfis:** ADMIN e PROVIDER (só os dele). Regras: "Leituras" em Consultation, no
            `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso", content = @Content(schema = @Schema(implementation = ConsultationResponseDTO.class))),
            @ApiResponse(responseCode = "403", description = "Usuário PROVIDER sem prestador vinculado", content = @Content)
    })
    @GetMapping
    public ResponseEntity<List<ConsultationResponseDTO>> search(
            @Parameter(description = "Prestador que atendeu", example = "1") @RequestParam(required = false) Long providerId,
            @Parameter(description = "Paciente atendido", example = "1") @RequestParam(required = false) Long patientId,
            @Parameter(description = "Data inicial do atendimento, inclusiva (AAAA-MM-DD)", example = "2026-10-01")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @Parameter(description = "Data final do atendimento, inclusiva (AAAA-MM-DD)", example = "2026-10-31")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @Parameter(description = "Data inicial do lançamento, inclusiva (AAAA-MM-DD)", example = "2026-10-01")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate launchedFrom,
            @Parameter(description = "Data final do lançamento, inclusiva (AAAA-MM-DD)", example = "2026-10-31")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate launchedTo,
            @Parameter(description = "Status do atendimento", example = "ATTENDED")
            @RequestParam(required = false) ConsultationStatus status,
            CurrentUser currentUser) {
        return ResponseEntity.ok(consultationService.search(providerId, patientId, from, to, launchedFrom, launchedTo,
                status, currentUser));
    }

    @Operation(summary = "Resumo do rendimento", description = """
            Retorna o rendimento de hoje, da semana, do mês e do mês passado, cada um com o início
            e o fim do período, e as faltas cobradas à parte.

            **Perfis:** ADMIN (com o `providerId`, só aquele; sem, todos) e PROVIDER (sempre o
            dele). Regras: "Rendimento" em Consultation, no `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Resumo do rendimento", content = @Content(schema = @Schema(implementation = EarningsSummaryResponseDTO.class))),
            @ApiResponse(responseCode = "403", description = "Usuário PROVIDER sem prestador vinculado", content = @Content),
            @ApiResponse(responseCode = "404", description = "Prestador não encontrado", content = @Content)
    })
    @GetMapping("/earnings-summary")
    public ResponseEntity<EarningsSummaryResponseDTO> findEarningsSummary(
            @Parameter(description = "Prestador (só o ADMIN informa; vazio = todos)", example = "1") @RequestParam(required = false) Long providerId,
            CurrentUser currentUser) {
        return ResponseEntity.ok(consultationService.findEarningsSummary(providerId, currentUser));
    }

    @Operation(summary = "Rendimento do período", description = """
            Retorna o rendimento do período, as faltas cobradas à parte e o repasse total; para o
            ADMIN sem `providerId`, também o de cada prestador (`byProvider`).

            **Perfis:** ADMIN (com o `providerId`, só aquele; sem, todos) e PROVIDER (sempre o
            dele). Regras: "Rendimento" em Consultation, no `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Rendimento do período", content = @Content(schema = @Schema(implementation = EarningsResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "Data inicial depois da final", content = @Content),
            @ApiResponse(responseCode = "403", description = "Usuário PROVIDER sem prestador vinculado", content = @Content),
            @ApiResponse(responseCode = "404", description = "Prestador não encontrado", content = @Content)
    })
    @GetMapping("/earnings")
    public ResponseEntity<EarningsResponseDTO> findEarnings(
            @Parameter(description = "Prestador (só o ADMIN informa; vazio = todos)", example = "1") @RequestParam(required = false) Long providerId,
            @Parameter(description = "Data inicial do lançamento, inclusiva (AAAA-MM-DD)", required = true, example = "2026-11-01")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @Parameter(description = "Data final do lançamento, inclusiva (AAAA-MM-DD)", required = true, example = "2026-11-30")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            CurrentUser currentUser) {
        return ResponseEntity.ok(consultationService.findEarnings(providerId, from, to, currentUser));
    }

    @Operation(summary = "Pacientes do lançamento", description = """
            Retorna os pacientes ativos, por nome, só com `id`, `name` e `birthDate`.

            **Perfis:** ADMIN e PROVIDER.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso", content = @Content(schema = @Schema(implementation = ConsultationPatientResponseDTO.class)))
    })
    @GetMapping("/patients")
    public ResponseEntity<List<ConsultationPatientResponseDTO>> findPatients() {
        return ResponseEntity.ok(consultationService.findPatients());
    }

    @Operation(summary = "Opções do lançamento", description = """
            Retorna, sem gravar, as opções de lançamento do paciente para a técnica e a data:
            cada contrato vinculado ou, sem nenhum, o Avulso (`contractId` nulo), com as durações
            com preço e a sugerida. O `contractId` da opção escolhida vai no lançamento.

            **Perfis:** ADMIN e PROVIDER. Regras: "Contrato do atendimento" em Consultation, no
            `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Opções do lançamento", content = @Content(schema = @Schema(implementation = LaunchOptionResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "Paciente ou técnica não encontrado", content = @Content)
    })
    @GetMapping("/launch-options")
    public ResponseEntity<List<LaunchOptionResponseDTO>> findLaunchOptions(
            @Parameter(description = "Paciente que compareceu", required = true, example = "1") @RequestParam Long patientId,
            @Parameter(description = "Técnica atendida", required = true, example = "1") @RequestParam Long techniqueId,
            @Parameter(description = "Data do atendimento (AAAA-MM-DD)", required = true, example = "2026-10-21")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate occurredAt) {
        return ResponseEntity.ok(consultationService.findLaunchOptions(patientId, techniqueId, occurredAt));
    }

    @Operation(summary = "Pacientes recentes do prestador", description = """
            Retorna os pacientes atendidos mais recentemente pelo prestador, com a técnica e a
            duração do último atendimento (sugestão da tela de lançamento).

            **Perfis:** ADMIN (informa o `providerId`) e PROVIDER (sempre os dele). Regras:
            "Leituras" em Consultation, no `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Pacientes recentes", content = @Content(schema = @Schema(implementation = RecentPatientResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "ADMIN sem o `providerId`", content = @Content),
            @ApiResponse(responseCode = "403", description = "Usuário PROVIDER sem prestador vinculado", content = @Content),
            @ApiResponse(responseCode = "404", description = "Prestador não encontrado", content = @Content)
    })
    @GetMapping("/recent-patients")
    public ResponseEntity<List<RecentPatientResponseDTO>> findRecentPatients(
            @Parameter(description = "Prestador (só o ADMIN informa)", example = "1") @RequestParam(required = false) Long providerId,
            CurrentUser currentUser) {
        return ResponseEntity.ok(consultationService.findRecentPatients(providerId, currentUser));
    }

    @Operation(summary = "Resumo do dia do prestador", description = """
            Retorna o resumo de hoje do prestador: o rendimento (atendimentos realizados e o
            repasse somado), as faltas cobradas à parte e quantos lançamentos retroativos a
            liberação ainda permite.

            **Perfis:** ADMIN (informa o `providerId`) e PROVIDER (sempre o dele). Regras:
            "Leituras" em Consultation, no `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Resumo do dia", content = @Content(schema = @Schema(implementation = DaySummaryResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "ADMIN sem o `providerId`", content = @Content),
            @ApiResponse(responseCode = "403", description = "Usuário PROVIDER sem prestador vinculado", content = @Content),
            @ApiResponse(responseCode = "404", description = "Prestador não encontrado", content = @Content)
    })
    @GetMapping("/day-summary")
    public ResponseEntity<DaySummaryResponseDTO> findDaySummary(
            @Parameter(description = "Prestador (só o ADMIN informa)", example = "1") @RequestParam(required = false) Long providerId,
            CurrentUser currentUser) {
        return ResponseEntity.ok(consultationService.findDaySummary(providerId, currentUser));
    }

    @Operation(summary = "Saldo de sessões do contrato", description = """
            Retorna o saldo de sessões de cada item por duração do contrato. Informe a versão
            ativa.

            **Perfis:** ADMIN e PROVIDER. Regras: "Saldo de sessões" em Consultation, no
            `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Saldo calculado", content = @Content(schema = @Schema(implementation = ContractSessionBalanceResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "Contrato não encontrado", content = @Content)
    })
    @GetMapping("/session-balance")
    public ResponseEntity<List<ContractSessionBalanceResponseDTO>> findSessionBalance(
            @Parameter(description = "Identificador do contrato (versão ativa)", required = true, example = "1") @RequestParam Long contractId) {
        return ResponseEntity.ok(consultationService.findSessionBalance(contractId));
    }

    @Operation(summary = "Buscar atendimento por ID", description = """
            Retorna um atendimento, ativo ou inativo.

            **Perfis:** ADMIN e PROVIDER (só os dele). Regras: "Leituras" em Consultation, no
            `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Atendimento encontrado", content = @Content(schema = @Schema(implementation = ConsultationResponseDTO.class))),
            @ApiResponse(responseCode = "403", description = "Usuário PROVIDER sem prestador vinculado", content = @Content),
            @ApiResponse(responseCode = "404", description = "Atendimento não encontrado", content = @Content)
    })
    @GetMapping("/{id}")
    public ResponseEntity<ConsultationResponseDTO> findById(
            @Parameter(description = "Identificador do atendimento", required = true, example = "1") @PathVariable Long id,
            CurrentUser currentUser) {
        return ResponseEntity.ok(consultationService.findById(id, currentUser));
    }

    @Operation(summary = "Inativar atendimento", description = """
            Inativa o atendimento (soft delete).

            **Perfis:** ADMIN e PROVIDER (só os dele). Regras: "Ciclo de vida" em Consultation,
            no `docs/domain-model.md`.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Atendimento inativado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Regra da inativação violada (o `detail` diz qual)", content = @Content),
            @ApiResponse(responseCode = "403", description = "Usuário PROVIDER sem prestador vinculado", content = @Content),
            @ApiResponse(responseCode = "404", description = "Atendimento não encontrado", content = @Content),
            @ApiResponse(responseCode = "409", description = "O atendimento já está inativo", content = @Content)
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivate(
            @Parameter(description = "Identificador do atendimento", required = true, example = "1") @PathVariable Long id,
            CurrentUser currentUser) {
        consultationService.deactivate(id, currentUser);
        return ResponseEntity.noContent().build();
    }
}
