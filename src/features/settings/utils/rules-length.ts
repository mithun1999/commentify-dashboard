// Comment rules are capped at RULES_MAX_LENGTH characters, but many profiles
// saved longer rules before the cap existed. Checking those against the fixed
// cap failed every save, even of unrelated fields like About You. So the limit
// is relative to what is stored: rules may stay as long as they already are,
// or get shorter, but can't grow past the larger of the cap and the stored
// length.

export const RULES_MAX_LENGTH = 150

export function rulesLimitFor(storedRules?: string | null): number {
  return Math.max(RULES_MAX_LENGTH, storedRules?.length ?? 0)
}

export function rulesLengthError(
  typed: string | undefined,
  storedRules?: string | null
): string | null {
  if (!typed) return null
  if (typed.length <= RULES_MAX_LENGTH) return null
  if (typed.length <= (storedRules?.length ?? 0)) return null
  return `Rules must be at most ${RULES_MAX_LENGTH} characters.`
}
