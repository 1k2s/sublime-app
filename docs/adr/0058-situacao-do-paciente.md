# 0058 — A situação do paciente: o que vence e o que está em aberto, no app e no web

- **Status:** aceito
- **Data:** 2026-12-05

## Contexto

O status da conta era decidido pelo saldo (pago − devido,
[ADR 0044](0044-conta-do-paciente-pelo-consumo.md)): atrasado → devendo → com crédito → em dia.
Mas o saldo de um contrato vigente fica negativo entre um vencimento e outro: quem usa as sessões
mais depressa do que as parcelas vencem aparece "devendo" estando em dia. Mostrar isso ao paciente
no app assusta quem paga certo, e na lista do Financeiro mistura quem precisa ser cobrado com quem
não precisa.

## Decisão

- **A situação de cada conta** (`PatientSituation`), uma linha por caso, cada uma com o valor e de
  onde vem; sem linhas, **em dia**:
  - **contrato vigente:** **em atraso** (o que falta das parcelas vencidas) e **em aberto** (as
    sessões fora do contrato e as além do contratado que as parcelas não cobrem). O saldo não entra;
  - **contrato terminado** (vencido, encerrado ou cancelado): as parcelas acabaram, e vale o saldo:
    **devendo** ou **com crédito**;
  - **avulso:** **em aberto** (saldo negativo) ou **com crédito**.
- **A mesma situação no app e no web:** o app mostra as linhas; o Resumo da conta, a faixa
  "Situação"; a lista do Financeiro, um selo por caso.
- **O status** (de cada conta e do paciente) é **o caso mais grave**: em atraso → devendo → em
  aberto → com crédito → em dia. Ele decide a ordem da lista e o selo do cabeçalho.
- **O "a receber"** (o que o paciente precisa acertar agora) é a soma do em atraso, do devendo e do
  em aberto. **O saldo continua** (pago − consumido), com o nome **"saldo de atendimentos"** e sem
  cor: é informação, não cobrança.

## Alternativas descartadas

- **O status pelo saldo** (a regra anterior): marcava como devedor quem está em dia.
- **Uma situação no app e outra no web:** o paciente e a recepção leriam a mesma conta de dois
  jeitos.
- **Um selo só na lista** (o caso mais grave): esconderia o em aberto de quem também está em
  atraso; o selo de cada caso mostra os dois, como as linhas do app.

## Consequências

- Substitui a parte do ADR 0044 sobre a situação (a prioridade pelo saldo). A dívida continua sendo
  o consumo, e o saldo continua sendo pago − devido.
- O crédito de um contrato vigente não aparece como "com crédito": quem pagou adiantado está em dia.
- Os filtros da lista são os casos (em atraso, em aberto, devendo, com crédito), e um paciente pode
  estar em dois.
