# 0057 — O destino do pagamento: as parcelas do contrato ou as sessões em aberto

- **Status:** aceito
- **Data:** 2026-12-05

## Contexto

O pagamento é de valor livre e entra na conta do contrato
([ADR 0044](0044-conta-do-paciente-pelo-consumo.md)). Até aqui, todo o pago ia para as parcelas.
Mas há sessões que as parcelas não cobrem: as **fora do contrato** (a técnica que o contrato não
tem, cobrada pelo de-para) e as **além do contratado**. Para mostrar ao paciente o que está em
atraso (as parcelas) e o que está em aberto (essas sessões), é preciso saber para qual das duas
coisas foi cada pagamento.

Exemplo: Quiropraxia fora do contrato (R$ 231,00) antes do vencimento da 2ª parcela (R$ 668,00).
Se ele paga R$ 668,00 pela parcela, pagar primeiro o em aberto deixaria R$ 231,00 da parcela em
atraso; se paga R$ 231,00 pela Quiropraxia, pagar primeiro as parcelas deixaria a Quiropraxia em
aberto.

## Decisão

- **Cada pagamento de contrato grava o destino** (`PaymentDestination`): `INSTALLMENTS` (as
  parcelas do contrato, o padrão) ou `OPEN_SESSIONS` (as sessões em aberto). Migration V6, com os
  pagamentos antigos nas parcelas. O pagamento do avulso não tem destino (não tem parcelas).
- **Quem registra escolhe**, pela opção do "o que está sendo pago": cada sugestão já traz o destino
  da API, e só o "Outro valor" pergunta, quando há sessões em aberto.
- **O que passa de um lado vai para o outro:** o pago para as sessões em aberto acima delas vai para
  as parcelas; o pago para as parcelas acima do total do contrato abate o em aberto. As sessões em
  aberto são quitadas da mais antiga para a mais recente.
- **O saldo não muda** (pago − devido): o destino só decide o que está pago das parcelas e do em
  aberto. O pago do aditivo conta só os pagamentos para as parcelas.

## Alternativas descartadas

- **Uma ordem fixa** (sempre as parcelas primeiro, ou sempre o em aberto primeiro): sem saber a
  intenção, erra num dos dois casos do exemplo.
- **O pagamento ligado a uma parcela ou a uma sessão:** o pagamento real não acompanha os títulos
  (paga parte, junta dois); ligar a um título obrigaria a dividir ou a recusar o valor (já
  descartado no ADR 0044).

## Consequências

- É a baixa por título das contas a receber, no nível de duas categorias, sem ligar a um título.
- O formulário do pagamento no web ganha a escolha, e a lista de pagamentos mostra a etiqueta
  "Sessões em aberto".
