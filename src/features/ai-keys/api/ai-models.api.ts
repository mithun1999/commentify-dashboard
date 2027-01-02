import { axiosInstance } from '@/utils/axios.util'
import type { AiKeyProvider } from './ai-keys.api'

/** The jobs an account on its own key can choose a model for. */
export type AiModelTask = 'comments' | 'finding' | 'posts' | 'images'

/** What an image costs, in the unit its provider bills. */
export interface AiImagePrice {
  unit: 'image' | 'megapixel' | 'million_tokens'
  min: number
  max: number
}

interface AiModelPrice {
  /** $ per million tokens. */
  inputPerMillion: number
  outputPerMillion: number
  free: boolean
  /** False when the company hosting it may keep what it is sent. */
  zdr: boolean
}

/** A model the account can choose on one of its keys. */
export interface AiModelOption extends AiModelPrice {
  id: string
  name: string
  tasks: AiModelTask[]
  /** For an image model, whose prices per text token are zero. */
  image?: { price: AiImagePrice | null }
}

/** A saved choice. */
export interface AiModelChoice extends AiModelPrice {
  provider: AiKeyProvider
  id: string
  name: string
  /** For an image model. What its test image was billed, when we were told. */
  image?: { price: AiImagePrice | null; testCostUsd: number | null }
  /**
   * Why the recommended model is doing the work instead: the key it runs on
   * stopped working, or the provider withdrew it.
   */
  notInUse: 'key' | 'withdrawn' | null
}

/** Null is the recommended model. */
export type AiModelChoices = Record<AiModelTask, AiModelChoice | null>

export async function getAiModelChoices(): Promise<AiModelChoices> {
  const { data } = await axiosInstance({
    method: 'GET',
    url: '/user/ai-models',
  })
  return data
}

/** Image models are a list of their own; the other jobs share one. */
export async function listAiModelOptions(
  provider: AiKeyProvider,
  kind: 'text' | 'images'
): Promise<AiModelOption[]> {
  const { data } = await axiosInstance({
    method: 'GET',
    url: '/user/ai-models/options',
    params: { provider, ...(kind === 'images' && { task: kind }) },
  })
  return data
}

/** Tried on the account's key before it is saved, so this can take a while. */
export async function chooseAiModel(
  task: AiModelTask,
  provider: AiKeyProvider,
  model: string
): Promise<AiModelChoices> {
  const { data } = await axiosInstance({
    method: 'PUT',
    url: `/user/ai-models/${task}`,
    data: { provider, model },
  })
  return data
}

export async function resetAiModel(task: AiModelTask): Promise<AiModelChoices> {
  const { data } = await axiosInstance({
    method: 'DELETE',
    url: `/user/ai-models/${task}`,
  })
  return data
}
