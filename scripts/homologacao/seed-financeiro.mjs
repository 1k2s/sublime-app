// Massa de teste do Financeiro (e do Dashboard), criada pela API, como o front faria: 2
// prestadoras e 20 pacientes, cada um num caso. O roteiro do teste está em
// docs/testes/financeiro.md. Só para a homologação ou o banco local, com o banco vazio (só o
// catálogo da V4): nunca na produção.
//
// Uso (PowerShell, na raiz do projeto). O login do admin vem de variáveis da sessão, que somem ao
// fechar a janela (a senha não fica em arquivo nenhum):
//   $env:SEED_ADMIN_EMAIL = "admin@sublimefisioterapia.com"
//   $env:SEED_ADMIN_PASSWORD = "a senha do admin"
//   node scripts/homologacao/seed-financeiro.mjs https://hom.sublimefisioterapia.com
// (no banco local: http://localhost:8080)
//
// As datas são relativas ao dia em que roda. A API grava a hora do lançamento como "agora": no fim,
// o script mostra o UPDATE que espalha os lançamentos pelos dias dos atendimentos (para os
// períodos do Dashboard), a rodar no banco.
import { randomBytes } from 'node:crypto';

const BASE = (process.argv[2] ?? '').replace(/\/+$/, '');
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const PROVIDERS = [
  { name: 'Bruna Tavares Moreira', email: 'bruna.tavares@sublimefisioterapia.com' },
  { name: 'Carlos Eduardo Nunes', email: 'carlos.nunes@sublimefisioterapia.com' },
];

