const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const {
  CLOCK_IMAGE_MAX_FINAL_HEIGHT,
  CLOCK_IMAGE_TILE_HEIGHT,
  paginateByMeasuredHeight,
  createPageDescriptors,
  buildPartFileNames,
  getUniqueExportPaths,
  validateCapturedImage,
  buildTilePlan,
  copyBitmapTile,
  validateRenderedPageGeometry,
  runWithGuaranteedCleanup,
  runPageExportTransaction,
  createExportSuccessResult,
} = require("../../electron-app/clock-image-pagination");

function createClocks(count) {
  return Array.from({ length: count }, (_item, index) => ({ id: `CLOCK_${String(index + 1).padStart(4, "0")}` }));
}

function createLayoutMeasure(layout) {
  const metrics = {
    compact: { columns: 4, fixedHeight: 722, rowHeight: 264 },
    medium: { columns: 7, fixedHeight: 690, rowHeight: 270 },
    normal: { columns: 3, fixedHeight: 714, rowHeight: 616 },
  };
  const { columns, fixedHeight, rowHeight } = metrics[layout] || metrics.normal;
  return async (clocks) => fixedHeight + Math.ceil(clocks.length / columns) * rowHeight;
}

async function paginateCount(count, layout) {
  return paginateByMeasuredHeight(
    createClocks(count),
    createLayoutMeasure(layout),
    layout === "medium" ? 3666 : CLOCK_IMAGE_MAX_FINAL_HEIGHT,
  );
}

test("limite final conservador permanece em 4000 px e tiles em 512 px", () => {
  assert.equal(CLOCK_IMAGE_MAX_FINAL_HEIGHT, 4000);
  assert.equal(CLOCK_IMAGE_TILE_HEIGHT, 512);
});

test("layout normal pagina quantidades proximas e acima do limite medido", async () => {
  const cases = [
    [10, 1],
    [75, 5],
    [76, 6],
    [100, 7],
    [153, 11],
    [250, 17],
  ];

  for (const [count, expectedPages] of cases) {
    const pages = await paginateCount(count, "normal");
    assert.equal(pages.length, expectedPages, `${count} relogios`);
    assert.ok(pages.every((page) => page.length > 0));
    for (const page of pages) {
      assert.ok(await createLayoutMeasure("normal")(page) <= CLOCK_IMAGE_MAX_FINAL_HEIGHT);
    }
  }
});

test("layout compacto preserva escala e pagina 236 e 237 relogios", async () => {
  for (const count of [236, 237]) {
    const pages = await paginateCount(count, "compact");
    assert.equal(pages.length, 5, `${count} relogios compactos`);
    assert.ok(pages.every((page) => page.length > 0));
    for (const page of pages) {
      assert.ok(await createLayoutMeasure("compact")(page) <= CLOCK_IMAGE_MAX_FINAL_HEIGHT);
    }
  }
});

test("layout medio pagina 153 relogios com mais densidade que o normal", async () => {
  const mediumPages = await paginateCount(153, "medium");
  const compactPages = await paginateCount(153, "compact");
  const normalPages = await paginateCount(153, "normal");

  assert.equal(mediumPages.length, 2);
  assert.deepEqual(mediumPages.map((page) => page.length), [77, 76]);
  assert.ok(mediumPages.length < normalPages.length);
  assert.ok(mediumPages.length < compactPages.length);
  assert.ok(mediumPages.every((page) => page.length > 0));
  assert.deepEqual(
    mediumPages.flat().map((clock) => clock.id),
    createClocks(153).map((clock) => clock.id),
  );
  for (const page of mediumPages) {
    assert.ok(await createLayoutMeasure("medium")(page) <= 3666);
  }
});

