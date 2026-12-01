# Spec — Tour de apresentação

Um tour guiado, só no frontend, que apresenta o sistema na própria tela: um cursor fictício clica,
digita e abre modais, e quem apresenta controla o ritmo.

Iniciada em 2026-11-30.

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

- **Branch:** `feat/tour-apresentacao`, a partir da `dev`. PR para a `dev`, com merge commit.
- **Implementado:** as etapas 1 e 2 (o motor, os dados de exemplo e os capítulos Dashboard, Pacientes e
  Lançamentos, com o Continuar entre eles) e, da etapa 3, Contratos (13 passos) e Financeiro (a lista e
  os filtros). Conferidos por `npm run build`, `npm run lint` e testes no Edge em 1280, 1440 e 1920 px,
  com o **backend real e o banco vazio**: os 33 passos concluem e só saem leituras e prévias. A
  devolução do estado e a recusa dos dados reais foram conferidas com um contrato simulado no navegador.
  **Não testados** pelo time.
- **Falta:** da etapa 3, Preços, Prestadores, Usuários e o início pela URL; as etapas 4 e 5. **Pausa para
  o teste do time** em Contratos e Financeiro.

## 2. Objetivo e escopo

Apresentar o sistema ao vivo no TCC, sem vídeos e sem prints.

**Entra:** um tour por tela (capítulo), com as abas e os modais dela; o "Continuar" para a próxima
tela, na ordem do menu; a entrada pelo botão flutuante, por Alt+P e pela URL (`#apresentacao` e
`?apresentacao=inicio`); teclado, pausa, sumário, notas e avanço automático; a devolução do estado
da tela ao fechar; o aviso e o "Pular" quando um alvo não aparece; os dados de exemplo.

**Fica de fora:** roteiro separado para a banca, cronômetro, modo tutorial, progresso salvo, oferta
na primeira visita, ensaio automático, controle de velocidade.

## 3. Regras

- **O tour nunca grava.** O roteiro para antes dos botões que gravam e, com o tour aberto, uma trava
  no `apiClient` recusa toda requisição que não seja leitura ou prévia (contrato, aditivo e
  pagamento). Consequência aceita: quem apresenta também não salva até fechar o tour. A mensagem: "A
  apresentação está aberta: nada é gravado. Feche-a para salvar."
- **Dados de exemplo só na tela** (decidido em 2026-11-30): com o tour aberto, o `apiClient` responde às
  leituras das listas com exemplos do front, no formato dos DTOs; o catálogo continua vindo da API. Nada é
  criado no banco, e os dados reais dos pacientes não aparecem na apresentação. Ao abrir e ao fechar, o
  cache dessas listas é trocado. Custo aceito: os números do tour não são calculados pelo backend, e os
  exemplos precisam acompanhar a API. *Descartados:* o script de dados fictícios pela API (cria dados no
  banco) e usar só o que o banco tiver (telas vazias).
- **Exemplos com os valores do backend onde dá** (2026-12-01): as técnicas e os preços vêm do catálogo,
  procurados pelo nome, e os valores dos contratos, da prévia do cadastro (`POST /contracts/preview`). As
  contas do Financeiro saem desses contratos, somadas no exemplo. Um contrato que saiu do catálogo some
  da lista. Os ids começam em 9001, longe dos do banco.
- **Leitura de pessoa sem exemplo é recusada** (2026-12-01): pacientes, contratos, contas, pagamentos,
  atendimentos, prestadores e usuários não vão à API com o tour aberto, para os dados reais não
  aparecerem. Ex: abrir uma conta no Financeiro mostra o erro de carregamento.
- **O aditivo é demonstrado num contrato só,** recente e sem nada pago: a prévia do aditivo exige um
  contrato do banco, e quem responde é a do cadastro, que não desconta o pago. Nos outros contratos, e na
  prorrogação, o pedido é recusado com mensagem, para não mostrar um número errado. O máximo de parcelas
  pode diferir do aditivo real.
