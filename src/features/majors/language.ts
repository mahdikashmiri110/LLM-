import type { Language } from "./config";

// Letters used in Kazakh but not in Russian. Any of them in Cyrillic text
// means Kazakh; Cyrillic text without them is treated as Russian.
const KAZAKH_ONLY = /[әғқңөұүһіӘҒҚҢӨҰҮҺІ]/g;
const CYRILLIC = /[Ѐ-ӿ]/g;
const LATIN = /[A-Za-z]/g;

/**
 * Cheap script-based language guess for en/ru/kk — enough to pick the
 * full-text config and the answer language. Not a general language
 * detector: returns null when there are no letters to judge by. Very short
 * Kazakh text without Kazakh-only letters reads as Russian, which only
 * affects keyword stemming (vector search is cross-lingual anyway).
 */
export function detectLanguage(text: string): Language | null {
  const cyrillic = text.match(CYRILLIC)?.length ?? 0;
  const latin = text.match(LATIN)?.length ?? 0;
  if (cyrillic === 0 && latin === 0) return null;
  if (latin > cyrillic) return "en";
  const kazakh = text.match(KAZAKH_ONLY)?.length ?? 0;
  return kazakh > 0 ? "kk" : "ru";
}
