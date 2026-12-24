import { axiosInstance } from '@/utils/axios.util'
import { CommentLengthEnum } from '@/features/settings/enum/setting.enum'
import { IPost } from '../interface/post.interface'

export async function getCompletedPosts(
  profileId: string,
  pageParam: number,
  limit = 50
) {
  const { data } = await axiosInstance({
    method: 'GET',
    url: `/post/completed/${profileId}?page=${pageParam}&limit=${limit}`,
  })
  return data as {
    docs: IPost[]
    prevPage: number | null
    nextPage: number | null
  }
}

export async function getPendingPosts(
  profileId: string,
  pageParam: number,
  limit = 10
) {
  const { data } = await axiosInstance({
    method: 'GET',
    url: `/post/pending/${profileId}?page=${pageParam}&limit=${limit}`,
  })
  return data as {
    docs: IPost[]
    prevPage: number | null
    nextPage: number | null
    totalPages: number
    totalDocs: number
  }
}

export async function editPostComment(payload: {
  profileId: string
  activityUrn: string
  commentContent: string
}) {
  const { data } = await axiosInstance({
    method: 'PATCH',
    url: `/post/comment`,
    data: payload,
  })
  return data
}

export interface RewriteCommentPayload {
  profileId: string
  activityUrn: string
  /** What is in the box now, saved or not. */
  commentContent: string
  /** What to change, an opinion to work in, or both. */
  instruction?: string
  /** Left out to keep the comment about as long as it is. */
  length?: CommentLengthEnum
  useKnowledgeHub?: boolean
}

/** Asks the AI for a new version of a comment. Nothing is saved. */
export async function rewritePostComment(payload: RewriteCommentPayload) {
  const { data } = await axiosInstance({
    method: 'POST',
    url: `/post/comment/rewrite`,
    data: payload,
  })
  return data as { comment: string }
}

export async function approvePosts(payload: {
  posts: {
    activityUrn: string
    profileId: string
  }[]
}) {
  const { data } = await axiosInstance({
    method: 'POST',
    url: `/comment-scheduler/schedule`,
    data: payload,
  })
  return data
}

export async function deletePostComments(payload: { ids: string[] }) {
  const { data } = await axiosInstance({
    method: 'DELETE',
    url: `/post/bulk`,
    data: payload,
  })
  return data
}
