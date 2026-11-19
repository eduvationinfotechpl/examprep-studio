// Reference implementation of the section/OR picking rules (NOT yet wired into the app repo).
// part is derived from the chapter-name prefix: "History: Rise of Nationalism" -> "History".
const partOf = (chapterName) => (chapterName.includes(':') ? chapterName.split(':')[0].trim() : chapterName.trim());

// A question is usable only if it is approved and its figure (if any) is a non-empty file.
const usable = (q) => q.status === 'approved' && !(q.hasFigure && q.figureBytes === 0);

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

// sections: [{ title, part, count, orPairs }]  (orPairs = how many of the `count` items have an OR alternative)
// pool: [{ id, chapterName, marks, status, hasFigure, figureBytes }]
function buildPaper(pool, sections, seed = 1) {
  const rand = rng(seed);
  const used = new Set();
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const out = [];
  for (const sec of sections) {
    // 1) only this section's part, 2) only usable, 3) never reuse a question
    const cand = shuffle(pool.filter((q) => !used.has(q.id) && usable(q) && partOf(q.chapterName) === sec.part));
    const items = [];
    for (let i = 0; i < sec.count; i++) {
      const main = cand.find((q) => !used.has(q.id));
      if (!main) throw new Error(`Not enough usable ${sec.part} questions for "${sec.title}"`);
      used.add(main.id);
      const item = { main };
      if (i < sec.orPairs) {
        // OR partner: same part AND same marks as the main question
        const alt = cand.find((q) => !used.has(q.id) && q.marks === main.marks);
        if (!alt) throw new Error(`No same-part, same-marks OR partner in ${sec.part} for ${main.id}`);
        used.add(alt.id);
        item.or = alt;
      }
      items.push(item);
    }
    out.push({ title: sec.title, part: sec.part, items });
  }
  return out;
}

// Invariants a generated paper must satisfy.
function validate(paper, pool) {
  const errors = []; const seen = new Set(); const byId = new Map(pool.map((q) => [q.id, q]));
  for (const sec of paper) for (const it of sec.items) for (const q of [it.main, it.or].filter(Boolean)) {
    if (partOf(q.chapterName) !== sec.part) errors.push(`${q.id}: ${partOf(q.chapterName)} question in ${sec.part} section`);
    if (!usable(byId.get(q.id))) errors.push(`${q.id}: unusable (rejected or empty figure)`);
    if (seen.has(q.id)) errors.push(`${q.id}: used twice`); seen.add(q.id);
    if (it.or && it.or.marks !== it.main.marks) errors.push(`${it.main.id}: OR partner marks differ`);
  }
  return errors;
}

// The old behaviour, for comparison: ignores subject part and picks OR partners blindly.
function buildPaperLegacy(pool, sections, seed = 1) {
  const rand = rng(seed); const used = new Set(); const cand = pool.filter(usable).sort(() => rand() - 0.5);
  return sections.map((sec) => ({ title: sec.title, part: sec.part, items: Array.from({ length: sec.count }, (_, i) => {
    const m = cand.find((q) => !used.has(q.id)); used.add(m.id); const it = { main: m };
    if (i < sec.orPairs) { const a = cand.find((q) => !used.has(q.id)); used.add(a.id); it.or = a; } return it; }) }));
}

module.exports = { partOf, usable, buildPaper, validate, buildPaperLegacy };
