const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  INTERFACE_ZOOM_FACTORS,
  DEFAULT_INTERFACE_ZOOM_FACTOR,
  getNextInterfaceZoomFactor,
} = require("../../electron-app/interface-zoom");

const mainSource = fs.readFileSync(path.join(__dirname, "../../electron-app/main.js"), "utf8");
const preloadSource = fs.readFileSync(path.join(__dirname, "../../electron-app/preload.js"), "utf8");
const appSource = fs.readFileSync(path.join(__dirname, "../../public/app.js"), "utf8");
const electronPackage = require("../../electron-app/package.json");
const electronPackageTemplate = require("../../electron-app/electron-package.json");

function getRendererFunction(name, nextName) {
  const start = appSource.indexOf("function " + name);
  const end = appSource.indexOf("\nfunction " + nextName, start);
  assert.ok(start >= 0 && end > start, name + " deve existir no renderer.");
  return appSource.slice(start, end);
}

const wheelSource = getRendererFunction("getInterfaceZoomDirectionFromWheel", "isInterfaceZoomResetShortcut");
const shortcutSource = getRendererFunction("isInterfaceZoomResetShortcut", "setupModalSearchControl");

function rendererZoomHelpers() {
  const context = {};
  require("node:vm").runInNewContext(wheelSource + "\n" + shortcutSource, context);
  return context;
}

test("zoom usa niveis discretos com minimo, maximo e 100% exatos", () => {
  assert.deepEqual(INTERFACE_ZOOM_FACTORS, [
    0.75, 0.85, 0.95, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.75,
  ]);
  assert.equal(DEFAULT_INTERFACE_ZOOM_FACTOR, 1);
  assert.equal(getNextInterfaceZoomFactor(1, "in"), 1.1);
  assert.equal(getNextInterfaceZoomFactor(1, "out"), 0.95);
  assert.equal(getNextInterfaceZoomFactor(0.75, "out"), 0.75);
  assert.equal(getNextInterfaceZoomFactor(1.75, "in"), 1.75);
});

test("zoom retorna a 100% por uma sequencia previsivel", () => {
  assert.equal(getNextInterfaceZoomFactor(0.95, "in"), 1);
  assert.equal(getNextInterfaceZoomFactor(1.1, "out"), 1);
  assert.equal(getNextInterfaceZoomFactor(1.33, "in"), 1.1);
});

test("renderer usa Ctrl + wheel uma vez e Ctrl + 0 como reset", () => {
  const { getInterfaceZoomDirectionFromWheel, isInterfaceZoomResetShortcut } = rendererZoomHelpers();
  assert.equal(getInterfaceZoomDirectionFromWheel({ ctrlKey: true, deltaY: -1 }), "in");
  assert.equal(getInterfaceZoomDirectionFromWheel({ ctrlKey: true, deltaY: 1 }), "out");
  assert.equal(getInterfaceZoomDirectionFromWheel({ ctrlKey: false, deltaY: -1 }), null);
  assert.equal(getInterfaceZoomDirectionFromWheel({ ctrlKey: true, deltaY: 0 }), null);
  assert.equal(isInterfaceZoomResetShortcut({ ctrlKey: true, key: "0" }), true);
  assert.equal(isInterfaceZoomResetShortcut({ ctrlKey: true, altKey: true, key: "0" }), false);
});

test("IPC do zoom limita o controle a janela principal e preload expoe somente acoes restritas", () => {
  assert.match(mainSource, /function isMainWindowSender\(event\)/);
  assert.match(mainSource, /ipcMain\.handle\("interface-zoom:step"/);
  assert.match(mainSource, /ipcMain\.handle\("interface-zoom:reset"/);
  assert.match(mainSource, /mainWindow\.webContents\.setZoomFactor/);
  assert.match(preloadSource, /stepInterfaceZoom: \(direction\) => ipcRenderer\.invoke/);
  assert.match(preloadSource, /resetInterfaceZoom: \(\) => ipcRenderer\.invoke\("interface-zoom:reset"\)/);
  assert.doesNotMatch(preloadSource, /send:\s*\(/);
  assert.doesNotMatch(preloadSource, /invoke:\s*\(/);
});

test("empacotamento inclui o modulo permanente de zoom", () => {
  assert.ok(electronPackage.build.files.includes("interface-zoom.js"));
  assert.ok(electronPackageTemplate.build.files.includes("interface-zoom.js"));
});
