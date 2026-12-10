// The shared French checker's test cases (course-i18n.js, CourseI18n.frChecker; TM-FR.md 7.2, turkish/FR.md 4.5 and
// 7.2), run by both courses' test.mjs through their own check(): what each course adds (the names with its letters,
// Aýna and Achgabat, Ayşe and Kadıköy) stays in its own test.mjs. Moved out of scripts/turkmen/test.mjs in FR-BUILD-1.
// No dependencies.

// [typed, accepted, verdict, note]: TM-FR.md 7.2
export const CHECKER = [
  ["Tu es étudiant?", "Tu es étudiant ?", "correct"], ["Tu es étudiant ?", "Tu es étudiant ?", "correct"],
  ["L'école", "L’école", "correct"], ["j ai", "j’ai", "correct"], ["jai", "j’ai", "wrong"],
  ["coeur", "cœur", "correct"], ["aout", "août", "correct"],
  ["Je suis étudiant", "Je suis un étudiant", "correct"], ["Le livre est sur table", "Le livre est sur la table", "correct"],
  ["Je vais à marché", "Je vais au marché", "correct"],
  ["J’achète un pain", "J’achète le pain", "wrong"], ["Je vois", "Je le vois", "wrong"],
  ["Es-tu étudiante ?", "Tu es étudiante ?", "correct"], ["Est-ce que tu es étudiante", "Tu es étudiante ?", "correct"],
  ["ecole", "école", "almost", "accents"],
  ["je sais pas", "je ne sais pas", "almost", "negation"], ["Merdan est fatiqué", "Merdan est fatigué", "almost", "typo"],
];

// [typed, accepted, verdict, why, mode]: articles count as one (le, la, l’; un, une), pronouns aren't articles,
// diacritics (a course's strict mode) don't touch French
export const ARTICLES = [
  ["Je vois la livre", "Je vois le livre", "correct", "le and la are one article"],
  ["Elle a une chat", "Elle a un chat", "correct", "un and une are one article"],
  ["J’achète du pain", "J’achète le pain", "wrong", "du for le is another article"],
  ["Je ne vois pas", "Je ne la vois pas", "wrong", "la after ne is a pronoun"],
  ["Prends", "Prends-le", "wrong", "le as the last word is a pronoun"],
  ["Il donne le livre à la fille", "Il donne livre à fille", "correct", "articles added"],
  ["Je bois bière", "Je bois de la bière", "correct", "de la is one article (partitive)"],
  ["Je bois du lait", "Je bois lait", "correct", "du added"],
  ["ecole", "école", "almost", "French accents are almost in every mode", "strict"],
  ["Vingt et un", "vingt-et-un", "correct", "hyphens are spaces"],
  ["Allez-vous bien ?", "Vous allez bien ?", "correct", "inversion"],
  ["A-t-il un livre", "Il a un livre.", "correct", "inversion with -t-"],
  ["S'il vient", "Si il vient", "correct", "s'il is si il"],
  ["l école", "L’école", "correct", "elision typed with a space"],
];

// a rejected answer is wrong with its feedback, also without its accents or its ne (steps 3 and 6)
export const REJECTS = [{ answer: "Je suis étudiante.", why: "Ici, il ou elle." }, { answer: "Il ne mange pas.", why: "Le présent, pas la négation." }];
// [typed, accepted, verdict, why (the reject's index), note]
export const REJECT_CASES = [
  ["je suis étudiante", "Il est étudiant.", "wrong", 0],
  ["je suis etudiante", "Il est étudiant.", "wrong", 0],
  ["il mange pas", "Il mange.", "wrong", 1],
  ["Il bot", "Il boit.", "wrong"],
  ["Il mang", "Il mange.", "almost", null, "typo"],
];

