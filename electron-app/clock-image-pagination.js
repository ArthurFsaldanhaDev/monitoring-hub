const path = require("path");

// Keep completed PNGs within the height proven reliable in common Windows viewers.
const CLOCK_IMAGE_MAX_FINAL_HEIGHT = 4000;
// Keep each compositor capture below the reliably painted height of hidden windows on Windows.
const CLOCK_IMAGE_TILE_HEIGHT = 512;

class ClockImageExportError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ClockImageExportError";
    this.code = code;
  }
}

async function paginateByMeasuredHeight(items, measurePage, maxHeight = CLOCK_IMAGE_MAX_FINAL_HEIGHT) {
  const source = Array.isArray(items) ? items : [];
  if (source.length === 0) {
    return [[]];
  }

  const pages = [];
  let start = 0;

  while (start < source.length) {
    let high = source.length;
    let bestEnd = start;
    let probeEnd = start + 1;

    // Grow using measured headroom so an oversized source is never rendered all at once.
    while (probeEnd <= source.length) {
      const height = Number(await measurePage(source.slice(start, probeEnd)));
      if (!Number.isFinite(height) || height > maxHeight) {
        high = probeEnd - 1;
        break;
      }

      bestEnd = probeEnd;
      if (probeEnd === source.length) break;

      const currentCount = probeEnd - start;
      const headroomRatio = Math.max(0.25, maxHeight / Math.max(1, height) - 1);
      const growth = Math.max(1, Math.min(24, Math.floor(currentCount * headroomRatio * 0.75)));
      probeEnd = Math.min(source.length, probeEnd + growth);
    }

    if (bestEnd === source.length) {
      pages.push(source.slice(start));
      break;
    }

    let low = bestEnd + 1;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      const height = Number(await measurePage(source.slice(start, middle)));
      if (Number.isFinite(height) && height <= maxHeight) {
        bestEnd = middle;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }

    if (bestEnd === start) {
      throw new ClockImageExportError(
        "CLOCK_IMAGE_CARD_TOO_TALL",
        `Um card excede a altura segura de ${maxHeight}px para exportacao.`,
      );
    }

    pages.push(source.slice(start, bestEnd));
    start = bestEnd;
  }

  return pages;
}

function createPageDescriptors(pages) {
  const pageCount = pages.length;
  return pages.map((clocks, index) => ({
    clocks,
    page: index + 1,
    pageCount,
    pageLabel: pageCount > 1 ? `Parte ${index + 1} de ${pageCount}` : "",
  }));
}

function buildPartFileNames(fileName, pageCount) {
  const count = Math.max(1, Number(pageCount) || 1);
  if (count === 1) {
    return [fileName];
  }

  const extension = path.extname(fileName);
  const baseName = path.basename(fileName, extension);
  const digits = Math.max(2, String(count).length);
  return Array.from({ length: count }, (_item, index) => (
    `${baseName}-parte-${String(index + 1).padStart(digits, "0")}-de-${String(count).padStart(digits, "0")}${extension}`
  ));
}

function getUniqueExportPaths(downloadsPath, fileName, pageCount, existsSync) {
  const extension = path.extname(fileName);
  const originalBaseName = path.basename(fileName, extension);
  let attempt = 1;

  while (true) {
    const candidateBaseName = attempt === 1 ? originalBaseName : `${originalBaseName} - ${attempt}`;
    const names = buildPartFileNames(`${candidateBaseName}${extension}`, pageCount);
    const paths = names.map((name) => path.join(downloadsPath, name));
    if (paths.every((candidate) => !existsSync(candidate))) {
      return paths;
    }
    attempt += 1;
  }
}

function validateCapturedImage(image) {
  if (!image || typeof image.isEmpty !== "function" || image.isEmpty()) {
    throw new ClockImageExportError("CLOCK_IMAGE_EMPTY", "A captura retornou uma imagem vazia.");
  }

  const size = typeof image.getSize === "function" ? image.getSize() : null;
  const width = Number(size?.width) || 0;
  const height = Number(size?.height) || 0;
  if (width <= 0 || height <= 0) {
    throw new ClockImageExportError("CLOCK_IMAGE_ZERO_SIZE", "A captura retornou dimensoes invalidas.");
  }

  const buffer = typeof image.toPNG === "function" ? image.toPNG() : null;
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ClockImageExportError("CLOCK_IMAGE_EMPTY_PNG", "A conversao da captura para PNG retornou dados vazios.");
  }

  return { buffer, width, height };
}

