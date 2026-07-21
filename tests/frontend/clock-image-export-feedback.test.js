const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const appSource = fs.readFileSync(path.join(__dirname, "../../public/app.js"), "utf8");
const functionSource = appSource.match(
  /function buildClockImageExportSuccessMessage\(pageCount\) \{[\s\S]*?\n\}/,
)?.[0];

const exportFunctionStart = appSource.indexOf("async function exportClockImage(layout)");
const exportFunctionEnd = appSource.indexOf("\nfunction createModalExportOption", exportFunctionStart);
const exportFunctionSource = appSource.slice(exportFunctionStart, exportFunctionEnd);

assert.ok(functionSource, "A funcao de feedback da exportacao deve existir no frontend.");
assert.ok(exportFunctionStart >= 0 && exportFunctionEnd > exportFunctionStart, "A funcao de exportacao deve existir no frontend.");

function buildMessage(pageCount) {
  return vm.runInNewContext(`${functionSource}; buildClockImageExportSuccessMessage(pageCount)`, { pageCount });
}

async function runExport(exportResult, layout = "normal") {
  const feedback = [];
  const payloads = [];
  const context = {
    closeModalExportMenu() {},
    hasClockImageExportBridge: () => true,
    buildClockImagePayload: (requestedLayout) => ({ layout: requestedLayout, clocks: [] }),
    buildClockImageExportSuccessMessage: buildMessage,
    setModalExportFeedback: (message, type = "") => feedback.push({ message, type }),
    window: {
      electronAPI: {
        exportClockImage: async (payload) => {
          payloads.push(payload);
          return exportResult;
        },
      },
    },
  };
  context.layout = layout;
  await vm.runInNewContext(`${exportFunctionSource}; exportClockImage(layout)`, context);
  return { feedback, payloads };
}

test("feedback usa singular para uma imagem", () => {
  assert.equal(buildMessage(1), "Imagem salva em Downloads.");
});

test("feedback usa plural e quantidade para varias imagens", () => {
  assert.equal(buildMessage(3), "3 imagens foram salvas em Downloads.");
});

test("renderer usa contrato files/pageCount e erro controlado", () => {
  assert.match(appSource, /Number\(result\.pageCount\)/);
  assert.match(appSource, /Array\.isArray\(result\.files\)/);
  assert.match(appSource, /Nao foi possivel concluir a exportacao das imagens\./);
});

test("menu oferece os layouts pequeno, medio e grande", () => {
  assert.match(appSource, /createModalExportOption\("Exportar imagem — Pequeno", "compact"\)/);
  assert.match(appSource, /createModalExportOption\("Exportar imagem — Médio", "medium"\)/);
  assert.match(appSource, /createModalExportOption\("Exportar imagem — Grande", "normal"\)/);
});

test("renderer encaminha o layout medio pelo contrato de exportacao", async () => {
  const { feedback, payloads } = await runExport({
    ok: true,
    files: ["parte-1.png", "parte-2.png"],
    pageCount: 2,
  }, "medium");
  assert.equal(payloads.length, 1);
  assert.equal(payloads[0].layout, "medium");
  assert.deepEqual(feedback.at(-1), { message: "2 imagens foram salvas em Downloads.", type: "success" });
});

test("renderer preserva mensagem segura retornada pelo IPC", async () => {
  const { feedback } = await runExport({ ok: false, error: "Falha segura controlada." });
  assert.deepEqual(feedback.at(-1), { message: "Falha segura controlada.", type: "error" });
});

test("renderer usa fallback seguro quando o IPC falha sem mensagem", async () => {
  const { feedback } = await runExport({ ok: false });
  assert.deepEqual(feedback.at(-1), { message: "Nao foi possivel concluir a exportacao das imagens.", type: "error" });
});