- **Motor próprio,** sem biblioteca de tour (react-joyride, driver.js, shepherd): nenhuma executa
  ações na tela.
- **O registro das telas fica em `shared/tour/`**, e o motor e o roteiro em `app/tour/`: as pages
  (`domain/`) se registram, e `domain/` não importa de `app/`.
- **Cada passo funciona sozinho** a partir da `prepare` dele: voltar, repetir e pular dependem disso.
- **Estado em duas camadas:** a page registra o estado dela, e um formulário longo registra o
  próprio (valores e etapa), com o prefixo do capítulo (ex: `patients.form`). A devolução segue a
  ordem page → formulário.
- **Fechar deixa a pessoa na tela atual,** com o estado que a tela tinha quando o tour chegou nela.
- **Os alvos usam o que a tela já tem** (o `id` do campo, o papel acessível) e, sem isso, um
  `data-tour`; nunca classes de estilo. *Descartado:* repassar `data-tour` por todos os componentes
  de `shared/` (mexia em 13 arquivos só para marcar elementos).
- **Os formulários são preenchidos por inteiro,** campo a campo, na frente de quem assiste.
- **Poucos arquivos:** o tour se junta por responsabilidade, e cada tela muda só a page e o formulário.
  Sem contexto do React: nenhuma tela consome o estado do tour.
- **Alerta do sistema (SweetAlert2) aberto:** o tour espera e a camada passa para trás dele.
- **Visual:** o do protótipo aprovado (artefato "Sublime · protótipo do tour").

## 4. Desenho do backend

Não se aplica.

## 5. Desenho do frontend

| Arquivo | Mudança |
|---|---|
| `shared/tour/useTourActions.js` | o registro das telas e o hook |
| `app/tour/Tour.jsx` | liga o motor à rota, ao papel e ao teclado; o botão flutuante |
| `app/tour/TourLayer.jsx` e `Tour.module.css` | a máscara, a caixa e o cursor |
| `app/tour/tourEngine.js` | o motor: capítulos, passos, preparação, guarda e devolução do estado, a trava de gravação |
| `app/tour/tourRun.js` | uma execução: o id, as esperas e o cancelamento imediato |
| `app/tour/tourActions.js` | encontrar e medir os elementos e as ações do cursor e do gráfico |
| `app/tour/tourData.js` | os dados de exemplo e as rotas que eles respondem |
| `app/tour/positionBox.js` | a posição da caixa (função pura) |
| `app/tour/tourScript.js` | o roteiro, só dados |
| `shared/http/apiClient.js` | `setRequestOverride`, que o motor usa para a trava e para os dados de exemplo (também assíncronos) |
| `app/layout/AppLayout.jsx` | monta o `Tour` |
| telas | o `useTourActions` na page e nos formulários longos |
| `contract/pages/ContractPage.jsx` | o detalhe remonta a cada contrato (`key`): guardava a aba aberta |
| `contract/components/ContractPlanPicker.jsx` | o modo Individual ou Familiar sai do plano escolhido, que o formulário pode trocar por fora |
| `contract/hooks/useContractDraft.js`, `components/ContractResultBar.jsx` | `isUpdating` e `aria-busy`: o cursor espera a prévia |

**Gráfico:** o `convertToPixel` do ECharts não funciona em pizza (sem sistema de
coordenadas; conferido na 6.1). O ponto da fatia sai do layout da série 1 (a 0 é o trilho), por API
interna; sem ela, o cursor vai à linha da legenda. O `echarts/core` entra por `import()`.

**Início pela URL (etapa 3):** o `HomeRedirect` e o login descartam a busca e o hash; o pedido é lido
na carga do app, no `main.jsx`.

## 6. Tarefas

- [x] Etapa 1: motor, trava de gravação e Pacientes.
- [x] Etapa 2: os dados de exemplo, Dashboard com o gráfico e Lançamentos.
- [ ] Etapa 3: as demais telas, o Continuar, o início pela URL e a restauração de estado.
  - [x] Exemplos pelo catálogo e pela prévia; Contratos e Financeiro (2026-12-01).
  - [ ] Teste do time em Contratos e Financeiro.
  - [ ] Preços, Prestadores e Usuários; o início pela URL.
