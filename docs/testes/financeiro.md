# Roteiro de teste do Financeiro pela tela

O teste manual do Financeiro, do Dashboard e das telas ligadas a eles (Contratos e Lançamento),
com a massa do `scripts/homologacao/seed-financeiro.mjs`: 2 prestadoras e 20 pacientes, cada um
num caso. Os valores em dinheiro abaixo são exatos. As datas são relativas ao dia em que a massa
foi criada: **teste no mesmo dia** (ou no seguinte), porque, com o passar dos dias, parcelas
vencem e contratos terminam, e a situação de alguns pacientes muda.

## Preparar

1. **O banco vazio**, só com o catálogo da V4 (a homologação recém-criada, ou o banco local
   zerado). O script recusa rodar se a massa já existir.
2. **A massa** (PowerShell, na raiz do projeto, com o login do admin daquele ambiente):
   ```
   $env:SEED_ADMIN_EMAIL = "admin@sublimefisioterapia.com"
   $env:SEED_ADMIN_PASSWORD = "a senha do admin"
   node scripts/homologacao/seed-financeiro.mjs https://hom.sublimefisioterapia.com
   ```
   No banco local, o endereço é `http://localhost:8080`. O script só roda no `localhost` e na
   homologação, nunca na produção.
3. **A data de lançamento:** no fim, o script mostra um `UPDATE` para rodar no banco (o comando
   da VPS e o do local). Sem ele, todos os atendimentos aparecem como lançados no dia da massa, e os
   períodos do Dashboard ficam iguais.
4. **As prestadoras:** `bruna.tavares@sublimefisioterapia.com` e
   `carlos.nunes@sublimefisioterapia.com`. A senha provisória das duas é sorteada a cada execução e
   aparece só no terminal de quem rodou o script; no primeiro acesso, cada uma define a própria.

Entre com o **admin**. Faça as partes 1 a 4 primeiro (só leitura). As partes 5 e 6 mudam os
dados: siga a ordem.

O contrato padrão da massa: Evolução, RPG 60 min semanal = 12 × R$ 167,00 = R$ 2.004,00, em
3 parcelas de R$ 668,00, uma por mês a partir do início.

---

## 1. Menu e lista do Financeiro (`/billing`)

- [ ] O item "Financeiro" aparece para o admin, depois de "Contratos". Entre com uma prestadora: o
      item não aparece, e `/billing` digitado leva à tela inicial dela.
- [ ] **18 linhas**. Não aparecem: **Eduardo Lima Fonseca** (sem conta) e **Sofia Barbosa** (a
      beneficiária: o que ela usa fica na conta do pai).
- [ ] **As colunas**, uma linha por célula e sem os avisos: Paciente (só o nome), Situação (um selo
      por caso, ou "Em dia"), A receber ("—" quando zero), Saldo de atendimentos (pago − consumido,
      **sem cor**) e Próximo vencimento.
- [ ] **A ordem** (pela situação):
  1. Em atraso, da vencida mais antiga: Bruno (vencida há uns 40 dias), Juliana (há uns 15).
  2. Devendo (contrato terminado), do maior a receber: Marcos e Thiago (R$ 334,00 cada, por nome).
  3. Em aberto, do maior a receber: Lucas (R$ 334,00), Diego e Larissa (R$ 220,00 cada, por nome),
     Fernanda (R$ 132,00).
  4. Os outros, por nome: Aline, Beatriz, Camila, Gustavo, Mariana, Patrícia, Paulo, Rafael,
     Renata, Ricardo.
