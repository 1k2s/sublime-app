# 0055 — O acesso do paciente ao app: o titular, pelo e-mail do cadastro, criado pelo admin

- **Status:** aceito
- **Data:** 2026-12-05

## Contexto

O paciente é um cadastro da clínica (`Patient`), sem login. Para usar o app, ele precisa de um
usuário. O login do sistema já existe para a equipe (o `User`, com o e-mail, a senha provisória e o
primeiro acesso, [ADR 0025](0025-primeiro-acesso-com-senha-provisoria.md)); a conta é do titular,
que paga ([ADR 0044](0044-conta-do-paciente-pelo-consumo.md)), e o beneficiário (ex: um filho)
aparece nas sessões do titular.

## Decisão

- **Um perfil novo, `PATIENT`**, no mesmo `User` da equipe, com o mesmo login, o mesmo token e o
  mesmo primeiro acesso.
- **O vínculo é opcional, no paciente:** `patient.user_id` (único, migration V5), como o
  `provider` faz com o usuário dele. A seta desce: `patient` → `user`.
- **Só o titular recebe acesso**, e **o e-mail do cadastro é o login**: sem e-mail, sem acesso; um
  usuário por paciente.
- **O admin cria o acesso** (`POST /api/patients/{id}/app-access`) com uma senha provisória; o
  paciente a troca no primeiro acesso. **O usuário do paciente só nasce por aí:** a tela de
  Usuários não cria nem altera um `PATIENT`, para ele nunca ficar sem paciente ou com outro e-mail.
- **O web não abre para o paciente:** o login com um `PATIENT` mostra que o acesso é pelo app.

## Alternativas descartadas

- **Um login próprio do paciente** (outra tabela, outro token): duplicaria a senha, o primeiro
  acesso e a validação do token, que já existem e já foram testados.
- **O vínculo no usuário** (`user.patient_id`): o `user` passaria a conhecer o `patient`, a seta
  subiria, e o módulo de login dependeria de um cadastro de negócio.
- **Cadastro pelo próprio paciente** (criar conta no app): exigiria confirmar o e-mail e provar que
  ele é o paciente; a clínica já conhece o paciente e entrega o acesso.
- **O acesso também para o beneficiário:** abre a pergunta de quem vê o quê (um menor de idade, a
  LGPD); no MVP, ele aparece nas sessões do titular.

## Consequências

- O e-mail do paciente e o do usuário dele precisam andar juntos: trocar o e-mail de quem já tem
  acesso ainda não muda o login (pendência no roadmap). O mesmo para inativar o paciente, que ainda
  não inativa o usuário.
- No MVP, o acesso é criado pelo Swagger; a tela no web vem depois.
