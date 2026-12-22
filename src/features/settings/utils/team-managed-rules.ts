// The team sometimes sets a customer's comment rules by hand, longer than the
// settings form lets a customer type (a whole guidelines doc, say). Loaded
// into the form, those rules failed its length check and blocked every save,
// even of unrelated fields like About You. So the form treats them as the
// team's: shown read-only, kept out of validation, and sent back unchanged on
// save, because the backend replaces the whole comment setting on update and
// would drop rules that were left out.

export const RULES_MAX_LENGTH = 150

export function rulesAreTeamManaged(
  storedRules: string | undefined | null,
  rulesUnlocked: boolean
): boolean {
  return rulesUnlocked && (storedRules ?? '').length > RULES_MAX_LENGTH
}

export function rulesToSave({
  rulesUnlocked,
  storedRules,
  typedRules,
}: {
  rulesUnlocked: boolean
  storedRules: string | undefined | null
  typedRules: string | undefined
}): string | undefined {
  if (!rulesUnlocked) return ''
  if (rulesAreTeamManaged(storedRules, rulesUnlocked)) return storedRules ?? ''
  return typedRules
}
