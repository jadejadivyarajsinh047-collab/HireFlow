// Pure logic for building and scoring aptitude papers (no database access, unit-tested).

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** bank: [{_id, section}], sectionConfig: [{section, count}] -> ordered array of question ids (grouped by section). */
export function pickQuestions(bank, sectionConfig, rng = Math.random) {
  const picked = [];
  for (const { section, count } of sectionConfig) {
    const pool = bank.filter((q) => q.section === section);
    if (pool.length < count) {
      throw Object.assign(new Error(`The ${section} section needs ${count} questions but only ${pool.length} exist in the question bank`), { shortage: true, section });
    }
    picked.push(...shuffle(pool, rng).slice(0, count).map((q) => q._id));
  }
  return picked;
}

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * questions: [{_id, section, correctIndex}]
 * answers:   [{question, selected}]   (selected may be null/undefined = skipped)
 */
export function scoreAttempt({ questions, answers, marksPerQuestion = 1, negativeMarking = 0, cutoffPercent = 40 }) {
  const chosen = new Map(answers.map((a) => [String(a.question), a.selected]));
  const sections = {};
  let correct = 0; let wrong = 0; let unanswered = 0; let score = 0;

  for (const q of questions) {
    const s = (sections[q.section] ||= { correct: 0, wrong: 0, unanswered: 0, score: 0, max: 0 });
    s.max += marksPerQuestion;
    const sel = chosen.get(String(q._id));
    if (sel === undefined || sel === null) { unanswered++; s.unanswered++; continue; }
    if (sel === q.correctIndex) { correct++; s.correct++; s.score += marksPerQuestion; score += marksPerQuestion; }
    else { wrong++; s.wrong++; s.score -= negativeMarking; score -= negativeMarking; }
  }
  for (const s of Object.values(sections)) { s.score = round2(s.score); s.max = round2(s.max); }

  const maxScore = round2(questions.length * marksPerQuestion);
  score = round2(Math.max(0, score));
  const percent = maxScore ? round2((score / maxScore) * 100) : 0;
  return { score, maxScore, percent, correct, wrong, unanswered, passed: percent >= cutoffPercent, sections };
}
