import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkId, renderOne } from './render.mjs';

for (const [id, ms, x, y] of [['fire/torch', 1000, 16, 40], ['impacts/spark-hit', 500, 26, 30]]) {
  test(id + ' preserves timing and mirrors the pivot', async (t) => {
    const out = mkdtempSync(join(tmpdir(), 'vfx-export-'));
    t.after(() => rmSync(out, { recursive: true, force: true }));
    for (const flip of [false, true]) {
      await renderOne(id, { out, flip });
      const { frames, meta: { pixelvfx } } = JSON.parse(readFileSync(join(out, 'sheet.json')));
      assert.deepEqual(pixelvfx.pivot, { x: flip ? frames[0].frame.w - 1 - x : x, y });
      let elapsed = 0;
      frames.forEach(({ duration }, i) => {
        elapsed += duration;
        assert.ok(Math.abs(elapsed - (i + 1) * 1000 / pixelvfx.fps) <= 0.5);
      });
      assert.equal(elapsed, ms);
    }
  });
}
test('scaffold names stay in one category', () => {
  for (const id of ['../test', 'a/../../b', "a/b'", '/test']) assert.throws(() => checkId(id));
});
