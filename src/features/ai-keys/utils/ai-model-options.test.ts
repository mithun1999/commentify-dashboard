import { describe, expect, it } from 'vitest'
import type { AiModelChoice, AiModelOption } from '../api/ai-models.api'
import {
  groupModelOptions,
  modelPriceLabel,
  testImageCostLabel,
} from './ai-model-options'

const model = (
  name: string,
  over: Partial<AiModelOption> = {}
): AiModelOption => ({
  id: name.toLowerCase().replace(': ', '/').replace(/ /g, '-'),
  name,
  tasks: ['comments', 'posts'],
  inputPerMillion: 1,
  outputPerMillion: 5,
  free: false,
  zdr: true,
  ...over,
})

const OPTIONS = [
  model('Z.ai: GLM 5.3'),
  model('Anthropic: Claude Haiku 4.5'),
  model('Google: Gemma 4', { tasks: ['comments'], free: true }),
  model('Anthropic: Claude Sonnet 5'),
  model('AionLabs: Aion 2'),
  model('OpenAI: GPT-5.6 Luna'),
]
const names = (task: 'comments' | 'posts', search = '') =>
  groupModelOptions(OPTIONS, task, search).map((g) => [
    g.maker,
    ...g.models.map((m) => m.shortName),
  ])

describe('groupModelOptions', () => {
  it('puts the best-known makers first and keeps each list in order', () => {
    expect(names('comments')).toEqual([
      ['OpenAI', 'GPT-5.6 Luna'],
      ['Anthropic', 'Claude Haiku 4.5', 'Claude Sonnet 5'],
      ['Google', 'Gemma 4'],
      ['AionLabs', 'Aion 2'],
      ['Z.ai', 'GLM 5.3'],
    ])
  })

  it('leaves out models that cannot do the task', () => {
    expect(names('posts').map(([maker]) => maker)).not.toContain('Google')
  })

  it('matches every word in any order, and "free"', () => {
    expect(names('comments', 'haiku  claude')).toEqual([
      ['Anthropic', 'Claude Haiku 4.5'],
    ])
    expect(names('comments', 'free')).toEqual([['Google', 'Gemma 4']])
    expect(names('comments', 'gpt claude')).toEqual([])
  })

  it('files the bare names of an OpenAI key under OpenAI', () => {
    expect(
      groupModelOptions([model('GPT-5.5', { id: 'gpt-5.5' })], 'posts', '')
    ).toMatchObject([{ maker: 'OpenAI', models: [{ shortName: 'GPT-5.5' }] }])
  })

  it('files a name without a maker by its ID', () => {
    const groups = groupModelOptions(
      [
        model('Amazon Ergo', { id: 'amazon/ergo' }),
        model('Amazon: Nova 2', { id: 'amazon/nova-2' }),
        model('Solo', { id: 'newlab/solo' }),
      ],
      'posts',
      ''
    )
    expect(
      groups.map((g) => [g.maker, ...g.models.map((m) => m.shortName)])
    ).toEqual([
      ['Amazon', 'Amazon Ergo', 'Nova 2'],
      ['Newlab', 'Solo'],
    ])
  })

  it('ranks a maker by its ID, whatever its models are called', () => {
    const groups = groupModelOptions(
      [
        model('AionLabs: Aion 2'),
        model('SpaceXSI: Grok 4.7', { id: 'x-ai/grok-4.7' }),
        model('xAI: Grok 4.3', { id: 'x-ai/grok-4.3' }),
      ],
      'posts',
      ''
    )
    expect(
      groups.map((g) => [g.maker, ...g.models.map((m) => m.shortName)])
    ).toEqual([
      ['SpaceXSI', 'Grok 4.7', 'Grok 4.3'],
      ['AionLabs', 'Aion 2'],
    ])
  })

  it('lists a maker once when its models have two vendor IDs', () => {
    const groups = groupModelOptions(
      [
        model('Meta: Llama 5', { id: 'meta/llama-5' }),
        model('Meta: Llama 4', { id: 'meta-llama/llama-4' }),
      ],
      'posts',
      ''
    )
    expect(groups.map((g) => [g.maker, g.models.length])).toEqual([['Meta', 2]])
  })

  it('drops "(free)" from the name, which the price already says', () => {
    expect(
      groupModelOptions(
        [model('Z.ai: GLM 5.3 (free)', { free: true })],
        'posts',
        'free'
      )[0].models[0].shortName
    ).toBe('GLM 5.3')
  })

  it('is empty while the list loads', () => {
    expect(groupModelOptions(undefined, 'posts', '')).toEqual([])
  })
})

describe('modelPriceLabel', () => {
  it.each([
    [2, 10, '$2 in · $10 out per 1M tokens'],
    [0.2, 1.2, '$0.20 in · $1.20 out per 1M tokens'],
    [0.05, 0.4, '$0.05 in · $0.40 out per 1M tokens'],
  ])('prices %d/%d', (inputPerMillion, outputPerMillion, label) => {
    expect(
      modelPriceLabel({ free: false, inputPerMillion, outputPerMillion })
    ).toBe(label)
  })

  it('says free', () => {
    expect(
      modelPriceLabel({ free: true, inputPerMillion: 0, outputPerMillion: 0 })
    ).toBe('Free')
  })

  it.each([
    [{ unit: 'image', min: 0.04, max: 0.04 }, '$0.04 per image'],
    [{ unit: 'image', min: 0.015, max: 0.03 }, '$0.015–$0.03 per image'],
    // Two hosts a hair apart would otherwise read "$0.018–$0.018".
    [{ unit: 'image', min: 0.0181, max: 0.0184 }, '$0.018 per image'],
    [{ unit: 'megapixel', min: 0.07, max: 0.07 }, '$0.07 per megapixel'],
    [
      { unit: 'million_tokens', min: 120, max: 120 },
      '$120 per 1M image tokens',
    ],
    [null, 'Price not listed'],
  ] as const)('prices an image model at %o', (price, label) => {
    expect(
      modelPriceLabel({
        free: false,
        inputPerMillion: 0,
        outputPerMillion: 0,
        image: { price },
      })
    ).toBe(label)
  })
})

describe('testImageCostLabel', () => {
  const choice = (testCostUsd: number | null) =>
    ({ image: { price: null, testCostUsd } }) as AiModelChoice

  it('says what the test image cost, when we were told', () => {
    expect(testImageCostLabel(choice(0.0412))).toBe(
      'Your small test image cost $0.041.'
    )
    expect(testImageCostLabel(choice(0.0002))).toBe(
      'Your small test image cost less than $0.001.'
    )
    expect(testImageCostLabel(choice(null))).toBeNull()
    expect(testImageCostLabel({} as AiModelChoice)).toBeNull()
  })
})