function buildTilePlan(contentHeight, tileHeight = CLOCK_IMAGE_TILE_HEIGHT) {
  const height = Math.max(0, Number(contentHeight) || 0);
  const safeTileHeight = Math.max(1, Number(tileHeight) || CLOCK_IMAGE_TILE_HEIGHT);
  const tiles = [];
  for (let targetY = 0; targetY < height; targetY += safeTileHeight) {
    tiles.push({
      targetY,
      height: Math.min(safeTileHeight, height - targetY),
    });
  }
  return tiles;
}

function copyBitmapTile({ source, target, width, sourceY = 0, targetY, rows }) {
  const rowBytes = width * 4;
  for (let row = 0; row < rows; row += 1) {
    const sourceStart = (sourceY + row) * rowBytes;
    const targetStart = (targetY + row) * rowBytes;
    source.copy(target, targetStart, sourceStart, sourceStart + rowBytes);
  }
}

function validateRenderedPageGeometry(geometry, expectedCardCount) {
  const errors = [];
  const cards = Array.isArray(geometry?.cards) ? geometry.cards : [];
  const tolerance = 2;

  if (cards.length !== expectedCardCount) errors.push("card-count-mismatch");
  for (const card of cards) {
    if (card.width <= 0 || card.height <= 0) errors.push(`invalid-card-${card.index}`);
    if (card.left < geometry.page.left - tolerance || card.right > geometry.page.right + tolerance) {
      errors.push(`lateral-card-${card.index}`);
    }
    if (card.bottom > geometry.surface.bottom + tolerance) errors.push(`outside-height-${card.index}`);
  }

  for (let index = 0; index < cards.length; index += 1) {
    for (let other = index + 1; other < cards.length; other += 1) {
      const first = cards[index];
      const second = cards[other];
      const overlaps = first.left < second.right - tolerance
        && first.right > second.left + tolerance
        && first.top < second.bottom - tolerance
        && first.bottom > second.top + tolerance;
      if (overlaps) errors.push(`overlap-${first.index}-${second.index}`);
    }
  }

  const rowTops = [...new Set(cards.map((card) => Math.round(card.top)))].sort((first, second) => first - second);
  const rowJumps = rowTops.slice(1).map((top, index) => top - rowTops[index]);
  if (rowJumps.length && Math.max(...rowJumps) - Math.min(...rowJumps) > 4) {
    errors.push("irregular-row-jump");
  }
  if (geometry?.header?.bottom > geometry?.grid?.top + tolerance) errors.push("header-grid-overlap");
  if (geometry?.scrollX !== 0 || geometry?.scrollY !== 0) errors.push("non-zero-scroll");

  if (errors.length) {
    throw new ClockImageExportError(
      "CLOCK_IMAGE_INVALID_GEOMETRY",
      `A geometria da pagina de exportacao e invalida: ${errors.join(", ")}.`,
    );
  }
  return { rowJumps };
}

async function runWithGuaranteedCleanup(operation, cleanup) {
  try {
    return await operation();
  } finally {
    await cleanup();
  }
}

async function runPageExportTransaction({ pages, filePaths, capturePage, writeFile, removeFile }) {
  if (!Array.isArray(pages) || pages.length !== filePaths.length) {
    throw new ClockImageExportError("CLOCK_IMAGE_INVALID_PLAN", "O plano de exportacao e invalido.");
  }

  const writtenPaths = [];
  const results = [];
  let pendingWritePath = "";

  try {
    for (let index = 0; index < pages.length; index += 1) {
      const captured = await capturePage(pages[index], index, pages.length);
      pendingWritePath = filePaths[index];
      await writeFile(filePaths[index], captured.buffer);
      writtenPaths.push(filePaths[index]);
      pendingWritePath = "";
      const { buffer, ...capturedMetadata } = captured;
      const clockCount = Array.isArray(pages[index]?.clocks)
        ? pages[index].clocks.length
        : pages[index].length;
      results.push({
        ...capturedMetadata,
        bytes: buffer.length,
        filePath: filePaths[index],
        clockCount,
      });
    }
    return results;
  } catch (error) {
    // Do not remove a colliding file created by another process between planning and write.
    const partialPath = pendingWritePath && error?.code !== "EEXIST" ? [pendingWritePath] : [];
    await Promise.allSettled([...writtenPaths, ...partialPath].map((filePath) => removeFile(filePath)));
    throw error;
  }
}

function createExportSuccessResult(results) {
  const files = results.map((result) => result.filePath);
  return {
    ok: true,
    files,
    pageCount: files.length,
    // Legacy fields remain available while renderers migrate to files/pageCount.
    filePath: files[0] || "",
    fileName: files[0] ? path.basename(files[0]) : "",
    width: results[0]?.width || 0,
    height: results[0]?.height || 0,
  };
}

module.exports = {
  CLOCK_IMAGE_MAX_FINAL_HEIGHT,
  CLOCK_IMAGE_TILE_HEIGHT,
  ClockImageExportError,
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
};
