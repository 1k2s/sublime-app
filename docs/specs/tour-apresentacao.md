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
- **Implementado:** as etapas 1 a 3: o motor, os dados de exemplo, os oito capítulos (Dashboard,
  Pacientes, Contratos, Financeiro, Preços, Lançamentos, Prestadores e Usuários, 48 passos, com o
  Continuar entre eles) e o início pela URL. Conferidos por `npm run build`, `npm run lint` e testes no
  Edge em 1280 e 1440 px, com o **backend real e o banco vazio**: os 48 passos concluem e só saem
  leituras e prévias; o início pela URL (também passando pelo login), a devolução do estado em Usuários,
  Preços, Prestadores e Lançamentos e a liberação de retroativo simulada foram conferidos no navegador.
  **Não testados** pelo time. Depois do skeleton (2026-12-06): os 48 passos concluem no Edge em 1440 px,
  com a CPU normal e 4× mais lenta, com o backend real e o catálogo da V4.
- **Falta:** o teste do time (Contratos e Financeiro primeiro); as etapas 4 e 5.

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
- **A liberação de retroativo é simulada** (decidido em 2026-12-02): é o único botão de gravar que o tour
  clica. A resposta vem dos dados de exemplo, e nada vai ao backend. O roteiro libera **1** lançamento
  para a Bruna; no Lançamento **como ela o vê** ("Retroativo · 1" ativo), preenche um atendimento de
  dois dias atrás e para com o cursor sobre "Lançar" (clicar abriria o aviso de sucesso por cima do
  tour); de volta ao detalhe dela, a liberação já está usada: "Sem liberação de retroativo hoje". O app
  não tem como desligar uma liberação: ela acaba quando a quantidade acaba (a regra do `domain-model`), e
  é isso que o tour mostra. Quem apresenta é `ADMIN`, e para ele o retroativo está sempre ativo: daí a
  visão do prestador. *Descartados:* o Lançamento do admin (o botão já estaria ativo sem a liberação),
  um botão "Encerrar liberação" no app (funcionalidade nova), liberar 5 e mostrar o saldo (não desliga) e
  simular também o lançamento (o aviso de sucesso fica por cima do tour).
- **Um passo pode mostrar o efeito em outra tela** (`screen: { id, route }` no passo): o motor vai à tela
  dele e usa as preparações dela, sem mudar de capítulo.
- **Os exemplos também têm preparações** (ex: `setRetroactiveGrant`): cada passo do retroativo define a
  liberação do momento dele (nenhuma, liberada ou usada), e funciona sozinho no Voltar e no Repetir.
  Depois delas, as telas buscam de novo sem esvaziar o que mostram.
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
- **As pessoas da demonstração ao vivo** (2026-12-02): os exemplos usam os nomes da massa de teste da
  homologação, que a demonstração do TCC usa. A prestadora é a Bruna Tavares Moreira, e os lançamentos são
  do Rafael Almeida Souza, que tem o mesmo contrato da massa: Evolução, RPG de 60 min, 3 parcelas com a 1ª
  paga, 6 sessões feitas e sem indicação (repasse de 40%). O contrato com aditivo é o do Gustavo Martins
  Teixeira. O saldo de sessões no Lançamento vem do contrato de exemplo do paciente. Os outros números
  (atendimentos do dia, rendimentos) continuam sendo do exemplo.
- **O tour espera os dados carregarem** (2026-12-06): um elemento dentro de `aria-busy="true"` (o skeleton
  das listas e dos números, a prévia que recalcula) não conta como encontrado, e o passo espera os dados em
  vez de mirar ou clicar no skeleton. O destaque continua seguindo o elemento enquanto ele carrega. Na
  abertura, os exemplos que custam buscar (o catálogo, os atendimentos e os contratos, com as prévias) são
  montados de uma vez (`preload`), e a caixa mostra "Preparando a apresentação..." até terminar: as telas
  não ficam carregando no meio da demonstração. *Descartado:* desacoplar o tour do backend, com o catálogo
  fixo e as prévias calculadas no front (repetiria no front a regra do contrato, com números que podem
  divergir do sistema).