- [ ] **A situação, o a receber e o saldo de atendimentos** de cada linha:

  | Paciente | Situação | A receber | Saldo de atendimentos |
  |---|---|---|---|
  | Bruno | Em atraso | R$ 779,34 | + R$ 222,66 |
  | Juliana | Em atraso | R$ 368,00 | − R$ 201,00 |
  | Marcos | Devendo | R$ 334,00 | − R$ 334,00 |
  | Thiago | Devendo | R$ 334,00 | − R$ 334,00 |
  | Lucas | Em aberto | R$ 334,00 | − R$ 334,00 |
  | Diego | Em aberto | R$ 220,00 | − R$ 220,00 |
  | Larissa | Em aberto | R$ 220,00 | + R$ 114,00 |
  | Fernanda | Em aberto | R$ 132,00 | + R$ 35,00 |
  | Aline | Com crédito | — | + R$ 334,00 |
  | Patrícia | Com crédito | — | + R$ 334,00 |
  | Camila | Em dia | — | + R$ 1.169,00 |
  | Ricardo | Em dia | — | + R$ 55,68 |
  | Rafael | Em dia | — | − R$ 334,00 |
  | Gustavo, Paulo | Em dia | — | − R$ 167,00 |
  | Mariana, Beatriz, Renata | Em dia | — | R$ 0,00 |

  O Rafael, o Gustavo e o Paulo usaram mais do que pagaram, mas nenhuma parcela venceu: **em dia**,
  com o saldo de atendimentos negativo em cinza. O crédito de um contrato vigente (Camila, Ricardo)
  também fica em dia; "Com crédito" é só de contrato terminado.
- [ ] **Os filtros e a contagem** (um paciente pode estar em dois):
  - Em atraso: **2** (Bruno, Juliana);
  - Em aberto: **4** (Lucas, Diego, Larissa, Fernanda);
  - Devendo: **2** (Marcos, Thiago);
  - Com crédito: **2** (Aline, Patrícia).
- [ ] **A coluna do próximo vencimento:** os em atraso em vermelho, com a data da mais antiga e
      quantas são (Bruno, "· 2 vencidas"; Juliana, "· vencida"); os outros, só a data (ex: Mariana,
      daqui a uns 10 dias); sem parcela a vencer, "—" (ex: Renata, Patrícia).
- [ ] O clique na linha abre a conta e deixa a linha marcada. O paciente fica na URL
      (`?patientId=`): recarregue a página, e a conta continua aberta.

## 2. A conta: o Resumo

Cada contrato tem quatro células (total do contrato, pago, consumido e **saldo de atendimentos**,
sem cor) e, embaixo, a **faixa "Situação"**: uma fileira por caso (o selo, de onde vem e o valor) ou
"Em dia", e no rodapé a próxima parcela e o "Ver parcelas". No cabeçalho da conta, o selo da
situação, o mesmo da lista.

