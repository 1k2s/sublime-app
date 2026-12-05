# 0054 — O app do paciente em React Native com Expo, no monorepo

- **Status:** aceito
- **Data:** 2026-12-05

## Contexto

O paciente acompanhava a conta só pelo contato com a clínica: quantas sessões usou, se está em dia,
as parcelas e os pagamentos. A clínica quer que ele consulte isso sozinho, no celular, em iOS e
Android. O time é pequeno, já trabalha com React no web e precisa mostrar o app funcionando na
apresentação do TCC, sem passar pela publicação nas lojas.

## Decisão

- **React Native com Expo** (SDK 58, `expo-router`), em **JavaScript**, como o web: uma base para
  iOS e Android, com o mesmo React, o TanStack Query, o React Hook Form e o Zod do web.
- **Na pasta `mobile/` do monorepo** ([ADR 0022](0022-monorepo.md)): o app muda junto com a API e
  a documentação, no mesmo PR.
- **A mesma organização do web e do backend:** uma pasta por domínio (`src/domain/`), cada uma com a
  sua camada `api/`; o `shared/` com o tema, os componentes e o `apiClient`; o backend é a fonte da
  verdade (o app não calcula saldo, situação nem número de sessão).
- **Só consulta:** o app lê a conta do próprio paciente; pagar e lançar continuam no web.
- **Rodando pelo Expo Go** no MVP, contra a homologação; o build das lojas (EAS Build) fica para
  depois. As dependências entram por `npx expo install`, na versão compatível com o SDK.

## Alternativas descartadas

- **Nativo (Swift e Kotlin):** duas bases, duas linguagens novas para o time.
- **Flutter:** uma base, mas o Dart e outro jeito de montar tela; nada do web seria reaproveitado.
- **PWA (o web no celular):** sem o cofre do aparelho para o token, sem a biometria e com a
  experiência de site, não de app; a instalação no iOS é pouco conhecida.
- **Um repositório separado:** o app depende das respostas da API; separados, uma mudança na API
  e no app iria em dois PRs que precisam ser combinados.

## Consequências

- Uma terceira pasta no monorepo, com o próprio `package.json` e os comandos rodando em `mobile/`.
- O SDK do Expo dita as versões do React Native e das bibliotecas nativas: atualizar o SDK é uma
  tarefa própria.
- Publicar nas lojas exige as contas de desenvolvedor e o EAS Build (fora do MVP).
