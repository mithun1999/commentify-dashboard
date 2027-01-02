import type {
  AiImagePrice,
  AiModelChoice,
  AiModelOption,
  AiModelTask,
} from '../api/ai-models.api'

/**
 * The makers people look for first, by the vendor part of an OpenRouter ID;
 * everyone else follows, A to Z. Not by name, which OpenRouter changes: xAI's
 * models were renamed while their IDs stayed.
 */
const VENDORS_FIRST = [
  'openai',
  'anthropic',
  'google',
  'x-ai',
  'deepseek',
  'meta',
  'meta-llama',
  'mistralai',
  'qwen',
]

export interface AiModelGroup {
  maker: string
  models: (AiModelOption & { shortName: string })[]
}

/** The part of an OpenRouter ID before the slash; an OpenAI key's have none. */
function vendorOf(id: string): string {
  const at = id.indexOf('/')
  return at > 0 ? id.slice(0, at) : 'openai'
}

/**
 * OpenRouter names a model "Maker: Model", except for the few it lists without
 * a maker. An OpenAI key's are all bare.
 */
function splitName(name: string): { maker?: string; shortName: string } {
  const at = name.indexOf(': ')
  return {
    maker: at > 0 ? name.slice(0, at) : undefined,
    // The price line already says it is free.
    shortName: (at > 0 ? name.slice(at + 2) : name).replace(/ \(free\)$/, ''),
  }
}

/** What to call each vendor: the maker its newest named model carries. */
function makerNames(options: readonly AiModelOption[]): Map<string, string> {
  const names = new Map([['openai', 'OpenAI']])
  for (const { id, name } of options) {
    const { maker } = splitName(name)
    if (maker && !names.has(vendorOf(id))) names.set(vendorOf(id), maker)
  }
  return names
}

/**
 * The models that can do `task` and match the search, grouped by maker and
 * otherwise in the order the backend sent them, newest first. Every word has to
 * appear somewhere in the name or ID, so "claude haiku" and "haiku claude" both
 * find it; "free" finds the free ones.
 */
export function groupModelOptions(
  options: readonly AiModelOption[] | undefined,
  task: AiModelTask,
  search: string
): AiModelGroup[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const makers = makerNames(options ?? [])
  const groups = new Map<string, AiModelGroup>()
  for (const option of options ?? []) {
    if (!option.tasks.includes(task)) continue
    const haystack =
      `${option.name} ${option.id} ${option.free ? 'free' : ''}`.toLowerCase()
    if (!words.every((word) => haystack.includes(word))) continue
    const vendor = vendorOf(option.id)
    const maker =
      makers.get(vendor) ?? vendor.charAt(0).toUpperCase() + vendor.slice(1)
    // By name, because one maker can have two vendor IDs: Meta does.
    const group = groups.get(maker) ?? { maker, models: [] }
    group.models.push({
      ...option,
      shortName: splitName(option.name).shortName,
    })
    groups.set(maker, group)
  }
  const rank = ({ models }: AiModelGroup) => {
    const at = VENDORS_FIRST.indexOf(vendorOf(models[0].id))
    return at < 0 ? VENDORS_FIRST.length : at
  }
  return [...groups.values()].sort(
    (a, b) => rank(a) - rank(b) || a.maker.localeCompare(b.maker)
  )
}

/** Two decimals, or three where a third is part of the price: "$0.018". */
function dollars(amount: number): string {
  const digits = Number.isInteger(amount) ? 0 : 2
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: 3,
  })}`
}

const IMAGE_UNITS: Record<AiImagePrice['unit'], string> = {
  image: 'per image',
  megapixel: 'per megapixel',
  million_tokens: 'per 1M image tokens',
}

/** What a model costs, the way its provider quotes it. */
export function modelPriceLabel(
  model: Pick<
    AiModelOption,
    'free' | 'inputPerMillion' | 'outputPerMillion' | 'image'
  >
): string {
  if (model.free) return 'Free'
  if (model.image) {
    const { price } = model.image
    if (!price) return 'Price not listed'
    const from = dollars(price.min)
    const to = dollars(price.max)
    return `${from === to ? from : `${from}–${to}`} ${IMAGE_UNITS[price.unit]}`
  }
  return `${dollars(model.inputPerMillion)} in · ${dollars(model.outputPerMillion)} out per 1M tokens`
}

/** What the test image cost, for a choice that made one and was billed. */
export function testImageCostLabel(choice: AiModelChoice): string | null {
  const cost = choice.image?.testCostUsd
  if (!cost) return null
  return `Your small test image cost ${cost < 0.001 ? 'less than $0.001' : dollars(cost)}.`
}