| Paciente | O que conferir |
|---|---|
| **Mariana** (em dia) | consumido R$ 668,00 = pago; saldo de atendimentos R$ 0,00; faixa **Em dia**; rodapé "1 de 3 pagas"; 4 sessões de 12 na barra |
| **Rafael** (usou mais do que pagou) | consumido R$ 1.002,00, pago R$ 668,00, saldo de atendimentos **− R$ 334,00 em cinza**; faixa **Em dia** (nenhuma parcela venceu) |
| **Juliana** (em atraso) | faixa **Em atraso − R$ 368,00 · parcela do contrato**; saldo de atendimentos − R$ 201,00; sem o aviso amarelo de parcela vencida (a faixa já mostra) |
| **Bruno** (em atraso com saldo positivo) | saldo de atendimentos **+ R$ 222,66**, mas faixa **Em atraso − R$ 779,34**: pagou parte, não as parcelas combinadas |
| **Camila** (cartão 3x) | pago R$ 2.004,00 (100%); consumido R$ 835,00 (3 realizadas, 1 falta e 1 desmarcação fora do prazo: as três cobradas); saldo de atendimentos + R$ 1.169,00; faixa **Em dia**; rodapé "3 de 3 parcelas pagas" |
| **Lucas** (além do contratado) | barra verde cheia até 12 e a **extensão laranja "+2 · R$ 334,00"**; aviso de sessões além do contratado; faixa **Em aberto R$ 334,00 · além do contratado**; rodapé "3 de 3 parcelas pagas" |
| **Fernanda** (de-para) | consumido R$ 633,00 (3 RPG + 1 Quiropraxia de R$ 132,00, fora do contrato); saldo de atendimentos + R$ 35,00, mas faixa **Em aberto R$ 132,00 · fora do contrato** (o pago foi para as parcelas) |
| **Paulo** (titular) | consumido R$ 835,00 (3 sessões da Sofia + 2 dele); saldo de atendimentos − R$ 167,00; faixa **Em dia** |
| **Beatriz** (Grupo) | Trimestral; mensalidades vencidas R$ 1.140,71 = pago; o consumido não soma as aulas (nem a falta); aulas 12 de 26; faixa **Em dia** |
| **Gustavo** (aditivo) | "Evolução · Aditivo 1"; total R$ 3.588,00; a Quiropraxia marcada como **nova**; saldo de atendimentos − R$ 167,00; faixa **Em dia** |
| **Diego** (avulso) | só o avulso: consumido R$ 440,00, pago R$ 220,00, saldo de atendimentos − R$ 220,00; faixa **Em aberto R$ 220,00 · sessão avulsa**; nunca "Em atraso" |
| **Larissa** (contrato + avulso) | duas contas: o contrato com saldo de atendimentos + R$ 334,00 e faixa **Em dia**; o avulso com − R$ 220,00 e faixa **Em aberto R$ 220,00**; na lista, "Em aberto" (o crédito do contrato não paga o avulso: contas separadas) |
| **Thiago** (cancelado) | status **Cancelado**; aviso de contrato cancelado com saldo devedor (R$ 334,00); faixa **Devendo − R$ 334,00 · saldo do contrato**; continua na conta |
| **Patrícia** (vencido com crédito) | status **Vencido**; saldo de atendimentos + R$ 334,00; faixa **Com crédito R$ 334,00 · saldo do contrato**; 3 de 3 pagas |
| **Ricardo** (crédito aplicado) | o vigente em cima: pago R$ 890,68 (inclui o crédito de R$ 334,00), consumido R$ 835,00 (com 1 desmarcação fora do prazo), saldo de atendimentos + R$ 55,68, faixa **Em dia**; no fim, a seção **"Contratos encerrados (1)"** fechada, e ao abrir, o antigo com o crédito enviado e o saldo zero |
| **Aline** (não cobrada) | Vencido; saldo de atendimentos + R$ 334,00; faixa **Com crédito**, **sem atraso** (a 3ª ficou em aberto, mas o contrato terminou) |
| **Marcos** (vencido devendo) | Vencido; saldo de atendimentos − R$ 334,00; faixa **Devendo − R$ 334,00**; sem atraso |
| **Renata** (só encerrado) | só a seção de encerrados (o contrato terminou quitado): confira como a tela fica sem nenhum outro contrato |

## 3. A conta: Parcelas e Sessões

- [ ] **Juliana:** 1ª paga; 2ª **Atrasada** com R$ 368,00 em aberto; 3ª próxima.
- [ ] **Bruno:** 1ª e 2ª atrasadas (a 1ª com R$ 111,34 em aberto); 3ª próxima.
- [ ] **Gustavo:** duas tabelas, a do aditivo primeiro:
  - o aditivo com as parcelas novas (R$ 2.920,00 divididos, os centavos na 1ª) a partir do
    vencimento sugerido, e o já pago antes do aditivo, R$ 668,00;
  - na original, 1ª paga e as outras duas **Substituídas pelo aditivo**.

  Cada tabela rola por dentro, com o cabeçalho parado.
- [ ] **Thiago:** 1ª paga; as que venceriam depois do cancelamento, **Canceladas**.
- [ ] **Aline:** Paga, Paga e **Não cobrada**.
- [ ] **Marcos:** Paga, Paga, Não cobrada.
- [ ] **Ricardo:** a pílula **"Encerrados (1)"** esconde o antigo; a aba abre no vigente. O vigente
      tem as parcelas R$ 556,68 (paga) + 2 × R$ 556,66 (o total menos o crédito).
- [ ] **Renata:** sem outro contrato, a aba abre direto no encerrado.
- [ ] **Sessões do Lucas:** numeradas pela data, "12ª de 12"; a 13ª e a 14ª com a etiqueta
      **Além do contratado**.
- [ ] **Sessões da Fernanda:** a Quiropraxia sem número, com **Fora do contrato**.
- [ ] **Sessões do Paulo:** a coluna **Paciente** aparece (Sofia e Paulo), e a numeração é do
      contrato (1ª a 5ª).