- [ ] Etapa 4: controles (pausa, sumário, notas, barra de progresso, automático).
- [ ] Etapa 5: ADR, documentação, lint, build e `check-docs`.

## 7. Casos de teste

Pré-requisito: logado como `ADMIN`. O banco pode estar vazio.

| # | Caso | Esperado |
|---|---|---|
| 1 | Alt+P em Pacientes e → até o fim | os 8 passos concluem; no fim, a lista como estava |
| 2 | Busca preenchida e detalhe aberto; Alt+P; Esc no meio | o tour fecha, a busca e o detalhe continuam |
| 3 | Cadastro ou edição meio preenchidos; Alt+P; Esc no meio | os valores e a etapa voltam |
| 4 | R no meio da digitação | recomeça, sem misturar texto |
| 5 | Clicar na tela durante a demonstração | nada acontece |
| 6 | No último passo, clicar em "Salvar paciente" | a trava recusa, e nenhuma requisição sai |
| 7 | Um alvo escondido (ex: a tabela, pelo DevTools) | aviso e "Pular"; o tour segue |
| 8 | Sem internet, no passo do CEP | o endereço é digitado |
| 9 | Movimento reduzido no sistema | sem animações; o tour conclui |
| 10 | "Apresentar desde o início" e Continuar até Lançamentos | os 33 passos concluem, sem nenhuma gravação |
| 11 | Fechar o tour no Dashboard com "Esta semana" e um prestador escolhidos antes | o filtro volta, com os dados de verdade |
| 12 | F5 no meio de Lançamentos | o prestador lembrado é o de antes |
| 13 | Contrato novo meio preenchido, com plano Familiar; Alt+P; Esc no meio | os campos e o plano voltam |
| 14 | Aditivo com um item novo, e depois na revisão; Alt+P; Esc no meio | o formulário e a revisão voltam, do mesmo contrato |
| 15 | No fim dos passos do contrato e do aditivo, clicar em "Criar contrato" e "Confirmar aditivo" | a trava recusa, e nada sai |
| 16 | No Financeiro, abrir uma conta com o tour aberto | erro de carregamento, sem nenhuma requisição |
| 17 | Conta aberta e busca no Financeiro; Alt+P; Esc | a conta, a URL e a busca voltam |

## 8. Pendências e pontos abertos

- *Em aberto:* o botão flutuante aparece para todo `ADMIN`, em todos os ambientes, inclusive
  produção. Decidir se fica restrito à homologação (ex: variável do Vite).
- **Limites aceitos** (2026-12-01): ao fechar, o detalhe do contrato volta na aba Contrato; um pagamento
  meio digitado no Financeiro se perde; depois de devolvida, a revisão do aditivo mostra o erro da API só
  na mensagem, sem marcar o campo; os atendimentos de exemplo não batem um a um com as sessões usadas
  nos contratos.
- **Corrigido no app** (2026-12-01): no contrato, a duração escolhida antes da frequência mandava a prévia
  com a frequência vazia, e a API respondia 400. O item agora só entra na prévia completo.
- **Corrigido no app** (2026-12-01): com o titular e o beneficiário escolhidos, os nomes ficavam cortados na
  primeira letra. O `PatientPicker` mostra o nome e, embaixo, o CPF, com um X no lugar do "Remover" (prévia A
  de três).

## 9. Documentação ao concluir

- `architecture.md` (Frontend): a pasta `app/tour/`, o `shared/tour/`, como escolher os alvos e a trava
  de gravação.
- `roadmap.md`: o estado da feature.

## 10. ADRs a registrar

- 0054: motor próprio de tour, o registro em `shared/`, a trava de gravação, os dados de exemplo e o roteiro só com dados
  (o 0053 está na branch da homologação).
