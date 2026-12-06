// As formas de pagamento: os mesmos rótulos do web (frontend/src/domain/contract/display/paymentMethods.js)
// e o ícone de cada uma (Ionicons)
const PAYMENT_METHODS = {
  PIX: { label: "Pix", icon: "qr-code-outline" },
  CREDIT_CARD: { label: "Cartão de crédito", icon: "card-outline" },
  DEBIT_CARD: { label: "Cartão de débito", icon: "card-outline" },
  CASH: { label: "Dinheiro", icon: "cash-outline" },
  BANK_SLIP: { label: "Boleto", icon: "barcode-outline" },
};

export function getPaymentMethod(method) {
  return PAYMENT_METHODS[method] ?? { label: method, icon: "wallet-outline" };
}

// "Cartão de crédito em 3x" (as parcelas do cartão) ou só a forma
export function methodText({ paymentMethod, cardInstallments }) {
  const { label } = getPaymentMethod(paymentMethod);
  return cardInstallments > 1 ? `${label} em ${cardInstallments}x` : label;
}

// O contrato em que o pagamento foi registrado: "Evolução", "Evolução · Aditivo 1" ou "Sessão avulsa"
export function contractText({ contractId, contractPlanName, contractAmendmentNumber }) {
  if (!contractId) return "Sessão avulsa";
  return contractAmendmentNumber > 0 ? `${contractPlanName} · Aditivo ${contractAmendmentNumber}` : contractPlanName;
}

// O pagamento foi feito numa versão anterior do contrato escolhido (antes do aditivo em vigor)
export function isBeforeAmendment({ contractId, contractAmendmentNumber }, currentAmendmentNumber) {
  return Boolean(contractId) && currentAmendmentNumber != null && contractAmendmentNumber < currentAmendmentNumber;
}
