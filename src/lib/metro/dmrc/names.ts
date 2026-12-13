import "server-only";

/**
 * Our line ids for DMRC's line codes. DMRC names its lines "Line 1".."Line 11"
 * and splits Blue, Pink and Magenta into separate entries, which we keep apart too.
 */
export const LINE_ID_BY_DMRC_CODE: Record<string, string> = {
  LN1: "red",
  LN2: "yellow",
  LN3: "blue",
  LN4: "blue-vaishali",
  LN5: "green",
  LN6: "violet",
  LN7: "pink",
  LN7EXTN: "pink-extension",
  LN8: "magenta",
  LN8EXTN: "magenta-extension",
  LN9: "grey",
  LN10: "airport-express",
  LN11: "rapid-metro",
};

/** Kept in capitals when title-casing DMRC's all-caps station names. */
const ACRONYMS = new Set([
  "AIIMS", "INA", "ITO", "IIT", "ESI", "IFFCO", "NHPC", "NSIC", "DLF", "JLN", "MG", "IGI",
  "GTB", "NIT", "ISBT", "DDU", "IP", "NCC", "GNIDA", "CCS", "NSUT", "MIA",
]);
const ROMAN = /^(I|II|III|IV|V|VI|VII|VIII|IX|X)$/;
const SMALL_WORDS = new Set(["of", "and", "the", "on", "in"]);

function titleWord(word: string, index: number): string {
  if (!/[A-Za-z]/.test(word)) return word;
  const letters = word.replace(/[^A-Za-z]/g, "");
  // Mixed case is already intentional.
  if (letters !== letters.toUpperCase()) return word;
  if (ACRONYMS.has(letters) || ROMAN.test(letters) || /^([A-Z]\.)+[A-Z]?\.?$/.test(word)) return word;
  if (/^\d/.test(word)) return word;
  // Initials glued to a word: "R.K.PURAM" → "R.K. Puram"
  const glued = /^((?:[A-Z]\.)+)([A-Z]{2,}.*)$/.exec(word);
  if (glued) return `${glued[1]} ${titleWord(glued[2]!, 1)}`;
  const lower = word.toLowerCase();
  if (index > 0 && SMALL_WORDS.has(lower)) return lower;
  return lower.replace(/(^|[-(/])([a-z])/g, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** "SHAHEED STHAL ( NEW BUS ADDA)" → "Shaheed Sthal (New Bus Adda)" */
export function formatStationName(raw: string): string {
  let depth = 0;
  let balanced = "";
  for (const ch of raw) {
    if (ch === "(") depth++;
    if (ch === ")") {
      if (depth === 0) continue;
      depth--;
    }
    balanced += ch;
  }
  balanced += ")".repeat(depth);

  return balanced
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\s*-\s*/g, " - ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((word, i) => titleWord(word, i))
    .join(" ")
    .replace(/(\d) - (\d)/g, "$1-$2");
}
