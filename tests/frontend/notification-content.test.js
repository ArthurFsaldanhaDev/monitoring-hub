const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const appSource = fs.readFileSync(path.join(__dirname, "../../public/app.js"), "utf8");
const shortNameFunctionSource = appSource.match(
  /function shortenNotificationCompanyName\(companyName, maxLength = 20\) \{[\s\S]*?\n\}/,
)?.[0];
const functionSource = appSource.match(
  /function buildLongOfflineClocksNotification\(companyName, offlineCount, thresholdDays\) \{[\s\S]*?\n\}/,
)?.[0];

assert.ok(shortNameFunctionSource, "A funcao de nome curto deve existir no frontend.");
assert.ok(functionSource, "A funcao de conteudo da notificacao deve existir no frontend.");

function buildContent(companyName, offlineCount, thresholdDays = 3) {
  // Avalia somente as funcoes puras para evitar inicializar o DOM do aplicativo nos testes Node.
  return vm.runInNewContext(
    `${shortNameFunctionSource}; ${functionSource}; buildLongOfflineClocksNotification(companyName, offlineCount, thresholdDays)`,
    { companyName, offlineCount, thresholdDays },
  );
}

test("notificacao usa empresa como titulo e texto singular", () => {
  const content = buildContent("EMPRESA SINTETICA", 1);

  assert.equal(content.title, "EMPRESA SINTETICA");
  assert.equal(content.fullTitle, "EMPRESA SINTETICA");
  assert.equal(content.body, "1 relógio há mais de 3 dias sem comunicação");
});

test("notificacao usa quantidade plural sem identificadores de relogio", () => {
  const content = buildContent("EMPRESA SINTETICA", 39);

  assert.equal(content.title, "EMPRESA SINTETICA");
  assert.equal(content.body, "39 relógios há mais de 3 dias sem comunicação");
  assert.doesNotMatch(`${content.title} ${content.body}`, /c[oó]digo|ip|fabrica|serial|relogio[_ -]?123/i);
});

test("nome curto preserva palavras e mantem nome completo separado", () => {
  const content = buildContent("  COOPERBEM   COOP DE BENEFICIAMENTO  ", 3);

  assert.equal(content.title, "COOPERBEM COOP");
  assert.equal(content.fullTitle, "COOPERBEM COOP DE BENEFICIAMENTO");
  assert.ok(content.title.length <= 20);
  assert.doesNotMatch(content.title, /\s(?:D[AEOS]|E)$/i);
});

test("nome abaixo do limite permanece intacto e limite textual e dinamico", () => {
  const content = buildContent("ETILUX IMPORTAÇÃO", 2, 4);

  assert.equal(content.title, "ETILUX IMPORTAÇÃO");
  assert.equal(content.body, "2 relógios há mais de 4 dias sem comunicação");
});

test("renderer preserva nome completo no tooltip e nos rotulos acessiveis", () => {
  assert.match(appSource, /title\.title = fullCompanyName;/);
  assert.match(appSource, /title\.setAttribute\("aria-label", fullCompanyName\);/);
  assert.match(appSource, /Abrir relógios sem comunicação de \$\{fullCompanyName\}/);
});