- [ ] **Sessões da Beatriz:** as aulas do Grupo, com uma falta; nenhuma "além" (12 de 26).
- [ ] **Sessões da Camila:** a falta e a desmarcação fora do prazo, numeradas como as outras (são
      cobradas).

## 4. A conta: Pagamentos

- [ ] **Mariana:**
  - o de R$ 668,00 ativo;
  - o de **R$ 66,80 inativado**, apagado e sem o botão "Inativar".
- [ ] **Camila:** cartão de crédito 3x, com a taxa (R$ 80,16 · 4,0%).
- [ ] **Ricardo:**
  - o **"Crédito aplicado" de R$ 334,00**, com a etiqueta **Transferência** e sem "Inativar";
  - os pagamentos dos dois contratos, cada um com o rótulo do contrato.

## 5. Ações que mudam dados (nesta ordem)

1. **Registrar pagamento, as sugestões e a prévia** (Rafael):
   - abra o registrar: o contrato, e as sugestões "Parcela em aberto" (R$ 668,00), "Todas as
     parcelas em aberto" (R$ 1.336,00), "Saldo de atendimentos" (R$ 334,00) e "Outro valor". Sem
     sessões em aberto, o "Outro valor" não pergunta para onde vai o valor;
   - troque a forma: o **"Parcelado em" só aparece no crédito**. Crédito 3x de R$ 668,00 com
     líquido R$ 641,28: a taxa (R$ 26,72 · 4,0%) e a previsão de recebimento nos 3 meses seguintes;
   - digite um valor acima de R$ 1.336,00: o **aviso** de que passa do maior em aberto (e o
     pagamento continua aceito);
   - registre **R$ 334,00 em Pix** ("Saldo de atendimentos"): o saldo de atendimentos do Rafael vai
     a R$ 0,00, a situação continua **Em dia**, e a 2ª parcela fica com R$ 334,00 pagos (na aba
     Parcelas e no rodapé da faixa, "R$ 334,00").
2. **Inativar um pagamento** (o de R$ 334,00 do Rafael): a confirmação; ele fica apagado, e o
   saldo de atendimentos volta a − R$ 334,00 (a 2ª parcela, inteira em aberto).
3. **O destino do pagamento** (Fernanda, com a Quiropraxia em aberto):
   - abra o registrar: a sugestão **"Sessões em aberto" (R$ 132,00)**, com "fora do contrato"
     embaixo, junto das de parcela;
   - escolha "Outro valor": aparece **"Esse valor vai para"** (Parcelas do contrato ou Sessões em
     aberto). Volte para "Sessões em aberto";
   - registre os **R$ 132,00 em Pix**: a Fernanda vai para **Em dia** e sai do filtro Em aberto; o
     pagamento aparece na aba Pagamentos com a etiqueta **"Sessões em aberto"**; a aba Parcelas não
     muda (1 de 3 pagas).
4. **Erros do registro:** data futura, valor zero e líquido maior que o valor pago. A mensagem da
   API aparece no campo ou no aviso.
5. **Quitar o vencido** (Marcos): registre os R$ 334,00 ("Saldo de atendimentos"). O contrato vira
   **Encerrado**: vai para a seção de encerrados, sai do "Registrar pagamento", e o Marcos vai para
   "Em dia" na lista (o filtro Devendo fica com 1).
6. **Aplicar o crédito num contrato novo** (Patrícia), em Contratos:
   - Novo contrato para a Patrícia, Evolução, RPG semanal, 3 parcelas;
   - a caixa **"Aplicar o crédito"** aparece **desmarcada**, com R$ 334,00 disponíveis. Marque: o
     valor parcelado cai para R$ 1.670,00 (R$ 556,68 + 2 × R$ 556,66);
   - salve e abra a conta: o antigo **Encerrado** (recolhido), o novo com + R$ 334,00 de crédito, e
     o "Crédito aplicado" nos Pagamentos. Na lista, a Patrícia sai de "Com crédito" e fica "Em dia"
     (o crédito agora está num contrato vigente);
   - comece um contrato novo para um paciente sem crédito (ex: Eduardo) e confira que a caixa não
     aparece; feche sem salvar.
