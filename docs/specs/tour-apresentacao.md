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
- **Implementado:** as etapas 1 e 2 (seção 6): o motor, os dados de exemplo e os capítulos Dashboard,
  Pacientes e Lançamentos, com o Continuar entre eles. Conferidos por `npm run build`, `npm run lint` e
  testes automatizados no Edge (1440 px), com o **backend real e o banco vazio**. O motor também foi
  conferido em 1280 e 1920 px na etapa 1. **Não testados** pelo time.
- **Falta:** as etapas 3 a 5.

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
| `shared/http/apiClient.js` | `setRequestOverride`, que o motor usa para a trava e para os dados de exemplo |
| `app/layout/AppLayout.jsx` | monta o `Tour` |
| telas | o `useTourActions` na page e nos formulários longos |

**Gráfico:** o `convertToPixel` do ECharts não funciona em pizza (sem sistema de
coordenadas; conferido na 6.1). O ponto da fatia sai do layout da série 1 (a 0 é o trilho), por API
interna; sem ela, o cursor vai à linha da legenda. O `echarts/core` entra por `import()`.

**Início pela URL (etapa 3):** o `HomeRedirect` e o login descartam a busca e o hash; o pedido é lido
na carga do app, no `main.jsx`.

## 6. Tarefas

- [x] Etapa 1: motor, trava de gravação e Pacientes.
- [x] Etapa 2: os dados de exemplo, Dashboard com o gráfico e Lançamentos.
- [ ] Etapa 3: as demais telas, o Continuar, o início pela URL e a restauração de estado.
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
| 10 | "Apresentar desde o início" e Continuar até Lançamentos | os 18 passos concluem, sem nenhuma gravação |
| 11 | Fechar o tour no Dashboard com "Esta semana" e um prestador escolhidos antes | o filtro volta, com os dados de verdade |
| 12 | F5 no meio de Lançamentos | o prestador lembrado é o de antes |

## 8. Pendências e pontos abertos

- *Em aberto:* o botão flutuante aparece para todo `ADMIN`, em todos os ambientes, inclusive
  produção. Decidir se fica restrito à homologação (ex: variável do Vite).

## 9. Documentação ao concluir

- `architecture.md` (Frontend): a pasta `app/tour/`, o `shared/tour/`, como escolher os alvos e a trava
  de gravação.
- `roadmap.md`: o estado da feature.

## 10. ADRs a registrar

- 0054: motor próprio de tour, o registro em `shared/`, a trava de gravação, os dados de exemplo e o roteiro só com dados
  (o 0053 está na branch da homologação).
