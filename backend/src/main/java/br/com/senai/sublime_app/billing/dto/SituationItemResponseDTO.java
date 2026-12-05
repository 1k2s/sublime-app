package br.com.senai.sublime_app.billing.dto;

import java.math.BigDecimal;
import java.util.List;

import br.com.senai.sublime_app.billing.domain.PatientSituation;

// Uma linha da situação do paciente numa conta (em atraso, em aberto, devendo ou com crédito), com
// o valor e de onde ele vem. Lista vazia = em dia. Ver "Situação do paciente" em Payment, no
// domain-model
public record SituationItemResponseDTO(PatientSituation.Kind kind, BigDecimal amount,
        List<PatientSituation.Origin> origins) {

    public static List<SituationItemResponseDTO> listOf(PatientSituation situation) {
        return situation.items().stream()
                .map(item -> new SituationItemResponseDTO(item.kind(), item.amount().amount(), item.origins()))
                .toList();
    }
}
