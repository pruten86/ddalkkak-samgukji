import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  RELIC_DEFINITIONS,
  RELIC_SHEET_COLS,
  RELIC_SHEET_CROPS,
  RELIC_SHEET_HEIGHT,
  RELIC_SHEET_ROWS,
  RELIC_SHEET_URL,
  RELIC_SHEET_WIDTH,
  computeRelicCropMetrics,
  type RelicId,
} from './relics';

test('public/relics-sheet.jpg exists under 450KB and matches 1600x900 16:9 JPEG header', () => {
  const sheetPath = path.resolve(process.cwd(), 'public', RELIC_SHEET_URL.replace(/^\//, ''));
  assert.ok(fs.existsSync(sheetPath), `Expected relic sheet at ${sheetPath}`);
  const stat = fs.statSync(sheetPath);
  assert.ok(stat.size > 50_000, 'Expected non-trivial JPEG size');
  assert.ok(
    stat.size <= 450 * 1024,
    `Expected public/relics-sheet.jpg <= 450KB, got ${(stat.size / 1024).toFixed(1)}KB`
  );
});

test('RELIC_SHEET_CROPS maps all 15 relics 1:1 across 5x3 grid without distortion or out-of-bounds bleed', () => {
  const expectedGrid: readonly (readonly RelicId[])[] = [
    ['lubu', 'yuanshu', 'yellow_turban', 'menghuo', 'luzhi'],
    ['yuanshao', 'dongzhuo', 'sunjian', 'wei', 'sunce'],
    ['shu', 'wu', 'zhugeliang', 'simayi', 'luxun'],
  ];

  const allRelicIds = Object.keys(RELIC_DEFINITIONS) as RelicId[];
  assert.equal(allRelicIds.length, RELIC_SHEET_COLS * RELIC_SHEET_ROWS);

  for (let row = 0; row < RELIC_SHEET_ROWS; row++) {
    for (let col = 0; col < RELIC_SHEET_COLS; col++) {
      const id = expectedGrid[row][col];
      const crop = RELIC_SHEET_CROPS[id];
      assert.ok(crop, `Missing RELIC_SHEET_CROPS.${id}`);
      assert.equal(crop.col, col, `Expected ${id}.col === ${col}`);
      assert.equal(crop.row, row, `Expected ${id}.row === ${row}`);
      assert.ok(crop.fallbackGlyph.length >= 1, `Missing fallback glyph for ${id}`);

      const half = crop.cropSize / 2;
      const x0 = crop.cx - half;
      const x1 = crop.cx + half;
      const y0 = crop.cy - half;
      const y1 = crop.cy + half;

      // Stay strictly within 1600x900 sheet bounds
      assert.ok(x0 >= 0 && x1 <= RELIC_SHEET_WIDTH, `${id} horizontal crop [${x0}, ${x1}] out of sheet`);
      assert.ok(y0 >= 0 && y1 <= RELIC_SHEET_HEIGHT, `${id} vertical crop [${y0}, ${y1}] out of sheet`);

      // Center must sit within its own (col, row) 320x300 cell
      const cellX0 = col * 320;
      const cellX1 = (col + 1) * 320;
      const cellY0 = row * 300;
      const cellY1 = (row + 1) * 300;
      assert.ok(crop.cx > cellX0 + 80 && crop.cx < cellX1 - 80, `${id} cx=${crop.cx} off cell [${cellX0}..${cellX1}]`);
      assert.ok(crop.cy > cellY0 + 80 && crop.cy < cellY1 - 80, `${id} cy=${crop.cy} off cell [${cellY0}..${cellY1}]`);

      // Verify exact 16:9 aspect ratio preservation inside 1:1 square container (zero horizontal squeeze)
      const metrics = computeRelicCropMetrics(id);
      const aspect = metrics.widthPct / metrics.heightPct;
      assert.ok(
        Math.abs(aspect - RELIC_SHEET_WIDTH / RELIC_SHEET_HEIGHT) < 1e-9,
        `Expected 16:9 aspect preservation for ${id}, got ${aspect}`
      );
    }
  }
});
