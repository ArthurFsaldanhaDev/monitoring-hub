const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const electronPackage = require("../../electron-app/package.json");
const electronPackageTemplate = require("../../electron-app/electron-package.json");
const iconPath = path.join(__dirname, "../../electron-app/assets/icon.ico");

test("empacotamento referencia o icone do aplicativo existente", () => {
  assert.ok(fs.existsSync(iconPath));
  assert.equal(electronPackage.build.win.icon, "assets/icon.ico");
  assert.equal(electronPackageTemplate.build.win.icon, "assets/icon.ico");
  assert.ok(electronPackage.build.files.includes("assets/**/*"));
  assert.ok(electronPackageTemplate.build.files.includes("assets/**/*"));
  assert.ok(electronPackage.build.asarUnpack.includes("assets/icon.ico"));
  assert.ok(electronPackageTemplate.build.asarUnpack.includes("assets/icon.ico"));
});