7. **Cancelar um contrato** (Camila, em Contratos):
   - "Cancelar contrato", com "Voltar" e "Confirmar cancelamento";
   - o status vira **Cancelado**, o detalhe mostra "Cancelado em" com a data de hoje;
   - o contrato aparece no filtro Cancelados;
   - na conta dela, continua, e a faixa vira **Com crédito R$ 1.169,00** (o contrato terminou: vale
     o saldo). Na lista, ela passa para "Com crédito".
   - *(Se preferir não mexer na Camila, use outro paciente com crédito.)*

## 6. Contratos e Lançamento

- [ ] **Filtros de Contratos:**
  - Vigentes, Vencidos (Patrícia, Aline e Marcos, até a parte 5), Encerrados (Renata e o antigo do
    Ricardo), Cancelados (Thiago) e Todos;
  - o status de cada um vem pronto da API.
- [ ] **Detalhe do contrato:**
  - o 1º vencimento, o valor parcelado, o cronograma das parcelas e o link **"Ver conta"**, que
    abre o Financeiro na conta do paciente;
  - no Gustavo, o histórico das versões, e na versão antiga, "Substituída em".
- [ ] **Cadastro:** o "1º vencimento" vazio vale o início (a dica diz isso); as datas das parcelas
      no rodapé.
- [ ] **Aditivo** (ex: Rafael, "Editar"):
  - o 1º vencimento sugerido na dica;
  - o "já pago" (R$ 668,00) e as novas parcelas com as datas, no rodapé e na revisão.

  Cancele sem salvar, ou salve e confira a aba Parcelas.
- [ ] **Aditivo da Beatriz:** o saldo do item do Grupo como **aulas** (14 restantes).
- [ ] **Lançamento:**
  - para a Beatriz (Pilates em Grupo), **sem** o aviso de saldo;
  - para o Lucas (RPG, acima do contratado), o aviso de saldo esgotado continua.

## 7. Dashboard (`/dashboard`)

O rendimento conta pela **data do lançamento** (por isso o `UPDATE` do "Preparar"). Os números
exatos de "Esta semana" e "Este mês" dependem do dia em que a massa foi criada; o que vale sempre:

- [ ] **Hoje:** 1 realizado (a aula da Beatriz) e 1 falta cobrada (a desmarcação da Camila).
- [ ] **Os períodos mudam os números:** Hoje, Esta semana, Este mês e Mês passado mostram valores
      diferentes, e cada um muda os cartões, a lista e o anel do Panorama; o intervalo aparece ao
      lado. No começo do mês, "Esta semana" pode somar mais que "Este mês" (a semana começou no mês
      anterior); o mês anterior inteiro está no "Mês passado".
- [ ] **As 4 faltas cobradas da massa** são dos últimos 3 dias (Camila 2, Ricardo 1, Beatriz 1).
- [ ] **No Personalizado**, sem as duas datas, a tela pede o período; com o mês anterior ao da massa,
      aparecem só os atendimentos daquele mês.
- [ ] O clique num prestador na lista ao lado filtra os cartões e a lista; "Todos" volta.
- [ ] O filtro de status da lista: "Faltou" e "Desmarcou fora do prazo" mostram só as faltas.
- [ ] Entre como prestadora: ela vê só os dela, sem a lista de prestadores, só o Resumo (sem as
      abas).

## 8. Para anotar enquanto testa

- O que aparece com um rótulo estranho (inglês, enum cru como `OWING` ou `OPEN`, número sem
  formato).
- Valor que a tela calcula diferente da API (o backend é a fonte da verdade).
- A Larissa e a Fernanda: "Em aberto" com o saldo de atendimentos positivo. É a regra (o crédito do
  contrato não paga o avulso, e o pago das parcelas não paga a sessão fora do contrato), mas vale
  ver se fica claro na tela.
- O Lucas: o contrato termina uns 3 dias depois da massa. Depois disso, ele vira **Vencido**, e a
  situação, **Devendo − R$ 334,00** (o saldo do contrato terminado).
- O Paulo: a 2ª parcela dele vence uns 30 dias depois do início, perto do dia da massa. Testando
  no dia seguinte, ele pode aparecer **Em atraso** (R$ 668,00): é o vencimento, não um erro.
