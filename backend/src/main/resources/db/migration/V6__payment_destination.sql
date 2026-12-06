-- O destino do pagamento: as parcelas do contrato ou as sessões em aberto. Os pagamentos que já
-- existem são das parcelas (o comportamento de antes). varchar, não o enum nativo do MySQL
-- (ADR 0021). Ver "Destino do pagamento" em Payment, no docs/domain-model.md.
ALTER TABLE payment
    ADD COLUMN destination VARCHAR(30) NOT NULL DEFAULT 'INSTALLMENTS';
