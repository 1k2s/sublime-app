# Spec — App do paciente

O aplicativo móvel em que o paciente consulta a própria conta: o contrato, o saldo de sessões, a
situação, as parcelas, as sessões e os pagamentos. Só leitura.

## Índice <!-- omit from toc -->

- [1. Status](#1-status)
- [2. Objetivo e escopo](#2-objetivo-e-escopo)
- [3. Regras](#3-regras)
- [4. Desenho do backend](#4-desenho-do-backend)
- [5. Desenho do frontend](#5-desenho-do-frontend)
- [6. Tarefas](#6-tarefas)
- [7. Casos de teste](#7-casos-de-teste)
- [8. Pendências e pontos abertos](#8-pendências-e-pontos-abertos)
- [9. Documentação ao concluir](#9-documentação-ao-concluir)
- [10. ADRs a registrar](#10-adrs-a-registrar)

## 1. Status

- **Branch:** `feature/app-paciente`, a partir da `dev` (depois do PR #69); PR para a `dev`.
- **Decidido em 2026-11-27** (roadmap, "Não modelado ainda"): mobile, em React Native com Expo, só
  de consulta, sem entidades novas no domínio.
- **Decidido em 2026-12-04:** o acesso só para o titular da conta; o paciente vê o saldo, a
  situação, as parcelas e os pagamentos, e as sessões sem o valor de cada uma; sem e-mail no
  cadastro, sem acesso. O app segue os princípios do backend e do web: domínios (DDD) e módulos
  com a mesma estrutura.
- **Prazo:** o MVP para a apresentação do TCC (segunda, 2026-12-07), rodando no celular pelo Expo
  Go contra a homologação.
- **Já existe e é reaproveitado:** o login com JWT e o primeiro acesso com senha provisória
  (ADR 0025); a conta do paciente pelo consumo no `billing` (ADR 0044), com as sessões e os
  pagamentos; a autorização por perfil centralizada (ADR 0026).

## 2. Objetivo e escopo

O paciente acompanha a própria conta sem depender de contato com a clínica: quantas sessões usou,
se está em dia, as próximas parcelas e o que já pagou. Depende do `user` (o login), do `patient`
(o vínculo com o usuário) e do `billing` (a conta, as sessões e os pagamentos).

**Entra (MVP):**
- o perfil `PATIENT` e o vínculo do paciente com um usuário;
- a criação do acesso pelo admin (pela API; ver "Fica para depois");
- três leituras presas ao token: a conta, as sessões e os pagamentos;
- o app: login, primeiro acesso, Início (a conta), Sessões, Pagamentos e Sair.

- **a biometria com refresh token** (decidido em 2026-12-04), a última tarefa antes da
  apresentação: no login pelo app, o backend entrega também um refresh token de 30 dias,
  registrado no banco (com hash) e trocado a cada renovação; o app o guarda no cofre do celular,
  aberto pela digital ou pelo rosto, e o troca por um token novo de 8h. A biometria nunca sai do
  celular (o sistema do aparelho confere; o backend não recebe nem guarda dado biométrico). O
  backend é genérico (o registro diz de qual aparelho é o token), mas **só o app usa**. Se o tempo
  não der, fica para depois da apresentação, e o app pede a senha quando o token vence.

**Fica para depois:**
- **o refresh token no web:** a equipe usa computadores da clínica, e a sessão de um expediente
  (8h) é o comportamento certo lá. Se um dia o web quiser a sessão renovável, é uma decisão própria
  (o refresh token num cookie `httpOnly`, e não no `localStorage`, que um script injetado leria),
  substituindo em parte o ADR 0024;
- a tela web para o admin criar e remover o acesso (no MVP, pelo Swagger);
- "esqueci a senha" e a troca de senha pelo app;
- o login próprio do beneficiário (no MVP, ele aparece nas sessões do titular);
- as notificações (lembrete de parcela, de sessão);
- a publicação nas lojas (EAS Build); no MVP, o Expo Go;
- o agendamento (outro módulo, sem fase definida).

## 3. Regras

**Quem tem acesso**
- **Só o titular da conta** (quem tem o contrato ou o avulso em nome próprio e paga). *Por quê:* a
  conta é do titular (ADR 0044); o beneficiário (ex: um filho menor) aparece nas sessões dele.
- **O e-mail do cadastro do paciente é o login.** Paciente sem e-mail não recebe acesso (400 "O
  paciente precisa de um e-mail no cadastro para ter acesso ao app."). *Por quê:* o mesmo do
  prestador: o login é o e-mail, e um só por usuário (409 se já usado).
- **Um usuário por paciente, e um paciente por usuário** (a coluna única). Paciente que já tem
  acesso: 409 "O paciente já tem acesso ao app."
- **Paciente inativo não recebe acesso** (400 "O paciente está inativo.").
- **A senha provisória** é definida pelo admin, com as regras da senha forte, e o paciente a troca
  no primeiro acesso (o fluxo que já existe, ADR 0025).
- **O usuário do paciente só nasce pelo cadastro do paciente:** a tela de Usuários (`/api/users`)
  recusa criar um `PATIENT` e alterar o perfil de ou para `PATIENT` (400 "O acesso do paciente é
  criado pelo cadastro do paciente."). *Por quê:* pela tela de Usuários, ele ficaria sem paciente
  ou com outro e-mail. A entidade também confere que o usuário ligado é `PATIENT` e tem o e-mail do
  cadastro.
- **A resposta do paciente** (`PatientResponseDTO`) traz o `appAccess`: se ele já tem o acesso.
- **O usuário de um paciente nunca vira prestador** (400 "O usuário de um paciente não pode ser
  vinculado a um prestador."); a tela de Prestadores nem o oferece.
- **O web não abre para o paciente:** o login (e o primeiro acesso) com um `PATIENT` mostra "O
  acesso do paciente é pelo aplicativo da Sublime." e não abre a sessão. A tela de Usuários lista o
  perfil "Paciente", mas só cria e altera os da equipe.

**O que o paciente lê**
- **Só o que é dele:** o paciente sai do token, nunca da URL. *Alternativa descartada:*
  `/api/patients/{id}/...` com a checagem do dono no service: bastaria trocar o número para
  tentar outro paciente, e cada endpoint novo teria que lembrar da checagem.
- **A conta:** cada contrato (vigente e encerrado) com o plano, o fim, o status, o total, o pago, o
  saldo e a situação (em dia, atrasado, devendo, com crédito), as sessões usadas e contratadas de
  cada item, e as parcelas (pagas, total, atrasadas e a próxima); e o avulso (devido, pago e saldo).
- **As sessões:** a data, a técnica, a duração, quem foi atendido (o titular ou o beneficiário), o
  fisioterapeuta, o status (realizada, faltou, desmarcou fora do prazo), o número ("3ª de 12") e a
  etiqueta (além do contratado, fora do contrato). **Sem o valor da sessão.**
- **Os pagamentos ativos:** a data, o valor pago, a forma, as parcelas do cartão e o contrato.
  **Sem o líquido e a taxa do cartão** (são da clínica).
- **Nunca:** o repasse, o percentual do prestador, a comissão, o líquido, a taxa, as sugestões de
  pagamento e os avisos internos do Financeiro.

**O acesso do perfil `PATIENT`**
- Só às três leituras do app e ao login. Todo o resto continua negado (o `anyRequest` do admin).
- O app web não abre para o `PATIENT` (o login no web com um paciente mostra que o acesso é pelo
  app; *em aberto*, ver a seção 8).

## 4. Desenho do backend

**`user`**

| Arquivo | Mudança |
|---|---|
| `enums/Role.java` | `PATIENT` |
| `service/UserService.java` | `createWithProvisionalPassword(email, rawPassword, role)`, devolvendo a entidade para o vínculo (o mesmo do `create`, sem o DTO) |

**`patient`** (a seta desce: `patient` → `user`, como o `provider`)

| Arquivo | Mudança |
|---|---|
| `domain/PatientEntity.java` | `@OneToOne UserEntity user` (opcional, único); `grantAppAccess(UserEntity)` com `requireActive`, `requireEmail` e `requireNoAppAccess`; `hasAppAccess()` |
| `controller/PatientController.java` | `POST /api/patients/{id}/app-access` (só admin): recebe a senha provisória, devolve 201 com o paciente |
| `dto/AppAccessRequestDTO.java` | `password` (`@StrongPassword`) |
| `service/PatientService.java` | `grantAppAccess(id, dto)`: cria o usuário `PATIENT` com o e-mail do paciente e liga ao paciente, na mesma transação |
| `repository/PatientRepository.java` | `findByUserId(Long)` |
| `db/migration/V5__patient_app_access.sql` | `ALTER TABLE patient ADD user_id BIGINT NULL UNIQUE` + a FK para `` `user` `` |

**`billing`** (a leitura do app fica no módulo dono da conta; sem módulo novo)

| Arquivo | Mudança |
|---|---|
| `controller/MyAccountController.java` | `GET /api/me/account`, `GET /api/me/sessions`, `GET /api/me/payments`; recebe o `CurrentUser` |
| `service/MyAccountService.java` | resolve o paciente pelo `CurrentUser` (`findByUserId`; sem vínculo, 404) e reaproveita o cálculo da conta, das sessões e dos pagamentos que o Financeiro já usa |
| `dto/me/MyAccountResponseDTO.java` | o subconjunto da conta para o paciente (seção 3), sem sugestões e avisos |
| `dto/me/MySessionResponseDTO.java` | a sessão sem o `baseValue` |
| `dto/me/MyPaymentResponseDTO.java` | o pagamento sem o líquido e a taxa |

**`auth`**

| Arquivo | Mudança |
|---|---|
| `config/SecurityConfig.java` | `GET /api/me/account`, `/api/me/sessions` e `/api/me/payments` com `hasRole(PATIENT)`, rota a rota, sem curinga |
| `security/CurrentUserArgumentResolver.java` | conferir: o perfil `PATIENT` montado como os outros |

**Desempenho:** as leituras do paciente são de uma conta só, mas seguem a regra das listagens: o
teste do número de consultas para as sessões e os pagamentos. As sessões de todos os contratos do
titular vêm numa consulta só; a cadeia de versões de cada contrato é lida pela anterior (uma por
aditivo), como na conta do Financeiro: cresce com os aditivos, não com as sessões.

**A conta do app é um recorte da do Financeiro:** o `MyAccountResponseDTO` é montado a partir do
`PatientAccountResponseDTO`, para os números serem sempre os mesmos (um cálculo só). As sessões
reaproveitam o `ContractSessions` (a numeração) e, para o avulso, um `findBy...ContractIsNull` novo no
`ConsultationRepository`.

## 5. Desenho do frontend

**O app** (pasta `mobile/`, no monorepo): Expo, React Native e `expo-router`, em JavaScript, como o
web. A mesma organização do web e do backend: uma pasta por domínio, cada uma com a sua camada
`api/`; telas e componentes nunca chamam o `apiClient` direto; o backend é a fonte da verdade (o
app não calcula saldo, situação nem número de sessão).

| Arquivo | O que é |
|---|---|
| `app/_layout.jsx` | os provedores (TanStack Query, sessão) e o redirecionamento: sem sessão, o login |
| `app/(auth)/login.jsx` · `first-access.jsx` | o login e a definição da senha no primeiro acesso |
| `app/(app)/_layout.jsx` | as abas: Início, Sessões, Pagamentos |
| `app/(app)/index.jsx` · `sessions.jsx` · `payments.jsx` | as três telas |
| `src/domain/auth/` | `api/authApi.js` (login, primeiro acesso), `context/` (a sessão), `storage/tokenStorage.js` (o token no `expo-secure-store`) |
| `src/domain/account/` | `api/accountApi.js` + `useMyAccount`; os componentes da conta (o cartão do contrato, a barra de sessões, a situação, as parcelas) |
| `src/domain/sessions/` · `src/domain/payments/` | `api/` + hooks e os itens das listas |
| `src/shared/http/apiClient.js` | o axios com a URL do `EXPO_PUBLIC_API_URL`, o token no cabeçalho e o 401 que encerra a sessão |
| `src/shared/` | `theme/` (as cores e os tamanhos do sistema), `components/` e `utils/` (data e dinheiro) |

**Os rótulos** dos status (da conta, do contrato e da sessão) seguem os do web ("Em dia",
"Atrasado", "Desmarcou fora do prazo").

**O web:** sem mudança no MVP (a tela de acesso fica para depois). A tela de Usuários não oferece o
perfil `PATIENT` (o acesso nasce pelo paciente).

## 6. Tarefas

**Backend**
- [x] `PATIENT` no `Role` (o `SecurityConfig` entra com as leituras)
- [x] V5, o vínculo no `PatientEntity` e o `grantAppAccess`, com os testes de unidade
  (`PatientEntityAppAccessTest`)
- [x] `POST /api/patients/{id}/app-access`, com o teste pela API (`PatientAppAccessApiIntegrationTest`);
  a tela de Usuários recusando o `PATIENT`; o prestador recusando o usuário de um paciente
- [x] Web: o perfil "Paciente" nos rótulos, o formulário de Usuários só com os da equipe e o login
  recusando o paciente
- [x] `MyAccountService` e as três leituras (`/api/me/account`, `/sessions`, `/payments`), o
  `SecurityConfig` e o avulso no `ConsultationRepository`, com os testes pela API
  (`MyAccountApiIntegrationTest`) e o de consultas (`patientAppReadsDoNotGrow`)
- [x] Swagger (só o básico, apontando a seção do `domain-model.md`)

**App**
- [ ] o projeto Expo em `mobile/` e o `apiClient`
- [ ] login e primeiro acesso, com o token no cofre
- [ ] Início, Sessões e Pagamentos
- [ ] o roteiro de teste pelo celular (Expo Go)

**Conclusão**
- [ ] publicar na homologação e criar o acesso do paciente da demo (o Rafael)
- [ ] a documentação (seção 9) e os ADRs (seção 10)

## 7. Casos de teste

**Pré-requisitos:** a massa do Financeiro (`scripts/homologacao/seed-financeiro.mjs`); o Rafael
com e-mail no cadastro.

**O acesso**

| # | Caso | Esperado |
|---|---|---|
| 1 | Admin cria o acesso do Rafael | 201; o usuário `PATIENT` com o e-mail dele e a troca de senha pendente |
| 2 | De novo, para o Rafael | 409 "O paciente já tem acesso ao app." |
| 3 | Paciente sem e-mail | 400 com a mensagem do e-mail |
| 4 | Paciente inativo | 400 "O paciente está inativo." |
| 5 | E-mail já usado por outro usuário | 409 (a regra do e-mail único) |
| 6 | Prestador chama o `app-access` | 403 |
| 7 | Login do Rafael com a provisória | 403 com `firstAccessRequired`; o primeiro acesso devolve o token |

**As leituras**

| # | Caso | Esperado |
|---|---|---|
| 8 | `GET /api/me/account` do Rafael | o contrato de RPG, 6 de 12 sessões, o saldo −R$ 334,00 e "Devendo" |
| 9 | O JSON da conta | sem `paymentSuggestions`, `warnings`, repasse ou comissão |
| 10 | `GET /api/me/sessions` | as 6 sessões, com o número e sem o valor |
| 11 | `GET /api/me/payments` | o pagamento de R$ 668,00, sem o líquido e a taxa; os inativados não aparecem |
| 12 | Paulo (titular) | as sessões da Sofia (beneficiária) na lista dele |
| 13 | `PATIENT` em `/api/billing/accounts`, `/api/patients`, `/api/consultations` | 403 |
| 14 | Admin ou prestador em `/api/me/account` | 403 |
| 15 | Usuário `PATIENT` sem paciente ligado | 404 |
| 16 | Número de consultas de sessões e pagamentos | constante com mais lançamentos |

**O app (pelo celular)**

| # | Caso | Esperado |
|---|---|---|
| 17 | Primeiro acesso pelo app | a tela de nova senha e, depois, o Início |
| 18 | Fechar e abrir o app | continua logado (o token no cofre); com o token vencido, volta ao login |
| 19 | Lançar uma sessão do Rafael no web | aparece nas Sessões do app ao atualizar |
| 20 | Registrar um pagamento no web | aparece nos Pagamentos, e a situação muda no Início |

## 8. Pendências e pontos abertos

- *Em aberto:* ao inativar o paciente, inativar o usuário dele também (hoje, nada liga os dois).
- *Em aberto:* trocar o e-mail do paciente que já tem acesso: o login (o e-mail do usuário) não muda
  junto. Opções: trocar os dois juntos, ou recusar a troca enquanto houver acesso.
- **Já existia, notado aqui:** o `ListingQueryCountIntegrationTest.contractListDoesNotGrow` depende da
  ordem dos testes: sozinho, ele falha (4 consultas antes, 5 depois), porque o "antes" não tem
  contrato com aditivo e o "depois" tem (a consulta das versões só entra com aditivo). Confirmado na
  `dev`, sem as mudanças desta feature; na suíte inteira passa. Correção proposta: criar um contrato
  com aditivo também antes da primeira contagem. Vai para o roadmap.
- O beneficiário com login próprio e as regras de quem vê o quê (LGPD, menor de idade).
- A LGPD: o app mostra dados de saúde (as técnicas e as datas). O MVP limita ao próprio paciente,
  com HTTPS e o token no cofre do celular; o termo de uso e o consentimento ficam para antes das lojas.

## 9. Documentação ao concluir

- `domain-model.md`: o perfil `PATIENT`; o vínculo do paciente com o usuário e as regras do acesso;
  as leituras do app e o que elas não mostram.
- `architecture.md`: o `mobile/` no mapa do monorepo, a estrutura do app e as rotas `/api/me`; o
  `PATIENT` na tabela de acesso por perfil.
- `development.md`: como rodar o app (Expo Go, a URL da API) e como criar o acesso de um paciente.
- `roadmap.md`: a Fase 3 com o MVP; o que ficou para depois (seção 2).

## 10. ADRs a registrar

- **O app do paciente em React Native com Expo**, no monorepo: as alternativas (nativo, Flutter,
  PWA) e o motivo (uma base para iOS e Android, o mesmo React do time).
- **O acesso do paciente:** o vínculo opcional com um usuário, só o titular, o e-mail do cadastro
  como login e a criação pelo admin.
- **As leituras presas ao token (`/api/me`)** no módulo dono da conta, com respostas próprias, sem
  os dados internos da clínica.