// est-ce que after a question word, spoken t’es and t’as (FR-QA-1)
export const QUESTIONS = [
  ["Où est-ce que tu es ?", "Où es-tu ?", "correct"], ["D’où est-ce que vous venez ?", "D’où venez-vous ?", "correct"],
  ["Quel temps est-ce qu’il fait ?", "Quel temps fait-il ?", "correct"], ["Qu’est-ce que tu manges ?", "Que manges-tu ?", "correct"],
  ["Chez qui est-ce qu’on va ?", "Chez qui on va ?", "correct"], ["Pourquoi est ce que tu pleures", "Pourquoi pleures-tu ?", "correct"],
  ["T’es où ?", "Tu es où ?", "correct"], ["t as un stylo", "Tu as un stylo ?", "correct"],
  ["Qu’est-ce que tu bois ?", "Qu’est-ce que vous buvez ?", "wrong"], ["Je t’aime", "Je t’aime.", "correct"],
];
// [text, its normalization]
export const NORMS = [
  ["Il m’a dit que c’est ce qu’il veut.", "il me a dit que ce est ce que il veut"],   // c’est ce que is not a question
  ["tu t’étais marié", "tu te étais marié"],                                             // the te of a reflexive stays
];

// a tense change is not a typo; tu t’étais is reflexive, not spoken (FR-QA-2)
export const TENSES = [
  ["Nous devons nous excuser.", "Nous devions nous excuser.", "wrong"], ["S’il ne pleut pas, nous irions au parc.", "S’il ne pleut pas, nous irons au parc.", "wrong"],
  ["Si seulement j’avais de l’argent, je voyageais.", "Si seulement j’avais de l’argent, je voyagerais.", "wrong"],
  ["Quand j’étais petit, je mangerais des bonbons.", "Quand j’étais petit, je mangeais des bonbons.", "wrong"],
  ["Vous deviez partir.", "Vous devez partir.", "wrong"],
  ["Si j’étais toi, je n’irai pas.", "Si j’étais toi, je n’irais pas.", "almost", "typo"],
  ["Il mangait du pain.", "Il mangeait du pain.", "almost", "typo"],
  ["J’ai appris que tu t’etais marie !", "J’ai appris que tu t’étais marié !", "almost", "accents"],
  ["Tu t’étais trompé.", "Tu t’étais trompé.", "correct"], ["T’etais où ?", "Tu étais où ?", "almost", "accents"],
  ["Tu t’es marié ?", "Tu t’es marié ?", "correct"], ["T’es où ?", "Tu es où ?", "correct"],
];

// [typed, accepted, verdict, note] cases through a course's check(answer, accept, reject, mode); assert is node:assert
export function checkCases(assert, check, cases, rejects = []) {
  for (const [typed, acc, want, note] of cases) {
    const r = check(typed, [acc], rejects);
    assert.equal(r.verdict, want, `“${typed}” for “${acc}”`);
    if (note) assert.equal(r.note, note, `“${typed}” for “${acc}”: note`);
  }
  return cases.length;
}
export function articleCases(assert, check) {
  for (const [typed, acc, want, why, mode] of ARTICLES) assert.equal(check(typed, [acc], [], mode).verdict, want, why);
  return ARTICLES.length;
}
export function rejectCases(assert, check) {
  for (const [typed, acc, want, k, note] of REJECT_CASES) {
    const r = check(typed, [acc], REJECTS);
    assert.equal(r.verdict, want, `“${typed}” for “${acc}”`);
    if (note) assert.equal(r.note, note, `“${typed}”: note`);
    if (k !== undefined && k !== null) assert.equal(r.why, REJECTS[k].why, `“${typed}”: the reject's feedback`);
  }
  return REJECT_CASES.length;
}
export function normCases(assert, norm) {
  for (const [s, want] of NORMS) assert.equal(norm(s), want, s);
  return NORMS.length;
}
// Every table above, through a course's check() and norm(s) (its French answers). Returns the number of cases.
export function runCases(assert, check, norm) {
  return checkCases(assert, check, CHECKER) + articleCases(assert, check) + rejectCases(assert, check) +
    checkCases(assert, check, QUESTIONS) + checkCases(assert, check, TENSES) + normCases(assert, norm);
}
