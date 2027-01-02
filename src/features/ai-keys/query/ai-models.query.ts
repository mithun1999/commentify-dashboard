import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AiKeyProvider } from '../api/ai-keys.api'
import {
  type AiModelTask,
  chooseAiModel,
  getAiModelChoices,
  listAiModelOptions,
  resetAiModel,
} from '../api/ai-models.api'
import { AiKeysQueryEnum } from './ai-keys.query'

/**
 * Under the keys' query key: removing a key removes the choices made on it, and
 * a key that stops working sets them aside, so both refresh together.
 */
const CHOICES_KEY = [AiKeysQueryEnum.LIST, 'model-choices']

export const useAiModelChoicesQuery = (enabled: boolean) =>
  useQuery({
    queryKey: CHOICES_KEY,
    queryFn: getAiModelChoices,
    enabled,
    refetchOnWindowFocus: false,
    meta: { suppressGlobalErrorToast: true },
  })

export const useAiModelOptionsQuery = (
  provider: AiKeyProvider,
  task: AiModelTask,
  enabled: boolean
) => {
  const kind = task === 'images' ? 'images' : 'text'
  return useQuery({
    queryKey: [AiKeysQueryEnum.LIST, 'model-options', provider, kind],
    queryFn: () => listAiModelOptions(provider, kind),
    enabled,
    // The backend reads the list once an hour.
    staleTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    meta: { suppressGlobalErrorToast: true },
  })
}

/** Saves a choice, or goes back to the recommended model when there is none. */
export const useSetAiModel = (task: AiModelTask) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (choice: { provider: AiKeyProvider; model: string } | null) =>
      choice
        ? chooseAiModel(task, choice.provider, choice.model)
        : resetAiModel(task),
    meta: { suppressGlobalErrorToast: true },
    onSuccess: (choices) => queryClient.setQueryData(CHOICES_KEY, choices),
  })
}
