'use client'

import { hasXSession } from '@/features/users/utils/x-account'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Info, Loader2, UserX } from 'lucide-react'
import { IconBrandLinkedin, IconBrandX } from '@tabler/icons-react'
import { Crisp } from 'crisp-sdk-web'
import { usePostHog } from 'posthog-js/react'
import { toast } from 'sonner'
import { useNavigate } from '@tanstack/react-router'
import { useOnboarding } from '@/stores/onboarding.store'
import { useProfileStore } from '@/stores/profile.store'
import {
  detectExtension,
  getProfileDetailsFromExtension,
  type ExtensionState,
} from '@/lib/extension'
import { getAgentType, getAgentTypeFor } from '@/features/agent-system/registry'
import { updateAgentTypes } from '@/features/post-generator/api/post-generator.api'
import { getTwitterProfileDetailsFromExtension } from '@/features/twitter-commenting/utils/extension'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  appsumoAccounts,
  StartWithOneNote,
} from '@/features/appsumo/components/start-with-one'
import {
  useGetUserQuery,
  useUpdateOnboardingStatus,
} from '@/features/auth/query/user.query'
import { signOut } from '@/features/auth/utils/auth.util'
import { OnboardingCard } from '@/features/onboarding/onboarding-card'
import { OnboardingNavigation } from '@/features/onboarding/onboarding-navigation'
import {
  getStepNav,
  resolveSavedStep,
  stepIndexOf,
  stepKeyForPath,
} from '@/features/onboarding/onboarding-flow'
import { prewarmPostingPreview } from '@/features/onboarding/api/preview.api'
import { useDeriveOnboardingSettings } from '@/features/onboarding/hooks/useDeriveOnboardingSettings'
import { useExtensionGuard } from '@/features/onboarding/hooks/useExtensionGuard'
import { useOnboardingFlow } from '@/features/onboarding/hooks/useOnboardingPlatform'
import { useTrackStepView } from '@/features/onboarding/hooks/useTrackStepView'
import {
  describeFoundAccount,
  type FoundAccount,
} from '@/features/onboarding/utils/found-account'
import { describeHeldAccount } from '@/features/onboarding/utils/held-account'
import {
  ProfileQueryEnum,
  useGetAllProfileQuery,
  useLinkProfile,
  useLinkTwitterProfile,
} from '@/features/users/query/profile.query'

type ProfileData = FoundAccount

const PLATFORM_CONFIG = {
  linkedin: {
    title: 'Connect Your LinkedIn Account',
    description:
      'We need access to your LinkedIn account to automate comments on your behalf.',
    tooltip:
      'We use LinkedIn\u2019s secure API to access only the data needed for automated commenting.',
    buttonLabel: 'Connect LinkedIn',
    connectingLabel: 'Connecting...',
    icon: IconBrandLinkedin,
    loginUrl: 'https://www.linkedin.com',
    loginPrompt: 'Please log in to LinkedIn first to continue',
  },
  twitter: {
    title: 'Connect Your X Account',
    description:
      'We need access to your X account to automate replies on your behalf.',
    tooltip:
      'We securely access only the data needed to post replies on tweets you approve.',
    buttonLabel: 'Connect X',
    connectingLabel: 'Connecting...',
    icon: IconBrandX,
    loginUrl: 'https://x.com',
    loginPrompt: 'Please log in to X first to continue',
  },
} as const

