package br.com.senai.sublime_app.billing.domain;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import br.com.senai.sublime_app.pricing.domain.Money;

// Uma sugestão do "o que está sendo pago" no registro do pagamento: o tipo e o valor que ela
// preenche (o admin pode mudar: o pagamento é de valor livre). Só as que valem para a conta.
// dueDate: o vencimento da parcela, só na OPEN_INSTALLMENT (nulo nas outras). destination: o destino
// que o pagamento leva ao escolher a sugestão (nulo no avulso, que não tem destino). Ver "Destino do
// pagamento" em Payment, no domain-model
public record PaymentSuggestion(Type type, Money amount, LocalDate dueDate, PaymentDestination destination) {

    public enum Type {
        // o que falta da parcela vencida mais antiga (ou da próxima, se nenhuma venceu)
        OPEN_INSTALLMENT,
        // o que falta de todas as parcelas em aberto da versão
        ALL_OPEN_INSTALLMENTS,
        // o que falta das sessões que as parcelas não cobrem (fora do contrato e além do contratado);
        // escolhida, o pagamento vai para as sessões em aberto
        OPEN_SESSIONS,
        // devido − pago; com sessões em aberto, vai para elas (o que passar delas, para as parcelas)
        BALANCE_DUE,
        // o saldo devedor do avulso
        SINGLE_SESSION_DUE
    }

    // Acrescenta a sugestão se o valor for maior que zero e diferente das que já estão na lista
    static void addIfUseful(List<PaymentSuggestion> suggestions, Type type, Money amount,
            PaymentDestination destination) {
        addIfUseful(suggestions, type, amount, null, destination);
    }

    static void addIfUseful(List<PaymentSuggestion> suggestions, Type type, Money amount, LocalDate dueDate,
            PaymentDestination destination) {
        boolean repeated = suggestions.stream()
                .anyMatch(suggestion -> suggestion.amount().amount().compareTo(amount.amount()) == 0);
        if (amount.isPositive() && !repeated) {
            suggestions.add(new PaymentSuggestion(type, amount, dueDate, destination));
        }
    }

    static List<PaymentSuggestion> newList() {
        return new ArrayList<>();
    }
}