// ---------- trava: só o banco local ou a homologação ----------
function requireSafeTarget() {
  let host;
  try {
    host = new URL(BASE).hostname;
  } catch {
    fail('Informe o endereço: node scripts/homologacao/seed-financeiro.mjs https://hom.sublimefisioterapia.com');
  }
  if (!['localhost', '127.0.0.1'].includes(host) && !host.startsWith('hom.')) {
    fail(`Recusado: "${host}" não é o localhost nem a homologação (hom.*). A massa de teste nunca roda na produção.`);
  }
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    fail('Defina $env:SEED_ADMIN_EMAIL e $env:SEED_ADMIN_PASSWORD (o login do admin) nesta janela do PowerShell.');
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

// ---------- datas (como o LocalDate do Java) ----------
const pad = (n) => String(n).padStart(2, '0');
const fmt = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const parse = (s) => s.split('-').map(Number);
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
function addDays(s, n) {
  const [y, m, d] = parse(s);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return fmt(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
function plusMonths(s, n) {
  let [y, m, d] = parse(s);
  const total = y * 12 + (m - 1) + n;
  y = Math.floor(total / 12);
  m = (total % 12) + 1;
  return fmt(y, m, Math.min(d, daysIn(y, m)));
}
// "Hoje" no fuso da clínica, como o backend
const H = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const ago = (days) => addDays(H, -days);

// ---------- API ----------
let token;
async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, body: json, text };
}
async function ok(method, path, body) {
  const res = await api(method, path, body);
  if (![200, 201, 204].includes(res.status)) fail(`${method} ${path} → ${res.status}: ${res.text.slice(0, 300)}`);
  return res.body;
}

// ---------- CPF válido (os dígitos verificadores), sempre a mesma sequência ----------
let cpfSeed = 2718281;
function nextRandom() {
  cpfSeed = (cpfSeed * 1103515245 + 12345) % 2147483648;
  return cpfSeed;
}
function cpf() {
  const digits = [];
  while (digits.length < 9) digits.push(nextRandom() % 10);
  if (digits.every((d) => d === digits[0])) digits[8] = (digits[8] + 1) % 10;
  for (const length of [9, 10]) {
    const sum = digits.slice(0, length).reduce((acc, d, i) => acc + d * (length + 1 - i), 0);
    const rest = (sum * 10) % 11;
    digits.push(rest === 10 ? 0 : rest);
  }
  return digits.join('');
}

// ---------- catálogo (o da V4) ----------
const T = {}, P = {}, PL = {};
async function loadCatalog() {
  const plans = await ok('GET', '/api/plans');
  PL.evolution = plans.find((p) => p.name === 'Evolução').id;
  PL.quarterly = plans.find((p) => p.name === 'Trimestral').id;
  const groups = await ok('GET', '/api/pricing-groups');
  const group = (name) => groups.find((g) => g.name === name).id;
  const current = async (name) => (await ok('GET', `/api/pricing-groups/${group(name)}/prices`)).prices
    .filter((p) => p.validTo === null);
  P.rpg60 = (await current('Individual Padrão')).find((p) => p.planId === PL.evolution && p.durationMinutes === 60).id;
  P.chiro30 = (await current('Individual Especializado')).find((p) => p.planId === PL.evolution && p.durationMinutes === 30).id;
  P.group2x = (await current('Em Grupo')).find((p) => p.planId === PL.quarterly && p.weeklyFrequency === 2).id;
  const techniques = await ok('GET', '/api/techniques');
  const technique = (name) => techniques.find((t) => t.name === name).id;
  T.rpg = technique('RPG');
  T.chiro = technique('Quiropraxia');
  T.group = technique('Pilates em Grupo');
}
const RPG = () => ({ techniqueId: T.rpg, sessionDurationPriceId: P.rpg60, frequency: 'ONCE_A_WEEK' });
const CHIRO = () => ({ techniqueId: T.chiro, sessionDurationPriceId: P.chiro30, frequency: 'ONCE_A_WEEK' });
const GROUP = () => ({ techniqueId: T.group, sessionFrequencyPriceId: P.group2x });
const MINUTES = { rpg: 60, chiro: 30, group: 60 };

// ---------- cadastros ----------
// A senha provisória das prestadoras: sorteada a cada execução e mostrada só no terminal (o
// repositório é público). No primeiro acesso, cada uma define a própria
const providerPassword = `Prov-${randomBytes(6).toString('hex')}-Aa1@`;
const providers = [];
async function requireNoSeedYet() {
  const users = await ok('GET', '/api/users');
  if (users.some((user) => user.email === PROVIDERS[0].email)) {
    fail('A massa já foi criada neste banco (a prestadora Bruna já existe). Para recriar, zere o banco antes.');
  }
}
async function createProviders() {
  for (const provider of PROVIDERS) {
    const user = await ok('POST', '/api/users', { email: provider.email, password: providerPassword, role: 'PROVIDER' });
    providers.push((await ok('POST', '/api/providers', { userId: user.id, name: provider.name })).id);
  }
}
async function patient(name, birthDate, { street, number, city = 'São Paulo', cep, referringProvider = null } = {}) {
  const plain = (word) => word.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const words = name.split(' ');
  return (await ok('POST', '/api/patients', {
    name, cpf: cpf(), birthDate,
    phone: `119${String(nextRandom() % 100000000).padStart(8, '0')}`,
    email: `${plain(words[0])}.${plain(words.at(-1))}@email.com`,
    address: street ? { street, numberHouse: number, city, complement: null, cep } : null,
    referringProviderId: referringProvider,
  })).id;
}
const contract = (patientId, start, { beneficiaryId = null, planId = PL.evolution, method = 'PIX', installments = 3,
  items = [RPG()], applyCredit = null } = {}) =>
  ok('POST', '/api/contracts', { patientId, beneficiaryId, planId, startDate: start, paymentMethod: method,
    installments, firstDueDate: null, items, applyCredit });
// As prestadoras se revezam nos lançamentos (os dois aparecem no Dashboard)
let providerTurn = 0;
const launch = (patientId, contractId, technique, occurredAt, status = 'ATTENDED') =>
  ok('POST', '/api/consultations', { patientId, contractId, providerId: providers[providerTurn++ % providers.length],
    techniqueId: T[technique], durationMinutes: MINUTES[technique], occurredAt, status });
// N atendimentos a cada "every" dias, a partir da data
async function launchEvery(patientId, contractId, technique, firstDate, count, every) {
  for (let i = 0; i < count; i++) await launch(patientId, contractId, technique, addDays(firstDate, i * every));
}
const pay = (patientId, contractId, amount, paidAt, { method = 'PIX', net = amount, card = null } = {}) =>
  ok('POST', '/api/payments', { patientId, contractId, amount, netAmount: net, cardInstallments: card, paidAt,
    paymentMethod: method });
// As parcelas de R$ 668,00 do contrato padrão, pagas cada uma no vencimento
async function payOnDueDates(patientId, contractId, start, count = 3) {
  for (let i = 0; i < count; i++) await pay(patientId, contractId, '668.00', plusMonths(start, i));
}

// ---------- os casos (o roteiro: docs/testes/financeiro.md) ----------
// O contrato padrão: Evolução, RPG 60 min semanal = 12 × R$ 167,00 = R$ 2.004,00 em 3 × R$ 668,00
async function seedCases() {
  // 1. Em dia: 4 sessões = R$ 668,00 pagos; um pagamento lançado errado e inativado
  const mariana = await patient('Mariana Costa Ribeiro', '1988-03-14', { street: 'Rua Augusta', number: '1520', cep: '01304001' });
  let c = await contract(mariana, ago(20));
  await pay(mariana, c.id, '668.00', ago(20));
  for (const day of [19, 12, 5, 1]) await launch(mariana, c.id, 'rpg', ago(day));
  const wrong = await pay(mariana, c.id, '66.80', ago(2), { method: 'CASH' });
  await ok('DELETE', `/api/payments/${wrong.id}`);

  // 2. Devendo: 6 sessões (R$ 1.002,00), R$ 668,00 pagos, nenhuma parcela vencida
  const rafael = await patient('Rafael Almeida Souza', '1992-07-22', { street: 'Rua Vergueiro', number: '3185', cep: '04101300' });
  c = await contract(rafael, ago(20));
  await pay(rafael, c.id, '668.00', ago(20));
  await launchEvery(rafael, c.id, 'rpg', ago(19), 6, 3);

  // 3. Atrasada com parcela parcial: a 2ª com R$ 300,00 de R$ 668,00; 7 sessões
  const juliana = await patient('Juliana Ferreira Lima', '1985-11-05', { street: 'Avenida Paulista', number: '900', cep: '01310100' });
  c = await contract(juliana, ago(45), { method: 'DEBIT_CARD' });
  await pay(juliana, c.id, '668.00', ago(45), { method: 'DEBIT_CARD' });
  await pay(juliana, c.id, '300.00', ago(14), { method: 'DEBIT_CARD' });
  await launchEvery(juliana, c.id, 'rpg', ago(44), 7, 6);

  // 4. Atrasado mesmo com crédito: pagou R$ 556,66 e usou 2 sessões (R$ 334,00)
  const bruno = await patient('Bruno Carvalho Mendes', '1979-01-30', { street: 'Rua Haddock Lobo', number: '595', cep: '01414001' });
  c = await contract(bruno, ago(40));
  await pay(bruno, c.id, '556.66', ago(38));
  await launch(bruno, c.id, 'rpg', ago(37));
  await launch(bruno, c.id, 'rpg', ago(30));

  // 5. Com crédito: tudo no cartão de crédito 3x (líquido com 4% de taxa); 3 sessões, uma falta e
  //    uma desmarcação fora do prazo (as duas cobradas; a desmarcação é de hoje)
  const camila = await patient('Camila Rocha Pereira', '1995-09-18', { street: 'Rua Oscar Freire', number: '1200', cep: '01426001',
    referringProvider: providers[0] });
  c = await contract(camila, ago(10), { method: 'CREDIT_CARD' });
  await pay(camila, c.id, '2004.00', ago(10), { method: 'CREDIT_CARD', net: '1923.84', card: 3 });
  await launchEvery(camila, c.id, 'rpg', ago(9), 3, 3);
  await launch(camila, c.id, 'rpg', ago(2), 'NO_SHOW');
  await launch(camila, c.id, 'rpg', H, 'CANCELED_LATE');

  // 6. Além do contratado: 14 sessões de 12, as 3 parcelas pagas (só o saldo devedor em aberto)
  const lucas = await patient('Lucas Oliveira Santos', '1990-04-12', { street: 'Rua da Consolação', number: '2300', cep: '01302001' });
  const lucasStart = ago(80);
  c = await contract(lucas, lucasStart);
  await payOnDueDates(lucas, c.id, lucasStart);
  await launchEvery(lucas, c.id, 'rpg', addDays(lucasStart, 1), 14, 5);

  // 7. De-para: RPG no contrato e uma Quiropraxia fora dele
  const fernanda = await patient('Fernanda Gomes Araújo', '1983-06-27', { street: 'Rua Teodoro Sampaio', number: '744', cep: '05406000' });
  c = await contract(fernanda, ago(25), { method: 'CASH' });
  await pay(fernanda, c.id, '668.00', ago(25), { method: 'CASH' });
  await launch(fernanda, c.id, 'rpg', ago(24));
  await launch(fernanda, c.id, 'rpg', ago(17));
  await launch(fernanda, c.id, 'chiro', ago(10));
  await launch(fernanda, c.id, 'rpg', ago(3));

  // 8. Titular e beneficiária: a filha atendida pelo contrato do pai
  const paulo = await patient('Paulo Henrique Barbosa', '1976-12-02', { street: 'Rua Pamplona', number: '1018', cep: '01405001' });
  const sofia = await patient('Sofia Barbosa', '2015-08-09', { street: 'Rua Pamplona', number: '1018', cep: '01405001' });
  c = await contract(paulo, ago(30), { beneficiaryId: sofia });
  await pay(paulo, c.id, '668.00', ago(30));
  await launch(sofia, c.id, 'rpg', ago(28));
  await launch(paulo, c.id, 'rpg', ago(25));
  await launch(sofia, c.id, 'rpg', ago(21));
  await launch(sofia, c.id, 'rpg', ago(14));
  await launch(paulo, c.id, 'rpg', ago(7));

  // 9. Pilates em Grupo: Trimestral 2x, as 2 mensalidades vencidas pagas; 10 aulas, uma falta e uma
  //    aula de hoje
  const beatriz = await patient('Beatriz Nascimento Dias', '1998-02-25', { street: 'Rua Cardeal Arcoverde', number: '1749', cep: '05407002' });
  const beatrizStart = ago(35);
  c = await contract(beatriz, beatrizStart, { planId: PL.quarterly, items: [GROUP()] });
  await pay(beatriz, c.id, '570.36', beatrizStart);
  await pay(beatriz, c.id, '570.35', plusMonths(beatrizStart, 1));
  await launchEvery(beatriz, c.id, 'group', addDays(beatrizStart, 1), 10, 3);
  await launch(beatriz, c.id, 'group', ago(2), 'NO_SHOW');
  await launch(beatriz, c.id, 'group', H);

  // 10. Aditivo: a 1ª paga, 5 sessões; hoje inclui Quiropraxia (a 2ª e a 3ª ficam substituídas)
  const gustavo = await patient('Gustavo Martins Teixeira', '1987-10-16', { street: 'Rua Estados Unidos', number: '410', cep: '01427000' });
  c = await contract(gustavo, ago(50));
  await pay(gustavo, c.id, '668.00', ago(50));
  await launchEvery(gustavo, c.id, 'rpg', ago(49), 5, 7);
  const preview = await ok('POST', `/api/contracts/${c.id}/amendments/preview`,
    { endDate: null, items: [RPG(), CHIRO()], installments: null, firstDueDate: null });
  await ok('POST', `/api/contracts/${c.id}/amendments`, { beneficiaryId: null, paymentMethod: 'PIX',
    installments: preview.maxInstallments, endDate: null, firstDueDate: null, items: [RPG(), CHIRO()] });

  // 11. Avulso: 2 atendimentos sem contrato, 1 pago
  const diego = await patient('Diego Pires Cardoso', '2000-05-03', { street: 'Rua Frei Caneca', number: '569', cep: '01307001' });
  await launch(diego, null, 'rpg', ago(12));
  await pay(diego, null, '220.00', ago(12));
  await launch(diego, null, 'rpg', ago(5));

  // 12. Contrato com crédito e um avulso antigo em aberto (contas separadas)
  const larissa = await patient('Larissa Moreira Castro', '1993-01-11', { street: 'Rua Bela Cintra', number: '1600', cep: '01415001' });
  await launch(larissa, null, 'rpg', ago(60));
  c = await contract(larissa, ago(20));
  await pay(larissa, c.id, '668.00', ago(20));
  await launch(larissa, c.id, 'rpg', ago(18));
  await launch(larissa, c.id, 'rpg', ago(11));

  // 13. Cancelado com saldo devedor: 6 sessões, R$ 668,00 pagos, cancelado hoje
  const thiago = await patient('Thiago Ribeiro Lopes', '1981-08-20', { street: 'Rua Joaquim Floriano', number: '820', cep: '04534003' });
  c = await contract(thiago, ago(30));
  await pay(thiago, c.id, '668.00', ago(30));
  await launchEvery(thiago, c.id, 'rpg', ago(29), 6, 4);
  await ok('DELETE', `/api/contracts/${c.id}`);

  // 14. Vencido com crédito (R$ 334,00), para aplicar num contrato novo pela tela
  const patricia = await patient('Patrícia Souza Monteiro', '1974-04-07', { street: 'Alameda Santos', number: '1165', cep: '01419002' });
  const patriciaStart = ago(100);
  c = await contract(patricia, patriciaStart);
  await payOnDueDates(patricia, c.id, patriciaStart);
  await launchEvery(patricia, c.id, 'rpg', addDays(patriciaStart, 1), 10, 7);

  // 15. Crédito já aplicado: o antigo (R$ 334,00 de crédito) encerrado e o novo com o crédito; no
  //     novo, 4 sessões e uma desmarcação fora do prazo
  const ricardo = await patient('Ricardo Alves Freitas', '1969-09-29', { street: 'Rua Pedroso Alvarenga', number: '1046', cep: '04531004' });
  const ricardoStart = ago(130);
  c = await contract(ricardo, ricardoStart);
  await payOnDueDates(ricardo, c.id, ricardoStart);
  await launchEvery(ricardo, c.id, 'rpg', addDays(ricardoStart, 1), 10, 7);
  const renewed = await contract(ricardo, ago(30), { applyCredit: true });
  await pay(ricardo, renewed.id, renewed.firstInstallmentValue, ago(30));
  await launchEvery(ricardo, renewed.id, 'rpg', ago(29), 4, 7);
  await launch(ricardo, renewed.id, 'rpg', ago(3), 'CANCELED_LATE');

  // 16. Parcela não cobrada: terminou com 2 parcelas pagas e 6 sessões (crédito de R$ 334,00)
  const aline = await patient('Aline Cristina Duarte', '1991-12-19', { street: 'Rua Itapeva', number: '286', cep: '01332000' });
  const alineStart = ago(100);
  c = await contract(aline, alineStart);
  await payOnDueDates(aline, c.id, alineStart, 2);
  await launchEvery(aline, c.id, 'rpg', addDays(alineStart, 1), 6, 7);

  // 17. Vencido devendo (R$ 334,00): para quitar com um pagamento pela tela
  const marcos = await patient('Marcos Vinícius Pacheco', '1984-03-08', { street: 'Rua Tabapuã', number: '1123', cep: '04533013' });
  const marcosStart = ago(100);
  c = await contract(marcos, marcosStart);
  await payOnDueDates(marcos, c.id, marcosStart, 2);
  await launchEvery(marcos, c.id, 'rpg', addDays(marcosStart, 1), 10, 7);

  // 18. Só encerrado: terminou quitado (12 sessões, tudo pago)
  const renata = await patient('Renata Campos Vieira', '1996-06-01', { street: 'Rua Girassol', number: '310', cep: '05433000' });
  const renataStart = ago(110);
  c = await contract(renata, renataStart);
  await payOnDueDates(renata, c.id, renataStart);
  await launchEvery(renata, c.id, 'rpg', addDays(renataStart, 1), 12, 7);

  // 19. Sem conta: cadastrado, sem contrato nem atendimento (fora da lista do Financeiro)
  await patient('Eduardo Lima Fonseca', '1989-10-24', { street: 'Rua Harmonia', number: '77', cep: '05435000' });
}

// ---------- o fim: a conferência e os próximos passos ----------
const brl = (v) => `R$ ${Number(v).toFixed(2).replace('.', ',')}`;
const LAUNCHED_AT_SQL = "UPDATE consultation c JOIN provider p ON p.id = c.provider_id "
  + "SET c.launched_at = TIMESTAMP(c.occurred_at, MAKETIME(8 + (c.id % 10), (c.id * 7) % 60, 0)) "
  + `WHERE p.name IN (${PROVIDERS.map((provider) => `'${provider.name}'`).join(', ')});`;

async function printSummary() {
  const list = await ok('GET', '/api/billing/accounts');
  console.log(`\nLista do Financeiro (${list.length} linhas, na ordem da tela):`);
  for (const row of list) {
    console.log(`  ${row.patientName.padEnd(26)} ${row.status.padEnd(11)} saldo ${brl(row.balance).padStart(12)}`);
  }
  console.log('\nAs prestadoras (o primeiro acesso pede a troca da senha):');
  for (const provider of PROVIDERS) console.log(`  ${provider.email}`);
  console.log(`  senha provisória das duas: ${providerPassword}`);
  console.log('\nFalta o ajuste da data de lançamento (para os períodos do Dashboard). Rode no banco:');
  console.log('  na VPS (em ~/sublime-homolog; a senha é o MYSQL_PASSWORD do .env):');
  console.log(`    docker compose exec mysql mysql -u sublime -p sublime_db -e "${LAUNCHED_AT_SQL}"`);
  console.log('  no banco local:');
  console.log(`    docker exec mysql-dev mysql -uroot -proot sublime_db -e "${LAUNCHED_AT_SQL}"`);
}

// ---------- execução ----------
requireSafeTarget();
const login = await api('POST', '/api/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
if (login.status !== 200) fail(`O login do admin falhou (${login.status}). Confira o SEED_ADMIN_EMAIL e o SEED_ADMIN_PASSWORD.`);
token = login.body.token;
console.log(`Criando a massa em ${BASE} (hoje, no fuso da clínica: ${H})...`);
await requireNoSeedYet();
await loadCatalog();
await createProviders();
await seedCases();
await printSummary();
