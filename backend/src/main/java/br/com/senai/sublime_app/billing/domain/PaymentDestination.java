package br.com.senai.sublime_app.billing.domain;

// A que o pagamento de um contrato se refere, escolhido por quem registra (a baixa por título).
// Ver "Destino do pagamento" em Payment, no domain-model
public enum PaymentDestination {

    // as parcelas do contrato (o padrão; os pagamentos de antes do destino são todos daqui)
    INSTALLMENTS,

    // as sessões que as parcelas não cobrem: as fora do contrato e as além do contratado
    OPEN_SESSIONS
}