export function LinkedInStep() {
  useTrackStepView('connect-account')
  const { isChecking: isExtensionGuardChecking } = useExtensionGuard()
  const posthog = usePostHog()
  const posthogRef = useRef(posthog)
  posthogRef.current = posthog
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: onboardingData, updateData, markStepCompleted } =
    useOnboarding()
  const { data: user } = useGetUserQuery()
  const activeProfile = useProfileStore((s) => s.activeProfile)
  const { data: profiles, isLoading } = useGetAllProfileQuery()
  // The account the backend refused because another Commentify login holds
  // it, by handle. Keyed on the handle so signing in to a different LinkedIn
  // or X account brings the normal confirmation back.
  const [heldHandle, setHeldHandle] = useState<string | null>(null)
  const foundAccountRef = useRef<ProfileData | null>(null)
  const onOwnedByOtherAccount = () => {
    const held = foundAccountRef.current
    if (!held) return
    const view = describeFoundAccount(held)
    setHeldHandle(view.handle || view.name)
    posthogRef.current?.capture(`onboarding_${held._platform}_held_by_other_login`, {
      handle: view.handle,
    })
  }
  const { linkProfile, isLinkingProfile } = useLinkProfile(true, {
    onOwnedByOtherAccount,
  })
  const { linkTwitterProfile, isLinkingTwitterProfile } = useLinkTwitterProfile(
    true,
    { onOwnedByOtherAccount }
  )
  const { updateOnboardingStatusAsync, isUpdatingOnboardingStatus } =
    useUpdateOnboardingStatus()
  const [extensionState, setExtensionState] = useState<ExtensionState>({
    status: 'checking',
  })
  const isExtensionInstalled = extensionState.status === 'ready'
  const isExtensionChecking = extensionState.status === 'checking'
  const [isLinking, setIsLinking] = useState(false)
  const [profileData, setProfileData] = useState<ProfileData | null>(null)
  const [foundAccount, setFoundAccount] = useState<ProfileData | null>(null)
  foundAccountRef.current = foundAccount
  const hasLinkedRef = useRef(false)
  const hasCollectedRef = useRef(false)

  const { start: startDerivation, saveInBackground: saveDerivedSettings } =
    useDeriveOnboardingSettings()

  const selectedSlug = onboardingData.selectedAgentType
    ?? user?.metadata?.onboarding?.selectedAgentType
    ?? null
  const agentDef = selectedSlug ? getAgentType(selectedSlug) : null
  const platform = agentDef?.platform ?? 'linkedin'
  const config = PLATFORM_CONFIG[platform]
  const PlatformIcon = config.icon

  const capabilities = onboardingData.selectedCapabilities ?? []
  const wantsPost = capabilities.includes('post')
  const wantsComment = capabilities.includes('comment')
  // The X copy was written for the reply agent; a posting agent reads the
  // account's own posts and publishes, which is a different thing to ask for.
  const xPosting = platform === 'twitter' && wantsPost
  const description = xPosting
    ? wantsComment
      ? 'We need access to your X account to reply and post on your behalf.'
      : 'We need access to your X account to learn how you write and post on your behalf.'
    : config.description
  const tooltip = xPosting
    ? 'We securely access only what is needed to read your posts and publish the ones you approve.'
    : config.tooltip
  // Flow-aware: the flows diverge here, and asking for the wrong one lands an
  // account on a step its flow does not contain, so the save is rejected as
  // out-of-order and the user is bounced back here.
  const flow = useOnboardingFlow()
  const connectNextStep =
    getStepNav('/onboarding/connect-account', flow).next ??
    '/onboarding/identity'
  const connectNextKey = stepKeyForPath(connectNextStep) ?? 'identity'

  const checkIfExtensionIsInstalled = async () => {
    const { installed, state } = await detectExtension()
    setExtensionState(state)
    return installed
  }

  const userOnboarding = user?.metadata?.onboarding
  const isConnectStepCompleted =
    userOnboarding &&
    (userOnboarding.status === 'completed' ||
      stepIndexOf(
        resolveSavedStep(
          {
            stepKey: userOnboarding.stepKey,
            step: userOnboarding.step,
          },
          flow
        ),
        flow
      ) > stepIndexOf('connect-account', flow))

  const collectLinkedInInfo = useCallback(async () => {
    try {
      const details = await getProfileDetailsFromExtension()
      const hasName = Boolean(details?.firstName && details?.lastName)
      if (!details || !hasName || !details.publicIdentifier) return null
      return details
    } catch {
      return null
    }
  }, [])

  const collectTwitterInfo = useCallback(async () => {
    try {
      const details = await getTwitterProfileDetailsFromExtension()
      if (!hasXSession(details)) return null
      return details
    } catch {
      return null
    }
  }, [])

  // Links the account the user confirmed. Only a completed backend link
  // (including a confirmed reconnect) counts as connected; a cancelled
  // reconnect prompt or a failed write leaves the step where it is.
  const completeLink = async (details: ProfileData) => {
    const linked =
      details._platform === 'linkedin'
        ? await linkProfile(details)
        : await linkTwitterProfile(details)
    if (!linked?.profile) return false

    hasCollectedRef.current = true
    setProfileData(details)
    setFoundAccount(null)
    markStepCompleted('connect-account')
    const view = describeFoundAccount(details)
    updateData({
      isLinkedInConnected: true,
      userProfile:
        details._platform === 'twitter'
          ? { name: view.name, title: view.handle }
          : { name: view.name, title: `${details.publicIdentifier}` },
    })
    if (details._platform === 'twitter') {
      posthog?.capture('onboarding_twitter_profile_fetched', {
        screenName: details.screenName,
      })
    } else {
      posthog?.capture('onboarding_linkedin_profile_fetched', {
        publicIdentifier: details.publicIdentifier,
      })
    }
    return true
  }

  // Reads whichever account this browser is signed in to and shows it for the
  // user to confirm. It used to link it straight away, and the browser's
  // session is often someone else's (a boss, a client, a colleague): three
  // signups in a row had their targeting built from the wrong person's profile.
  const collectUserInformation = useCallback(async ({ silent = false } = {}) => {
    if (hasCollectedRef.current || isConnectStepCompleted) return

    try {
      const isInstalled = await checkIfExtensionIsInstalled()
      if (!isInstalled) return

      const details =
        platform === 'twitter'
          ? await collectTwitterInfo()
          : await collectLinkedInInfo()
      if (!details) {
        if (!silent) {
          toast.error(
            platform === 'twitter'
              ? 'Please log in to X.com first, then come back here.'
              : 'Please log in to LinkedIn first, then come back here.',
            { id: `${platform}-login-needed` }
          )
        }
        return
      }
      if (hasLinkedRef.current || hasCollectedRef.current) return

      const found = { ...details, _platform: platform } as ProfileData
      setFoundAccount(found)
      posthog?.capture(`onboarding_${platform}_account_found`, {
        handle: describeFoundAccount(found).handle,
      })
    } catch (error) {
      if (silent) return
      const msg = error instanceof Error ? error.message : ''
      if (msg.includes('Chrome extension runtime is not available')) {
        toast.error(
          "We're having trouble with your browser. Please use Chrome with the Commentify extension installed and enabled.",
          { id: 'runtime-missing' }
        )
      } else {
        toast.error(
          `Could not collect your ${platform === 'twitter' ? 'X' : 'LinkedIn'} profile data. Please try again.`,
          { id: 'collect-failed' }
        )
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnectStepCompleted, platform, collectLinkedInInfo, collectTwitterInfo])

  const handleLinking = async () => {
    setIsLinking(true)
    try {
      posthog?.capture(`onboarding_${platform}_connect_clicked`, {
        hasProfileData: Boolean(foundAccount),
      })

      if (hasLinkedRef.current) return
      hasLinkedRef.current = true

      if (!foundAccount) {
        // Nothing found yet: look now, and show what we find. Linking still
        // waits for the user to say it is the right account.
        const details =
          platform === 'twitter'
            ? await collectTwitterInfo()
            : await collectLinkedInInfo()
        hasLinkedRef.current = false
        if (!details) {
          toast.error(config.loginPrompt)
          window.open(config.loginUrl, '_blank')
          return
        }
        setFoundAccount({ ...details, _platform: platform } as ProfileData)
        return
      }

      const ok = await completeLink(foundAccount)
      if (!ok) {
        hasLinkedRef.current = false
        return
      }
      posthog?.capture(`onboarding_${platform}_link_success`)
    } catch (error) {
      hasLinkedRef.current = false
      // API failures are already surfaced by the link mutations' onError.
      if (!(error as { response?: unknown })?.response) {
        const detail =
          typeof error === 'string' ? error : (error as Error)?.message
        toast.error('Could not reach the Commentify extension', {
          description:
            detail ||
            'Make sure the extension is installed and enabled, then try again.',
        })
      }
    } finally {
      setIsLinking(false)
    }
  }

  // The browser is signed in to someone else. We cannot switch the session
  // for them; send them to sign in as the right person, and read the account
  // again when they come back to this tab.
  const handleWrongAccount = () => {
    if (foundAccount) {
      posthog?.capture(`onboarding_${platform}_wrong_account`, {
        handle: describeFoundAccount(foundAccount).handle,
      })
    }
    setFoundAccount(null)
    toast.info(
      `Sign out of ${platform === 'twitter' ? 'X' : 'LinkedIn'} in the tab we opened, sign in as the account you want, then come back here.`,
      { id: 'wrong-account', duration: 15000 }
    )
    window.open(config.loginUrl, '_blank')
  }

  // Signing in with the email that already holds the account is one of the
  // two ways out of a held account. Sign-in sends an unfinished signup back
  // to onboarding and a finished one to its dashboard.
  const handleSignInWithOtherEmail = async () => {
    posthog?.capture(`onboarding_${platform}_held_sign_in_other_email`)
    await signOut()
    navigate({ to: '/sign-in' })
  }

  const handleAskToMove = (message: string) => {
    posthog?.capture(`onboarding_${platform}_held_ask_to_move`)
    try {
      if (Crisp.isCrispInjected()) {
        Crisp.message.setMessageText(message)
        Crisp.chat.open()
        return
      }
    } catch {
      /* Crisp not loaded: fall through to email */
    }
    window.open(
      `mailto:support@commentify.co?subject=${encodeURIComponent(
        'Move my account to this Commentify login'
      )}&body=${encodeURIComponent(message)}`,
      '_blank'
    )
  }

  useEffect(() => {
    if (profileData || isConnectStepCompleted) return

    collectUserInformation({ silent: true })

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !hasCollectedRef.current) {
        collectUserInformation()
      }
    }

    const handlePageShow = () => {
      if (!hasCollectedRef.current) {
        collectUserInformation()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pageshow', handlePageShow)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [collectUserInformation, profileData, isConnectStepCompleted])

  useEffect(() => {
    checkIfExtensionIsInstalled()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const hasProfileInfo = profileData || (isConnectStepCompleted && onboardingData.userProfile)
  const foundView = foundAccount ? describeFoundAccount(foundAccount) : null
  const heldView =
    foundAccount &&
    foundView &&
    heldHandle !== null &&
    heldHandle === (foundView.handle || foundView.name)
      ? describeHeldAccount({
          platform: foundAccount._platform,
          accountName: foundView.name,
          accountHandle: foundView.handle,
          signedInEmail: user?.email,
        })
      : null

  const resolvedProfileId =
    onboardingData.linkedProfileId ??
    activeProfile?._id ??
    profiles?.[profiles.length - 1]?._id

  // Targeting and comment style are worked out from the profile instead of
  // being asked for. Kicking it off on link rather than on Continue means it
  // runs while the user reads the confirmation.
  //
  // LinkedIn only: it derives both from a LinkedIn profile read, which an X
  // account has nothing to answer. X asks for them on the two steps that
  // follow, and deriving here would overwrite those answers before they are
  // given.
  const derives = wantsComment && platform === 'linkedin'

  useEffect(() => {
    if (!derives || !hasProfileInfo || !resolvedProfileId) return
    startDerivation(resolvedProfileId)
  }, [derives, hasProfileInfo, resolvedProfileId, startDerivation])

  // Same idea for X posting's preview: started on link rather than on
  // Continue, the voice read and the draft run while the user reads the
  // confirmation. Continue asks again, which is a no-op once it is running.
  // The just-linked profile is the active one; the stored id can be stale.
  const xPreviewStarted = useRef(false)
  const linkedXProfileId =
    activeProfile?.platform === 'twitter' ? activeProfile._id : undefined
  useEffect(() => {
    if (!xPosting || !hasProfileInfo || !linkedXProfileId) return
    if (xPreviewStarted.current) return
    xPreviewStarted.current = true
    void prewarmPostingPreview({ profileId: linkedXProfileId }).catch(() => {})
  }, [xPosting, hasProfileInfo, linkedXProfileId])

  const displayName =
    profileData?._platform === 'twitter'
      ? profileData.displayName ||
        `${profileData.firstName} ${profileData.lastName}`
      : profileData
        ? `${profileData.firstName} ${profileData.lastName}`
        : onboardingData.userProfile?.name ?? ''

  const displayHandle =
    profileData?._platform === 'twitter'
      ? (profileData.screenName ? `@${profileData.screenName}` : '')
      : profileData?._platform === 'linkedin'
        ? `@${profileData.publicIdentifier}`
        : onboardingData.userProfile?.title ?? ''

  const displayInitials =
    profileData?._platform === 'twitter'
      ? (profileData.displayName?.charAt(0) ??
        profileData.firstName?.charAt(0) ??
        '')
      : profileData
        ? `${profileData.firstName?.charAt(0) ?? ''}${profileData.lastName?.charAt(0) ?? ''}`
        : onboardingData.userProfile?.name?.charAt(0) ?? ''

  if (isLoading || isExtensionGuardChecking) {
    return (
      <div className='space-y-8'>
        <OnboardingCard
          title={`Connecting to ${platform === 'twitter' ? 'X' : 'LinkedIn'}`}
          description={`Fetching your ${platform === 'twitter' ? 'X' : 'LinkedIn'} profile information...`}
        >
          <div className='flex flex-col items-center space-y-6 py-4'>
            <div className='text-muted-foreground flex items-center gap-2'>
              <Loader2 className='h-4 w-4 animate-spin' />
              <span>{isExtensionGuardChecking ? 'Checking extension...' : 'Loading your profile...'}</span>
            </div>
          </div>
        </OnboardingCard>
      </div>
    )
  }

  return (
    <div className='space-y-8'>
      <OnboardingCard
        title={
          <div className='flex items-center gap-2'>
            {config.title}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className='border-border flex h-4 w-4 cursor-help items-center justify-center rounded-full border'>
                    <Info className='text-muted-foreground h-3 w-3' />
                  </div>
                </TooltipTrigger>
                <TooltipContent side='right' className='max-w-xs'>
                  <p>{tooltip}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        }
        description={description}
      >
        <div className='mb-6 empty:hidden'>
          <StartWithOneNote accounts={appsumoAccounts(user)} />
        </div>
        <div className='flex flex-col items-center space-y-6 py-4'>
          <div className='w-full max-w-md space-y-6'>
            {hasProfileInfo && (
              <div className='flex w-full flex-col items-center space-y-4'>
                <div className='flex items-center gap-2 text-green-500 dark:text-green-400'>
                  <CheckCircle2 className='h-5 w-5' />
                  <span className='font-medium'>
                    {platform === 'twitter'
                      ? 'X account connected'
                      : 'LinkedIn account connected'}
                  </span>
                </div>

                {/*
                  Working out the keywords used to be shown here, with its own
                  spinner and chips. It is real work and worth seeing, but not
                  on a screen whose only job is done - it held the user on a
                  confirmation reading a list they had no reason to check yet.
                  The next screen narrates it alongside the search it feeds.
                */}
                <div className='flex w-full flex-col gap-4 rounded-lg p-4'>
                  <div className='flex items-center gap-4 rounded border p-3'>
                    <div className='relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800'>
                      <span className='text-muted-foreground'>
                        {displayInitials}
                      </span>
                    </div>
                    <div>
                      <h3 className='font-medium'>{displayName}</h3>
                      <p className='text-muted-foreground text-sm font-medium'>
                        {displayHandle}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {!hasProfileInfo && foundView && heldView && (
              <div
                className='flex w-full flex-col gap-4'
                data-testid='held-account'
              >
                <div className='flex items-start gap-2'>
                  <UserX className='mt-0.5 h-5 w-5 shrink-0 text-amber-600' />
                  <p className='font-medium'>{heldView.title}</p>
                </div>
                <div className='flex items-center gap-4 rounded border p-3'>
                  <div className='relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800'>
                    <span className='text-muted-foreground'>
                      {foundView.initials}
                    </span>
                  </div>
                  <div className='min-w-0'>
                    <h3 className='truncate font-medium'>{foundView.name}</h3>
                    <p className='text-muted-foreground truncate text-sm font-medium'>
                      {foundView.handle}
                    </p>
                  </div>
                </div>
                <p className='text-muted-foreground text-sm'>{heldView.body}</p>
                <p className='text-muted-foreground text-sm'>
                  {heldView.nextSteps}
                </p>
                <div className='flex flex-col gap-2 sm:flex-row'>
                  <Button className='flex-1' onClick={handleSignInWithOtherEmail}>
                    {heldView.signInLabel}
                  </Button>
                  <Button
                    variant='outline'
                    className='flex-1'
                    onClick={() => handleAskToMove(heldView.supportMessage)}
                  >
                    {heldView.supportLabel}
                  </Button>
                </div>
                <Button
                  variant='link'
                  size='sm'
                  className='text-muted-foreground self-center'
                  onClick={handleWrongAccount}
                >
                  Use a different {platform === 'twitter' ? 'X' : 'LinkedIn'}{' '}
                  account instead
                </Button>
              </div>
            )}

            {!hasProfileInfo && foundView && !heldView && (
              <div
                className='flex w-full flex-col gap-4'
                data-testid='found-account'
              >
                <p className='text-center font-medium'>
                  Is this the right account?
                </p>
                <div className='flex items-center gap-4 rounded border p-3'>
                  <div className='relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800'>
                    <span className='text-muted-foreground'>
                      {foundView.initials}
                    </span>
                  </div>
                  <div className='min-w-0'>
                    <h3 className='truncate font-medium'>{foundView.name}</h3>
                    {foundView.url ? (
                      <a
                        href={foundView.url}
                        target='_blank'
                        rel='noreferrer'
                        className='text-muted-foreground block truncate text-sm font-medium hover:underline'
                      >
                        {foundView.handle}
                      </a>
                    ) : (
                      <p className='text-muted-foreground truncate text-sm font-medium'>
                        {foundView.handle}
                      </p>
                    )}
                  </div>
                </div>
                <p className='text-muted-foreground text-sm'>
                  This is the {platform === 'twitter' ? 'X' : 'LinkedIn'}{' '}
                  account signed in on this browser. Your agent will find posts
                  and write {platform === 'twitter' ? 'replies' : 'comments'} as{' '}
                  {foundView.name}. If that is not who you want, sign in as the
                  right account first.
                </p>
                <div className='flex flex-col gap-2 sm:flex-row'>
                  <Button
                    className='flex-1'
                    onClick={handleLinking}
                    disabled={isLinking || isLinkingProfile || isLinkingTwitterProfile}
                  >
                    {isLinking || isLinkingProfile || isLinkingTwitterProfile ? (
                      <>
                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                        {config.connectingLabel}
                      </>
                    ) : (
                      <>
                        <PlatformIcon className='mr-2 h-4 w-4' />
                        Yes, connect {foundView.name}
                      </>
                    )}
                  </Button>
                  <Button
                    variant='outline'
                    className='flex-1'
                    onClick={handleWrongAccount}
                    disabled={isLinking || isLinkingProfile || isLinkingTwitterProfile}
                  >
                    No, use another account
                  </Button>
                </div>
              </div>
            )}

            {!hasProfileInfo && !foundView && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className='w-full'>
                      <Button
                        className='relative w-full overflow-hidden transition-all duration-300 hover:shadow-md active:scale-95'
                        onClick={handleLinking}
                        disabled={!isExtensionInstalled || isLinking || isLinkingProfile || isLinkingTwitterProfile}
                      >
                        {isExtensionChecking ? (
                          <>
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            Checking extension...
                          </>
                        ) : isLinking || isLinkingProfile || isLinkingTwitterProfile ? (
                          <>
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            {config.connectingLabel}
                          </>
                        ) : (
                          <>
                            <PlatformIcon className='mr-2 h-4 w-4' />
                            {config.buttonLabel}
                          </>
                        )}
                      </Button>
                    </span>
                  </TooltipTrigger>
                  {!isExtensionInstalled && !isExtensionChecking && (
                    <TooltipContent>
                      <p>We couldn't reach the Commentify extension. Install or enable it, then check again.</p>
                    </TooltipContent>
                  )}
                </Tooltip>
                {!isExtensionInstalled && !isExtensionChecking && (
                  <button
                    type='button'
                    className='text-muted-foreground hover:text-foreground mt-2 flex w-full items-center justify-center gap-1.5 text-sm underline transition-colors'
                    onClick={() => void checkIfExtensionIsInstalled()}
                  >
                    Check again
                  </button>
                )}
              </TooltipProvider>
            )}
          </div>
        </div>

        {hasProfileInfo && (
          <OnboardingNavigation
            prevStep='/onboarding/extension'
            nextStep={connectNextStep}
            currentStep='connect-account'
            loading={isUpdatingOnboardingStatus}
            onNext={async () => {
              const resolvedId =
                activeProfile?._id ?? profiles?.[profiles.length - 1]?._id
              if (resolvedId) {
                updateData({ linkedProfileId: resolvedId })

                // Not awaited. Reading the profile and validating keywords
                // against real searches is up to a minute of work, and holding
                // Continue for it buys a silent spinner on the one screen with
                // nothing to show. The preview step waits on this instead, and
                // has somewhere to say so.
                if (derives) {
                  saveDerivedSettings(resolvedId)
                }

                // Activate the posting agent up front so it shows in the hub and
                // runs its own voice-analysis onboarding when opened.
                if (wantsPost) {
                  const postingSlug = getAgentTypeFor(platform, 'post')?.slug
                  if (postingSlug) {
                    // Called directly rather than through useActivateAgentType:
                    // this runs before checkout, so the posting slot cap is 0 and
                    // the backend refuses with a 400 by design, granting the slot
                    // later when the entitlement arrives. A mutation would hand
                    // that expected refusal to the global onError toast, which a
                    // local catch cannot suppress.
                    try {
                      await updateAgentTypes(resolvedId, { add: postingSlug })
                      queryClient.invalidateQueries({
                        queryKey: [ProfileQueryEnum.GET_ALL_PROFILE],
                      })
                    } catch {
                      // Non-fatal: user can add it from the hub later.
                    }
                  }

                  // The voice build plus a first draft takes about a minute, so
                  // it starts here and finishes while the comment preview runs
                  // (or, on X, while the reply-agent steps are filled in).
                  void prewarmPostingPreview({ profileId: resolvedId }).catch(
                    () => {}
                  )
                }
              }
              await updateOnboardingStatusAsync({
                status: 'in-progress',
                stepKey: connectNextKey,
              })
              return true
            }}
          />
        )}
      </OnboardingCard>
    </div>
  )
}