test("card medio contem somente titulo, codigo, fabricacao e status", () => {
  const mainSource = fs.readFileSync(path.join(__dirname, "../../electron-app/main.js"), "utf8");
  const functionStart = mainSource.indexOf("function renderMediumExportClock(clock, index)");
  const functionEnd = mainSource.indexOf("\nfunction renderNormalExportClock", functionStart);
  const functionSource = mainSource.slice(functionStart, functionEnd);
  assert.ok(functionStart >= 0 && functionEnd > functionStart, "O renderer do layout medio deve existir.");

  const html = vm.runInNewContext(`${functionSource}; renderMediumExportClock(clock, 7)`, {
    clock: {
      name: "Relógio 001",
      code: "12345",
      fabricationNumber: "987654",
      ip: "10.0.0.1",
      lastCollectionBrt: "21/07/2026 10:00:00",
      isCommunicating: false,
      statusLabel: "Falha",
    },
    escapeHtml: (value) => String(value),
  });

  assert.match(html, /Relógio 001/);
  assert.match(html, /Código:<\/strong> 12345/);
  assert.match(html, /Fabricação:<\/strong> 987654/);
  assert.match(html, /Status:<\/span>[\s\S]*Falha/);
  assert.match(html, /title="Relógio 001"/);
  assert.match(html, /data-clock-index="7"/);
  assert.doesNotMatch(html, /10\.0\.0\.1|21\/07\/2026/);
});

