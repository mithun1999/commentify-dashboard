import type { AmsAccount, AmsMe } from '@/lib/askmysocials'
import type { Product } from '@/lib/handoff'
import { axiosInstance, axiosInstanceWithoutToken } from '@/utils/axios.util'
import type { IUser } from '@/features/auth/interface/user.interface'

/** docs/askmysocials-api.md section 2. */
export async function getAmsMe() {
  const { data } = await axiosInstance.get<AmsMe>('/ams/me')
  return data
}

/** docs/askmysocials-api.md section 3. */
export async function getAmsAccounts() {
  const { data } = await axiosInstance.get<AmsAccount[]>('/ams/accounts')
  return data
}

/** docs/askmysocials-api.md section 8. */
export async function joinCommentify(body: {
  acceptTerms: true
  importAccountIds?: string[]
}) {
  const { data } = await axiosInstance.post<IUser>('/commentify/join', body)
  return data
}

/** Handoff step 2, sending side (docs/askmysocials-api.md section 1). */
export async function createHandoff(target: Product, state: string) {
  const { data } = await axiosInstance.post<{ redirectUrl: string }>(
    '/auth/handoff',
    { target, state }
  )
  return data
}

/** Handoff step 3, receiving side. Public: the user has no session here yet. */
export async function redeemHandoff(code: string, state: string) {
  const { data } = await axiosInstanceWithoutToken.post<{
    tokenHash: string
    email: string
  }>('/auth/handoff/redeem', { code, state })
  return data
}
