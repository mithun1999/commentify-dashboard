// A customer can write "never type the author's name" in their rules or About
// You and still have Tag Post Author on. The writer obeys the instruction, then
// the tag is added in front of the comment when it is posted, so every comment
// opens with the name anyway. Nothing downstream can tell which of the two the
// customer meant, so the settings form points the clash out while they can
// still fix it.

const NEGATION = String.raw`\b(?:never|don['’]?t|do not|no|avoid|stop|without|not)\b`
// Stays inside one sentence, so "No pitches. Use the author's name." is not a
// clash.
const GAP = String.raw`[^.!?;\n]{0,40}?`
const WHO = String.raw`(?:authors?|posters?|creators?|writers?|person|people|anyone|someone|somebody|them|their|his|her)`

const FORBIDS_AUTHOR_NAME = [
  // "never type the author's name", "don't use their first name"
  String.raw`\b${WHO}(?:['’]s)?\s+(?:(?:full|first|last|real)\s+)?names?\b`,
  // "do not write the name of the author"
  String.raw`\bnames?\s+of\s+(?:the\s+)?${WHO}\b`,
  // "never address them by name"
  String.raw`\bby\s+name\b`,
  // "don't tag the author", "never mention the poster"
  String.raw`(?:\b(?:tag|tagging|mention|mentioning)\s+|@\s?)(?:the\s+|any\s+)?(?:post\s+)?${WHO}\b`,
].map((target) => new RegExp(`${NEGATION}${GAP}${target}`, 'i'))

/** True when any of the customer's own instructions says not to name the author. */
export function forbidsAuthorName(
  ...instructions: Array<string | null | undefined>
): boolean {
  return instructions.some(
    (text) => !!text && FORBIDS_AUTHOR_NAME.some((re) => re.test(text))
  )
}
