package br.com.senai.sublime_app.patient.dto;

import br.com.senai.sublime_app.shared.validation.StrongPassword;
import jakarta.validation.constraints.NotBlank;

// A criação do acesso do paciente ao app: só a senha provisória (o login é o e-mail do cadastro)
public record AppAccessRequestDTO(

        // Gravada com hash, nunca devolvida; o paciente a troca no primeiro acesso
        @NotBlank(message = "A senha é obrigatória.")
        @StrongPassword
        String password

) {
}
