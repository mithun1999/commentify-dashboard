import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth.store'
import { UserQueryEnum } from '@/features/auth/query/user.query'
import { getAmsAccounts, getAmsMe, joinCommentify } from './api'

export enum AmsQueryEnum {
  ME = 'ams-me',
  ACCOUNTS = 'ams-accounts',
}

/**
 * Nice to have, never in the way: a backend without these routes (404) or a
 * failed read means "not an AskMySocials user", with no toast and no retry.
 */
const quietQuery = {
  retry: false,
  refetchOnWindowFocus: false,
  staleTime: 1000 * 60 * 5,
  meta: { suppressGlobalErrorToast: true },
} as const

export const useAmsMeQuery = (enabled = true) => {
  const isSignedIn = useAuthStore((state) => Boolean(state.session?.user?.id))
  return useQuery({
    queryKey: [AmsQueryEnum.ME],
    queryFn: getAmsMe,
    enabled: enabled && isSignedIn,
    ...quietQuery,
  })
}

export const useAmsAccountsQuery = (enabled = true) => {
  const isSignedIn = useAuthStore((state) => Boolean(state.session?.user?.id))
  return useQuery({
    queryKey: [AmsQueryEnum.ACCOUNTS],
    queryFn: getAmsAccounts,
    enabled: enabled && isSignedIn,
    ...quietQuery,
  })
}

/** The welcome screen's submit; it shows its own error, so no global toast. */
export const useJoinCommentifyMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: joinCommentify,
    meta: { suppressGlobalErrorToast: true },
    onSuccess: async (user) => {
      queryClient.setQueryData([UserQueryEnum.GET_USER], user)
      await queryClient.invalidateQueries({
        queryKey: [UserQueryEnum.GET_USER],
      })
    },
  })
}
