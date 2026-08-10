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
const searchControlSource = getFunctionSource("updateModalSearchControls", "getInterfaceZoomDirectionFromWheel");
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

function createSearchControlContext() {
  let nextTimerId = 1;
  const timers = new Map();
  const toggles = [];
  const state = {
    modalSearchTerm: "",
    modalSearchExpanded: false,
    modalSearchCollapseTimer: null,
  };
  const elements = {
    modalSearchControl: { classList: { toggle: (...args) => toggles.push(args) } },
    modalSearchToggle: { setAttribute: () => {} },
    modalSearch: { value: "", tabIndex: -1, focusCount: 0, focus() { this.focusCount += 1; } },
    modalSearchClear: { classList: { toggle: () => {} }, tabIndex: -1 },
  };
  const context = {
    state,
    elements,
    String,
    renderModalCards: () => {},
    window: {
      setTimeout(callback, delay) {
        const id = nextTimerId;
        nextTimerId += 1;
        timers.set(id, { callback, delay });
        return id;
      },
      clearTimeout(id) {
        timers.delete(id);
      },
      requestAnimationFrame(callback) {
        callback();
      },
    },
  };
  vm.runInNewContext(searchControlSource, context);
  return { context, timers, toggles };
}

test("busca inicia recolhida, expande com foco e mantem no maximo um timer", () => {
  const { context, timers } = createSearchControlContext();
  assert.equal(context.state.modalSearchExpanded, false);

  context.setModalSearchExpanded(true, { focus: true });
  assert.equal(context.state.modalSearchExpanded, true);
  assert.equal(context.elements.modalSearch.focusCount, 1);
  assert.equal(timers.size, 1);
  assert.equal([...timers.values()][0].delay, 5000);

  context.noteModalSearchInteraction();
  assert.equal(timers.size, 1);
});

test("texto impede recolhimento, limpar reativa o timer e o timer recolhe", () => {
  const { context, timers } = createSearchControlContext();
  context.setModalSearchExpanded(true);
  context.setModalSearchTerm("portaria");
  assert.equal(timers.size, 0);

  context.clearModalSearch({ focus: true });
  assert.equal(context.state.modalSearchTerm, "");
  assert.equal(context.elements.modalSearch.focusCount, 1);
  assert.equal(timers.size, 1);

  [...timers.values()][0].callback();
  assert.equal(context.state.modalSearchExpanded, false);
  assert.equal(context.state.modalSearchCollapseTimer, null);
});

test("reset do ciclo de vida cancela timer, limpa termo e recolhe", () => {
  const { context, timers } = createSearchControlContext();
  context.setModalSearchExpanded(true);
  context.setModalSearchTerm("recepcao");
  context.resetModalSearch();

  assert.equal(context.state.modalSearchTerm, "");
  assert.equal(context.state.modalSearchExpanded, false);
  assert.equal(context.state.modalSearchCollapseTimer, null);
  assert.equal(timers.size, 0);
});

test("renderer agrupa busca antes de layout e exportacao, anima para a esquerda e preserva Escape", () => {
  assert.match(appSource, /modal-actions/);
  assert.match(appSource, /actions\.appendChild\(control\)/);
  assert.match(appSource, /actions\.appendChild\(button\)/);
  assert.match(appSource, /actions\.appendChild\(wrapper\)/);
  assert.match(appSource, /modal-clock-search-toggle/);
  assert.match(appSource, /aria-label", "Buscar relógios"/);
  assert.match(appSource, /title = "Buscar relógios"/);
  assert.match(appSource, /placeholder = "Buscar relógio\.\.\.";/);
  assert.match(appSource, /aria-label", "Limpar pesquisa de relógios"/);
  assert.match(appSource, /Nenhum relogio encontrado para esta pesquisa\./);
  assert.match(appSource, /resetModalSearch\(\);/);
  assert.match(appSource, /clearModalSearch\(\{ focus: document\.activeElement === elements\.modalSearch \}\)/);
  assert.match(appSource, /getModalRows\(\{ includeSearch: false \}\)/);
  assert.match(appSource, /setTimeout\([\s\S]*5000/);
  const stylesSource = fs.readFileSync(path.join(__dirname, "../../public/styles.css"), "utf8");
  assert.match(stylesSource, /\.modal-actions[\s\S]*margin-left: auto/);
  assert.match(stylesSource, /\.modal-clock-search-control[\s\S]*flex-direction: row-reverse/);
  assert.match(stylesSource, /\.modal-clock-search-control\.is-expanded[\s\S]*flex: 0 0 300px/);
  assert.match(stylesSource, /transform-origin: right center/);
  assert.match(stylesSource, /220ms cubic-bezier\(0\.22, 1, 0\.36, 1\)/);
});