test("layout medio usa sete colunas, titulo em duas linhas e teto de 3666 px", () => {
  const mainSource = fs.readFileSync(path.join(__dirname, "../../electron-app/main.js"), "utf8");

  assert.match(mainSource, /CLOCK_IMAGE_MEDIUM_MAX_FINAL_HEIGHT = 3666/);
  assert.match(mainSource, /grid-template-columns: repeat\(7, minmax\(0, 1fr\)\)/);
  assert.match(mainSource, /-webkit-line-clamp: 2/);
  assert.match(mainSource, /normalizedPayload\.layout === "medium"/);
  assert.match(mainSource, /\.medium-details \{[\s\S]*flex-wrap: nowrap;[\s\S]*font-size: 13px;/);
});

test("paginacao preserva ordem sem duplicar ou omitir cards", async () => {
  const clocks = createClocks(153);
  const pages = await paginateByMeasuredHeight(clocks, createLayoutMeasure("normal"));
  const exportedIds = pages.flat().map((clock) => clock.id);

  assert.deepEqual(exportedIds, clocks.map((clock) => clock.id));
  assert.equal(new Set(exportedIds).size, clocks.length);
});

test("cards de alturas variaveis permanecem inteiros", async () => {
  const clocks = createClocks(12).map((clock, index) => ({ ...clock, height: 180 + (index % 4) * 70 }));
  const measure = async (page) => 500 + page.reduce((total, clock) => total + clock.height, 0);
  const pages = await paginateByMeasuredHeight(clocks, measure, 1800);

  assert.deepEqual(pages.flat(), clocks);
  assert.ok(pages.every((page) => page.every((clock) => clocks.includes(clock))));
  assert.ok(await Promise.all(pages.map(measure)).then((heights) => heights.every((height) => height <= 1800)));
});

test("pagina rejeita um unico card que excede o limite seguro", async () => {
  await assert.rejects(
    paginateByMeasuredHeight(createClocks(1), async () => 4001),
    { code: "CLOCK_IMAGE_CARD_TOO_TALL" },
  );
});

test("cada parte recebe cabecalho logico e identificacao da pagina", async () => {
  const pages = await paginateCount(153, "normal");
  const descriptors = createPageDescriptors(pages);

  assert.deepEqual(descriptors.map((page) => page.pageLabel), [
    "Parte 1 de 11", "Parte 2 de 11", "Parte 3 de 11", "Parte 4 de 11",
    "Parte 5 de 11", "Parte 6 de 11", "Parte 7 de 11", "Parte 8 de 11",
    "Parte 9 de 11", "Parte 10 de 11", "Parte 11 de 11",
  ]);
  assert.ok(descriptors.every((page) => page.pageCount === 11 && page.clocks.length > 0));

  const mainSource = fs.readFileSync(path.join(__dirname, "../../electron-app/main.js"), "utf8");
  assert.match(mainSource, /buildClockImageHtml\(\{ \.\.\.normalizedPayload, clocks \}, pageLabel\)/);
  assert.match(mainSource, /<header class="export-header">[\s\S]*payload\.company\.name[\s\S]*activeClockCount[\s\S]*updatedAt/);
});

test("nomes de partes usam digitos consistentes e preservam nome unico", () => {
  assert.deepEqual(buildPartFileNames("exportacao.png", 1), ["exportacao.png"]);
  assert.deepEqual(buildPartFileNames("exportacao.png", 3), [
    "exportacao-parte-01-de-03.png",
    "exportacao-parte-02-de-03.png",
    "exportacao-parte-03-de-03.png",
  ]);

  const occupied = new Set([path.join("Downloads", "exportacao-parte-01-de-03.png")]);
  const paths = getUniqueExportPaths("Downloads", "exportacao.png", 3, (candidate) => occupied.has(candidate));
  assert.deepEqual(paths.map((candidate) => path.basename(candidate)), [
    "exportacao - 2-parte-01-de-03.png",
    "exportacao - 2-parte-02-de-03.png",
    "exportacao - 2-parte-03-de-03.png",
  ]);
});

test("captura rejeita NativeImage vazio, dimensao zero e PNG vazio", () => {
  assert.throws(() => validateCapturedImage({ isEmpty: () => true }), { code: "CLOCK_IMAGE_EMPTY" });
  assert.throws(() => validateCapturedImage({
    isEmpty: () => false,
    getSize: () => ({ width: 0, height: 0 }),
  }), { code: "CLOCK_IMAGE_ZERO_SIZE" });
  assert.throws(() => validateCapturedImage({
    isEmpty: () => false,
    getSize: () => ({ width: 3840, height: 1200 }),
    toPNG: () => Buffer.alloc(0),
  }), { code: "CLOCK_IMAGE_EMPTY_PNG" });
});

test("captura valida retorna buffer PNG e dimensoes", () => {
  const png = Buffer.from("synthetic-png");
  const result = validateCapturedImage({
    isEmpty: () => false,
    getSize: () => ({ width: 3840, height: 3998 }),
    toPNG: () => png,
  });
  assert.deepEqual(result, { buffer: png, width: 3840, height: 3998 });
});

test("plano de tiles cobre a imagem inteira sem lacunas", () => {
  assert.deepEqual(buildTilePlan(5642), [
    { targetY: 0, height: 512 },
    { targetY: 512, height: 512 },
    { targetY: 1024, height: 512 },
    { targetY: 1536, height: 512 },
    { targetY: 2048, height: 512 },
    { targetY: 2560, height: 512 },
    { targetY: 3072, height: 512 },
    { targetY: 3584, height: 512 },
    { targetY: 4096, height: 512 },
    { targetY: 4608, height: 512 },
    { targetY: 5120, height: 512 },
    { targetY: 5632, height: 10 },
  ]);
});

test("composicao de bitmap copia todos os pixels na ordem vertical", () => {
  const width = 2;
  const target = Buffer.alloc(width * 4 * 4);
  const first = Buffer.alloc(width * 2 * 4, 0x11);
  const second = Buffer.alloc(width * 2 * 4, 0x22);

  copyBitmapTile({ source: first, target, width, targetY: 0, rows: 2 });
  copyBitmapTile({ source: second, target, width, targetY: 2, rows: 2 });

  assert.deepEqual(target.subarray(0, width * 2 * 4), first);
  assert.deepEqual(target.subarray(width * 2 * 4), second);
});

test("geometria valida confirma cards regulares sem sobreposicao", () => {
  const geometry = {
    surface: { bottom: 800 },
    page: { left: 0, right: 600 },
    header: { bottom: 100 },
    grid: { top: 100 },
    scrollX: 0,
    scrollY: 0,
    cards: [
      { index: 0, left: 10, right: 190, top: 120, bottom: 300, width: 180, height: 180 },
      { index: 1, left: 210, right: 390, top: 120, bottom: 300, width: 180, height: 180 },
      { index: 2, left: 10, right: 190, top: 320, bottom: 500, width: 180, height: 180 },
      { index: 3, left: 210, right: 390, top: 320, bottom: 500, width: 180, height: 180 },
    ],
  };
  assert.deepEqual(validateRenderedPageGeometry(geometry, 4), { rowJumps: [200] });
});

test("geometria rejeita card ausente, sobreposto e salto irregular", () => {
  const geometry = {
    surface: { bottom: 900 },
    page: { left: 0, right: 600 },
    header: { bottom: 130 },
    grid: { top: 100 },
    scrollX: 0,
    scrollY: 0,
    cards: [
      { index: 0, left: 10, right: 250, top: 120, bottom: 300, width: 240, height: 180 },
      { index: 1, left: 200, right: 390, top: 120, bottom: 300, width: 190, height: 180 },
      { index: 2, left: 10, right: 190, top: 500, bottom: 680, width: 180, height: 180 },
    ],
  };
  assert.throws(() => validateRenderedPageGeometry(geometry, 4), { code: "CLOCK_IMAGE_INVALID_GEOMETRY" });
});

test("cleanup garantido fecha recurso em sucesso e erro", async () => {
  let successClosed = false;
  const value = await runWithGuaranteedCleanup(async () => "ok", async () => { successClosed = true; });
  assert.equal(value, "ok");
  assert.equal(successClosed, true);

  let errorClosed = false;
  await assert.rejects(
    runWithGuaranteedCleanup(async () => { throw new Error("synthetic-error"); }, async () => { errorClosed = true; }),
    /synthetic-error/,
  );
  assert.equal(errorClosed, true);

  const mainSource = fs.readFileSync(path.join(__dirname, "../../electron-app/main.js"), "utf8");
  assert.match(mainSource, /async function capturePage\(pageDescriptor\)[\s\S]*const pageWindow = createExportWindow\(\)/);
  assert.match(mainSource, /if \(!pageWindow\.isDestroyed\(\)\) pageWindow\.destroy\(\)/);
});

test("falha intermediaria remove todas as partes ja gravadas", async () => {
  const written = [];
  const removed = [];
  const pages = createPageDescriptors([[{ id: "A" }], [{ id: "B" }], [{ id: "C" }]]);

  await assert.rejects(runPageExportTransaction({
    pages,
    filePaths: ["part-1.png", "part-2.png", "part-3.png"],
    capturePage: async (_page, index) => {
      if (index === 1) {
        throw new Error("synthetic-capture-failure");
      }
      return { buffer: Buffer.from("png"), width: 3840, height: 1200 };
    },
    writeFile: async (filePath) => written.push(filePath),
    removeFile: async (filePath) => removed.push(filePath),
  }), /synthetic-capture-failure/);

  assert.deepEqual(written, ["part-1.png"]);
  assert.deepEqual(removed, ["part-1.png"]);
});

test("falha de gravacao remove tambem o arquivo parcial da parte atual", async () => {
  const removed = [];
  const pages = createPageDescriptors([[{ id: "A" }], [{ id: "B" }]]);

  await assert.rejects(runPageExportTransaction({
    pages,
    filePaths: ["part-1.png", "part-2.png"],
    capturePage: async () => ({ buffer: Buffer.from("png"), width: 3840, height: 1200 }),
    writeFile: async (filePath) => {
      if (filePath === "part-2.png") {
        throw new Error("synthetic-write-failure");
      }
    },
    removeFile: async (filePath) => removed.push(filePath),
  }), /synthetic-write-failure/);

  assert.deepEqual(removed, ["part-1.png", "part-2.png"]);
});

test("contrato IPC retorna files e pageCount com campos legados", () => {
  const single = createExportSuccessResult([
    { filePath: "C:\\Downloads\\single.png", width: 3840, height: 3178 },
  ]);
  const result = createExportSuccessResult([
    { filePath: "C:\\Downloads\\part-1.png", width: 3840, height: 14000 },
    { filePath: "C:\\Downloads\\part-2.png", width: 3840, height: 8000 },
  ]);

  assert.deepEqual(single.files, ["C:\\Downloads\\single.png"]);
  assert.equal(single.pageCount, 1);
  assert.equal(result.ok, true);
  assert.equal(result.pageCount, 2);
  assert.equal(result.files.length, 2);
  assert.equal(result.filePath, result.files[0]);
  assert.equal(result.fileName, "part-1.png");
});
