const assert = require('node:assert');
const { buildPaper, validate, buildPaperLegacy, partOf } = require('./pick');
// Pool shaped like the real approved Social Science bank (counts from the database, 19 Nov 2026).
const counts = { History: 416, Economics: 290, Geography: 263, 'Political Science': 241, 'Map Skills': 21 };
const pool = []; let n = 0;
for (const [part, c] of Object.entries(counts)) for (let i = 0; i < c; i++)
  pool.push({ id: 'q' + n++, chapterName: `${part}: Chapter ${i % 6}`, marks: [1, 2, 3, 5][i % 4], status: 'approved', hasFigure: false, figureBytes: 0 });
// Add traps: a rejected question, and two with an empty (0-byte) figure.
pool.push({ id: 'rej', chapterName: 'History: Chapter 1', marks: 3, status: 'rejected' },
          { id: 'blank1', chapterName: 'Geography: Chapter 1', marks: 3, status: 'approved', hasFigure: true, figureBytes: 0 },
          { id: 'blank2', chapterName: 'Geography: Chapter 2', marks: 5, status: 'approved', hasFigure: true, figureBytes: 0 });
const sections = [
  { title: 'Section A History', part: 'History', count: 6, orPairs: 3 },
  { title: 'Section B Geography', part: 'Geography', count: 6, orPairs: 3 },
  { title: 'Section C Political Science', part: 'Political Science', count: 6, orPairs: 3 },
  { title: 'Section D Economics', part: 'Economics', count: 6, orPairs: 3 },
];
assert.strictEqual(partOf('Political Science: Power Sharing'), 'Political Science');
let bad = 0, legacyBad = 0; const RUNS = 500;
for (let s = 1; s <= RUNS; s++) {
  const p = buildPaper(pool, sections, s);
  assert.deepStrictEqual(validate(p, pool), [], `seed ${s}`);
  assert.strictEqual(p.reduce((a, x) => a + x.items.length, 0), 24);
  if (validate(buildPaperLegacy(pool, sections, s), pool).length) legacyBad++;
}
console.log(`new generator: ${RUNS}/${RUNS} papers valid (0 mixed-part sections, 0 mismatched OR pairs, 0 empty-figure/rejected questions)`);
console.log(`legacy behaviour: ${legacyBad}/${RUNS} papers had at least one violation`);
assert.throws(() => buildPaper(pool, [{ title: 'x', part: 'Civics', count: 1, orPairs: 0 }]), /Not enough usable/);
console.log('missing-part case fails loudly: ok');