- **O destaque cobre a lista aberta** (2026-12-06): quando o elemento destacado tem um campo com a lista
  aberta (`aria-expanded` com `aria-controls` apontando um `listbox`: o `RichSelect`, o `Combobox` e as
  buscas de paciente e de técnica), o recorte cresce até cobrir a lista e volta ao fechar. Um recorte só,
  do elemento e da lista juntos: numa barra larga (o Lançamento), aparece também o que está ao lado da
  lista. O `<select>` nativo fica de fora (a lista é do navegador), e o tour não o abre. *Descartado:* um
  recorte para o elemento e outro para a lista (o contorno do elemento cruzaria o começo da lista).
- **Leitura de pessoa sem exemplo é recusada** (2026-12-01): pacientes, contratos, contas, pagamentos,
  atendimentos, prestadores e usuários não vão à API com o tour aberto, para os dados reais não
  aparecerem. Ex: abrir uma conta no Financeiro mostra o erro de carregamento.
- **Preços com o catálogo real** (2026-12-02): preço não é dado de pessoa; a tela de Preços mostra o
  banco. Prestadores e Usuários usam exemplos (os usuários com e-mail `@exemplo.com`).
- **Início pela URL** (2026-12-02): `#apresentacao` apresenta a tela do endereço (numa tela sem capítulo,
  do início) e `?apresentacao=inicio` começa do início. O pedido é guardado até o tour montar, também
  depois do login, e sai da URL: o F5 não reabre o tour.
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
- **Fechar deixa a pessoa na tela atual,** com o estado que a tela tinha quando o tour chegou nela. Os
  dados de exemplo saem só depois que a page volta (antes, ela pediria à API o que é de um exemplo). Uma
  tela que o tour deixa no meio do caminho também volta ao estado de antes, ao sair: o que ela guarda no
  navegador (ex: o prestador lembrado do Lançamento) não fica com o valor de um exemplo.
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
| `app/tour/tourStartRequest.js` | o pedido de apresentação pela URL, guardado até o `Tour` montar |
| `main.jsx` | lê o pedido da URL na carga e o tira do endereço pelo router |
| `shared/http/apiClient.js` | `setRequestOverride`, que o motor usa para a trava e para os dados de exemplo (também assíncronos) |
| `app/layout/AppLayout.jsx` | monta o `Tour` |
| telas | o `useTourActions` na page e nos formulários longos |
| `provider/components/RetroactiveGrantSection.jsx` | `data-tour`: o bloco não tem id nem papel acessível |
| `consultation/pages/ConsultationPage.jsx` | a preparação `viewAsProvider`: a barra como um prestador de exemplo a vê (só com o tour aberto) |
| `contract/pages/ContractPage.jsx` | o detalhe remonta a cada contrato (`key`): guardava a aba aberta |
| `contract/components/ContractPlanPicker.jsx` | o modo Individual ou Familiar sai do plano escolhido, que o formulário pode trocar por fora |
| `contract/hooks/useContractDraft.js`, `components/ContractResultBar.jsx` | `isUpdating` e `aria-busy`: o cursor espera a prévia |

**Gráfico:** o `convertToPixel` do ECharts não funciona em pizza (sem sistema de
coordenadas; conferido na 6.1). O ponto da fatia sai do layout da série 1 (a 0 é o trilho), por API
interna; sem ela, o cursor vai à linha da legenda. O `echarts/core` entra por `import()`.

**Início pela URL:** o `HomeRedirect` e o login descartam a busca e o hash; o pedido é lido na carga do
app, no `main.jsx`. O `Tour` abre no ciclo seguinte ao montar: no StrictMode, a primeira montagem é
desfeita antes da segunda.

## 6. Tarefas

- [x] Etapa 1: motor, trava de gravação e Pacientes.
- [x] Etapa 2: os dados de exemplo, Dashboard com o gráfico e Lançamentos.
- [x] Etapa 3: as demais telas, o Continuar, o início pela URL e a restauração de estado.
  - [x] Exemplos pelo catálogo e pela prévia; Contratos e Financeiro (2026-12-01).
  - [x] Preços, Prestadores e Usuários; o início pela URL (2026-12-02).
