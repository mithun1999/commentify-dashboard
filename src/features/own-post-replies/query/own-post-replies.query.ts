import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ApiRequestError } from '@/utils/axios.util'
import {
  approveReply,
  checkForComments,
  dismissReply,
  getReplies,
  getRepliesOverview,
  saveReplySettings,
  takeBackReply,
} from '../api/own-post-replies.api'
import type {
  IApproveReply,
  IRepliesOverview,
  IReplySettings,
  ReplyList,
} from '../interface/own-post-replies.interface'
import { goesOut } from '../utils/reply-words'

const KEY = 'own-post-replies'
const SECOND = 1000

/** True while a check is running, or is due and about to start. */
export function isChecking(setting: IRepliesOverview['setting']): boolean {
  if (!setting?.enabled) return false
  return (
    setting.checking ||
    (!!setting.nextCheckAt && Date.parse(setting.nextCheckAt) <= Date.now())
  )
}

export function useRepliesOverview(profileId: string | undefined) {
  return useQuery({
    queryKey: [KEY, profileId, 'overview'],
    queryFn: () => getRepliesOverview(profileId as string),
    enabled: Boolean(profileId),
    // Decides whether the tab is there at all: a failure just leaves it out.
    meta: { suppressGlobalErrorToast: true },
    refetchInterval: ({ state }) => {
      const setting = state.data?.setting
      if (!setting?.enabled) return false
      return isChecking(setting) ? 5 * SECOND : 60 * SECOND
    },
  })
}

export function useReplies(
  profileId: string,
  list: ReplyList,
  page: number,
  /** The list's count in the overview: a change means the list is out of date. */
  count: number | undefined
) {
  return useQuery({
    queryKey: [KEY, profileId, 'list', list, page, count],
    queryFn: () => getReplies(profileId, list, page),
    placeholderData: (prev, prevQuery) =>
      // Keep the old rows while refreshing, but never another tab's.
      prevQuery?.queryKey[3] === list ? prev : undefined,
    refetchInterval: list === 'sending' ? 30 * SECOND : false,
  })
}

function useRepliesMutation<TVariables, TResult>(
  profileId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>,
  done?: (result: TResult) => string | undefined
) {
  const queryClient = useQueryClient()
  return useMutation<TResult, ApiRequestError, TVariables>({
    mutationFn,
    // onError below says it; the global handler would say it a second time.
    meta: { suppressGlobalErrorToast: true },
    onSuccess: (result) => {
      const message = done?.(result)
      if (message) toast.success(message)
    },
    onError: (error) => {
      toast.error(error?.message || 'Something went wrong. Try again.')
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: [KEY, profileId] }),
  })
}

export const useSaveReplySettings = (profileId: string) =>
  useRepliesMutation(
    profileId,
    (settings: IReplySettings) => saveReplySettings(profileId, settings),
    () => 'Saved.'
  )

export const useCheckForComments = (profileId: string) =>
  useRepliesMutation(profileId, () => checkForComments(profileId))

export const useApproveReply = (profileId: string) =>
  useRepliesMutation(
    profileId,
    ({ id, payload }: { id: string; payload: IApproveReply }) =>
      approveReply(profileId, id, payload),
    (item) => `Approved. It goes out ${goesOut(item.sendAt)}.`
  )

export const useTakeBackReply = (profileId: string) =>
  useRepliesMutation(
    profileId,
    (id: string) => takeBackReply(profileId, id),
    () => 'Taken back. It is in your review list again.'
  )

export const useDismissReply = (profileId: string) =>
  useRepliesMutation(profileId, (id: string) => dismissReply(profileId, id))
