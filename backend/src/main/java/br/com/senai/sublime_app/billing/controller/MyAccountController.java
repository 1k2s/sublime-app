package br.com.senai.sublime_app.billing.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.senai.sublime_app.billing.dto.me.MyAccountResponseDTO;
import br.com.senai.sublime_app.billing.dto.me.MyPaymentResponseDTO;
import br.com.senai.sublime_app.billing.dto.me.MySessionResponseDTO;
import br.com.senai.sublime_app.billing.service.MyAccountService;
import br.com.senai.sublime_app.user.domain.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/me")
@Tag(name = "App do paciente", description = """
        As leituras do próprio paciente, logado no app (perfil PATIENT): o paciente vem do token.
        Regras: "As leituras do app" em Payment, no `docs/domain-model.md`.
        """)
public class MyAccountController {

    private final MyAccountService myAccountService;

    public MyAccountController(MyAccountService myAccountService) {
        this.myAccountService = myAccountService;
    }

    @Operation(summary = "Minha conta", description = """
            Retorna a conta de cada contrato do paciente logado e a do avulso (nula, se ele não tiver).
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Conta retornada com sucesso", content = @Content(schema = @Schema(implementation = MyAccountResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "Nenhum paciente ligado ao usuário logado", content = @Content)
    })
    @GetMapping("/account")
    public ResponseEntity<MyAccountResponseDTO> findAccount(CurrentUser currentUser) {
        return ResponseEntity.ok(myAccountService.findAccount(currentUser));
    }

    @Operation(summary = "Minhas sessões", description = """
            Retorna as sessões dos contratos do paciente logado (incluindo as do beneficiário) e os
            avulsos dele, da mais recente para a mais antiga.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso", content = @Content(array = @ArraySchema(schema = @Schema(implementation = MySessionResponseDTO.class)))),
            @ApiResponse(responseCode = "404", description = "Nenhum paciente ligado ao usuário logado", content = @Content)
    })
    @GetMapping("/sessions")
    public ResponseEntity<List<MySessionResponseDTO>> findSessions(CurrentUser currentUser) {
        return ResponseEntity.ok(myAccountService.findSessions(currentUser));
    }

    @Operation(summary = "Meus pagamentos", description = """
            Retorna os pagamentos ativos do paciente logado, do mais recente para o mais antigo.
            """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso", content = @Content(array = @ArraySchema(schema = @Schema(implementation = MyPaymentResponseDTO.class)))),
            @ApiResponse(responseCode = "404", description = "Nenhum paciente ligado ao usuário logado", content = @Content)
    })
    @GetMapping("/payments")
    public ResponseEntity<List<MyPaymentResponseDTO>> findPayments(CurrentUser currentUser) {
        return ResponseEntity.ok(myAccountService.findPayments(currentUser));
    }
}
