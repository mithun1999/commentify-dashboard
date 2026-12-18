import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  type AiKeyProvider,
  listAiKeys,
  recheckAiKey,
  removeAiKey,
  saveAiKey,
} from '../api/ai-keys.api'

export enum AiKeysQueryEnum {
  LIST = 'ai-keys',
}

/** Only accounts that run on their own keys (AppSumo licenses) have any. */
export const useAiKeysQuery = (enabled: boolean) =>
  useQuery({
    queryKey: [AiKeysQueryEnum.LIST],
    queryFn: listAiKeys,
    enabled,
    refetchOnWindowFocus: false,
    // The screens that read this show their own error state.
    meta: { suppressGlobalErrorToast: true },
  })

const useKeyMutation = <TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>
) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    // The key form shows the provider's own reason inline.
    meta: { suppressGlobalErrorToast: true },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [AiKeysQueryEnum.LIST] }),
  })
}

export const useSaveAiKey = () =>
  useKeyMutation(
    ({ provider, key }: { provider: AiKeyProvider; key: string }) =>
      saveAiKey(provider, key)
  )

export const useRecheckAiKey = () =>
  useKeyMutation((provider: AiKeyProvider) => recheckAiKey(provider))

export const useRemoveAiKey = () =>
  useKeyMutation((provider: AiKeyProvider) => removeAiKey(provider))
