package br.com.senai.sublime_app.user.enums;

public enum Role {
    ADMIN,
    PROVIDER,
    // O paciente no app (só leitura da própria conta). O acesso nasce pelo cadastro do paciente,
    // nunca pela tela de Usuários. Ver "Acesso ao app" em Patient, no domain-model
    PATIENT
}
