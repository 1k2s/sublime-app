# 0056 — As leituras do paciente presas ao token (`/api/me`), no módulo dono da conta

- **Status:** aceito
- **Data:** 2026-12-05

## Contexto

O app mostra a conta, as sessões, os pagamentos e as parcelas do próprio paciente. O Financeiro já
calcula tudo isso para o admin (`/api/billing/...`, pelo id do paciente), com os dados internos da
clínica: o líquido, a taxa da maquininha, as sugestões de pagamento e os avisos.

## Decisão

- **O paciente sai do token, nunca da URL:** `GET /api/me/account`, `/api/me/sessions`,
  `/api/me/payments` e `/api/me/contracts/{id}/installments` (este só do titular; o contrato de
  outro responde 404, sem confirmar que existe).
- **No módulo dono da conta** (`billing`: `MyAccountController`, `MyAccountService`), sem módulo
  novo; o `SecurityConfig` libera cada rota só para o `PATIENT`, rota a rota
  ([ADR 0026](0026-acesso-por-perfil-centralizado.md)).
- **Um cálculo só:** a resposta do app é um recorte da conta do Financeiro (montada a partir dela),
  para os números serem sempre os mesmos.
- **Respostas próprias** (`dto/me/`), sem o líquido, a taxa, o repasse, a comissão, as sugestões de
  pagamento e os avisos internos.

## Alternativas descartadas

- **`/api/patients/{id}/...` com a checagem do dono no service:** bastaria trocar o número para
  tentar outro paciente, e cada endpoint novo teria de lembrar da checagem.
- **Reaproveitar as respostas do Financeiro:** mandaria ao celular os dados da clínica, e uma
  mudança no Financeiro mudaria o app sem querer.
- **Um módulo `me` ou `app` próprio:** teria de pedir as contas ao `billing`; a regra continua
  sendo do `billing`.

## Consequências

- Cada leitura nova do app é uma rota `/api/me/...` no `SecurityConfig`, com o teste da
  autorização (o `PATIENT` não entra nas outras, e a equipe não entra nestas).
- O campo novo da conta do Financeiro não aparece no app até entrar na resposta própria dele.
