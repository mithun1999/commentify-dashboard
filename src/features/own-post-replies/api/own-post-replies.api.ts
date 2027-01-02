import { axiosInstance } from '@/utils/axios.util'
import type {
  IApproveReply,
  IOwnPostReply,
  IRepliesOverview,
  IRepliesPage,
  IReplySettings,
  IReplySettingsState,
  ReplyList,
} from '../interface/own-post-replies.interface'

const base = (profileId: string) => `/own-post-replies/${profileId}`

export async function getRepliesOverview(
  profileId: string
): Promise<IRepliesOverview> {
  const { data } = await axiosInstance.get(base(profileId))
  return data
}

export async function saveReplySettings(
  profileId: string,
  settings: IReplySettings
): Promise<IReplySettingsState> {
  const { data } = await axiosInstance.put(
    `${base(profileId)}/settings`,
    settings
  )
  return data
}

export async function checkForComments(
  profileId: string
): Promise<IReplySettingsState> {
  const { data } = await axiosInstance.post(`${base(profileId)}/check`)
  return data
}

export async function getReplies(
  profileId: string,
  list: ReplyList,
  page: number
): Promise<IRepliesPage> {
  const { data } = await axiosInstance.get(`${base(profileId)}/items`, {
    params: { list, page },
  })
  return data
}

export async function approveReply(
  profileId: string,
  id: string,
  payload: IApproveReply
): Promise<IOwnPostReply> {
  const { data } = await axiosInstance.post(
    `${base(profileId)}/items/${id}/approve`,
    payload
  )
  return data
}

export async function takeBackReply(
  profileId: string,
  id: string
): Promise<IOwnPostReply> {
  const { data } = await axiosInstance.post(
    `${base(profileId)}/items/${id}/take-back`
  )
  return data
}

export async function dismissReply(
  profileId: string,
  id: string
): Promise<void> {
  await axiosInstance.post(`${base(profileId)}/items/${id}/dismiss`)
}
