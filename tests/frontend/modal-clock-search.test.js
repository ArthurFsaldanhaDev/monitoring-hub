const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const appSource = fs.readFileSync(path.join(__dirname, "../../public/app.js"), "utf8");

function getFunctionSource(name, nextName) {
  const start = appSource.indexOf("function " + name);
  const end = appSource.indexOf("\nfunction " + nextName, start);
  assert.ok(start >= 0 && end > start, name + " deve existir no renderer.");
  return appSource.slice(start, end);
}

const fabricationSource = getFunctionSource("getClockFabricationNumber", "createClockDetailCard");
const normalizeSource = getFunctionSource("normalizeModalSearchText", "clockMatchesModalSearch");
const matchesSource = getFunctionSource("clockMatchesModalSearch", "updateModalSearchControls");
const rowsSource = getFunctionSource("getModalRows", "createClockField");
const payloadSource = getFunctionSource("buildClockImagePayload", "buildClockImageExportSuccessMessage");

function searchContext({ clocks, filter = "all", searchTerm = "" }) {
  const state = {
    selectedCompanyId: "company-1",
    modalFilter: filter,
    modalSearchTerm: searchTerm,
  };
  const context = {
    state,
    String,
    getStatus: () => ({ clocks }),
  };
  vm.runInNewContext(fabricationSource + "\n" + normalizeSource + "\n" + matchesSource + "\n" + rowsSource, context);
  return context;
}

const clocks = [
  { name: "Portária São Paulo", code: "A-100", fabrication_number: "FAB-001", is_communicating: true },
  { name: "Recepção", code: "B-200", fabrication_number: "SERIE-ÁGUA", is_communicating: false },
  { name: "Almoxarifado", code: "C-300", fabrication_number: "FAB-003", is_communicating: true },
];

test("pesquisa no modal encontra nome, codigo e fabricacao sem distinguir caixa ou acento", () => {
  const context = searchContext({ clocks, searchTerm: "portaria" });
  assert.deepEqual(context.getModalRows().map((clock) => clock.code), ["A-100"]);

  context.state.modalSearchTerm = "b-200";
  assert.deepEqual(context.getModalRows().map((clock) => clock.name), ["Recepção"]);

  context.state.modalSearchTerm = "serie-agua";
  assert.deepEqual(context.getModalRows().map((clock) => clock.code), ["B-200"]);
});

test("pesquisa combina filtro de status sem mudar ordem e vazia preserva a lista", () => {
  const context = searchContext({ clocks, filter: "online", searchTerm: "fab" });
  assert.deepEqual(context.getModalRows().map((clock) => clock.code), ["A-100", "C-300"]);

  context.state.modalFilter = "offline";
  context.state.modalSearchTerm = "serie";
  assert.deepEqual(context.getModalRows().map((clock) => clock.code), ["B-200"]);

  context.state.modalSearchTerm = "";
  assert.deepEqual(context.getModalRows().map((clock) => clock.code), ["B-200"]);
});

test("pesquisa nao contamina payload de exportacao, que preserva apenas o filtro atual", () => {
  const calls = [];
  const context = {
    state: {
      companies: [{ id: "company-1", name: "Empresa sintetica", identifier: "00.000.000/0000-00" }],
      selectedCompanyId: "company-1",
      modalFilter: "offline",
      modalSearchTerm: "portaria",
    },
    getStatus: () => ({ active_clock_count: 2, updated_at: "hoje" }),
    getModalFilterLabel: () => "Sem comunicacao",
    getModalRows: (options) => {
      calls.push(options);
      return [{ name: "Relogio", code: "1", fabrication_number: "2", ip: "-", last_collection_brt: "-", is_communicating: false }];
    },
    getClockFabricationNumber: () => "2",
    String,
    Date,
  };
  vm.runInNewContext(payloadSource + "\nthis.payload = buildClockImagePayload('medium')", context);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].includeSearch, false);
  assert.equal(context.payload.layout, "medium");
  assert.equal(context.payload.filter.value, "offline");
});

test("renderer limpa a pesquisa no ciclo de vida, oferece limpar e trata Escape antes de fechar", () => {
  assert.match(appSource, /state\.modalSearchTerm = "";/);
  assert.match(appSource, /placeholder = "Pesquisar relógio\.\.\.";/);
  assert.match(appSource, /aria-label", "Limpar pesquisa de relógios"/);
  assert.match(appSource, /Nenhum relogio encontrado para esta pesquisa\./);
  assert.match(appSource, /clearModalSearch\(\{ focus: document\.activeElement === elements\.modalSearch \}\)/);
});