- [ ] Teste do time (Contratos e Financeiro primeiro).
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
| 10 | "Apresentar desde o início" e Continuar até Usuários | os 48 passos concluem, sem nenhuma gravação |
| 11 | Fechar o tour no Dashboard com "Esta semana" e um prestador escolhidos antes | o filtro volta, com os dados de verdade |
| 12 | F5 no meio de Lançamentos | o prestador lembrado é o de antes |
| 13 | Contrato novo meio preenchido, com plano Familiar; Alt+P; Esc no meio | os campos e o plano voltam |
| 14 | Aditivo com um item novo, e depois na revisão; Alt+P; Esc no meio | o formulário e a revisão voltam, do mesmo contrato |
| 15 | No fim dos passos do contrato e do aditivo, clicar em "Criar contrato" e "Confirmar aditivo" | a trava recusa, e nada sai |
| 16 | No Financeiro, abrir uma conta com o tour aberto | erro de carregamento, sem nenhuma requisição |
| 17 | Conta aberta e busca no Financeiro; Alt+P; Esc | a conta, a URL e a busca voltam |
| 18 | Abrir `/contracts#apresentacao` | o tour abre em Contratos, e o `#apresentacao` sai da URL |
| 19 | Sem sessão, abrir `/pricing?apresentacao=inicio` e entrar | depois do login, o tour começa no Dashboard |
| 20 | F5 depois do 18 | o tour não reabre |
| 21 | Técnica filtrada e um preço aberto; Alt+P; Esc no reajuste | o filtro e o detalhe voltam, sem o formulário |
| 22 | No fim de Prestadores e de Usuários, clicar em "Cadastrar prestador" e "Cadastrar usuário" | a trava recusa, e nada sai |
| 23 | Passos "Lançar um dia que passou", "Na tela do prestador" e "A liberação acabou" | "restam 1 de 1"; no Lançamento sem o campo do prestador, "Retroativo · 1" e a barra preenchida com a data passada, o cursor sobre "Lançar" e nenhum aviso; no detalhe, "Sem liberação de retroativo hoje"; nada vai ao backend || 24 | Prestador lembrado no Lançamento; tour desde o Lançamento, Continuar até Prestadores; Esc | no Lançamento, o prestador lembrado é o de antes |
| 25 | Esc em "Na tela do prestador" | a barra do admin volta, com o prestador lembrado, sem leitura do prestador de exemplo na API |
| 26 | Em "A liberação acabou", Voltar | "Na tela do prestador" de novo com "Retroativo · 1" |

## 8. Pendências e pontos abertos

- *Em aberto:* o botão flutuante aparece para todo `ADMIN`, em todos os ambientes, inclusive
  produção. Decidir se fica restrito à homologação (ex: variável do Vite).
- **Limites aceitos** (2026-12-01): ao fechar, o detalhe do contrato volta na aba Contrato; um pagamento
  meio digitado no Financeiro se perde; depois de devolvida, a revisão do aditivo mostra o erro da API só
  na mensagem, sem marcar o campo; os atendimentos de exemplo não batem um a um com as sessões usadas
  nos contratos.
- **Corrigido no tour** (2026-12-06): com o skeleton (PR #70), "O contrato por inteiro" e a revisão do aditivo
  falhavam às vezes (a lista ou a prévia ainda carregando), e "O cadastro completo a um clique" podia clicar
  numa linha do skeleton; o filtro de status do Dashboard virou `RichSelect`, e o passo dele usava a ação do
  `<select>` nativo; o gráfico do Panorama passava do tempo na primeira abertura (o ECharts baixando), que
  subiu para 10 s.
- **Corrigido no tour** (2026-12-02): fechar o tour no Lançamento mandava à API duas leituras do prestador
  de exemplo (404), e sair do Lançamento pelo Continuar deixava o prestador de exemplo lembrado no
  navegador.
- **Limites aceitos** (2026-12-02): um preço, prestador ou usuário meio digitado antes do tour se perde ao
  fechar (formulários curtos, como o pagamento); o formulário "Novo preço / Reajustar" não é demonstrado
  (o reajuste aparece pelo "Editar plano").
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
