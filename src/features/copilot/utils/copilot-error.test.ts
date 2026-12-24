import { describe, expect, it } from 'vitest'
import { isOutOfCreditTurn } from './copilot-error'

describe('isOutOfCreditTurn', () => {
  it('knows the code the backend sends for a key short of credit', () => {
    expect(isOutOfCreditTurn(new Error('ai-key-out-of-credit'))).toBe(true)
  })

  it.each([
    ['the generic stream error', new Error('An error occurred.')],
    ['a failed request', new Error('{"statusCode":500,"message":"credit"}')],
    ['another key problem', new Error('ai-key-invalid')],
    ['no error', undefined],
  ])('leaves %s generic', (_name, error) => {
    expect(isOutOfCreditTurn(error)).toBe(false)
  })
})
