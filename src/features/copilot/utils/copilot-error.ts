import { aiKeyProblemFromFailureCause } from '@/features/ai-keys/utils/ai-key-readiness'

/**
 * Whether a turn failed because the account's own AI key is short of credit.
 *
 * The backend sends the same code it stores as a run's `failureCause`, and only
 * for a key the customer pays for. Every other error reads the same to the
 * user, so raw server text never reaches the screen.
 */
export function isOutOfCreditTurn(error: Error | undefined): boolean {
  return aiKeyProblemFromFailureCause(error?.message) === 'out_of_credit'
}
