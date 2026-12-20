export const envConfig = {
  environment: (import.meta.env.VITE_ENV as string) || 'local',
  apiUrl: (import.meta.env.VITE_API_URL as string) || 'http://localhost:8000',
  appUrl: (import.meta.env.VITE_URL as string) || 'http://localhost:3000',
  openReplayProjectId:
    (import.meta.env.VITE_OPEN_REPLAY_ID as string) || '71jGSol3gtbBFlTgM5qL',
  extensionDownloadUrl:
    (import.meta.env.VITE_EXTENSION_DOWNLOAD_URL as string) ||
    'https://releases.commentify.co/commentify-extension.zip',
  extensionUrl:
    (import.meta.env.VITE_EXTENSION_URL as string) ||
    'https://releases.commentify.co/commentify-extension.zip',
  crispApiKey:
    (import.meta.env.VITE_CRISP_API_KEY as string) ||
    '517b7dc4-a006-4383-afcc-4c3e3416cd05',
  chromeExtensionId:
    (import.meta.env.VITE_CHROME_EXTENSION_ID as string) ||
    'hanejlglhkflpoflkdjgmlldkbhbeghh',
  chromeWebStoreExtensionId:
    (import.meta.env.VITE_CHROME_WEB_STORE_EXTENSION_ID as string) ||
    'enhioaodkkahloldlojahcipgiglehib',
  /**
   * The AskMySocials Chrome extension (docs/askmysocials-plan.md section 12).
   * Detection only: account linking still goes through a Commentify
   * extension id. Empty until it is published.
   */
  amsExtensionId: (import.meta.env.VITE_AMS_EXTENSION_ID as string) || '',
  /** The AskMySocials app, for the sign-in handoff between the two products. */
  askmysocialsAppUrl:
    (import.meta.env.VITE_ASKMYSOCIALS_APP_URL as string) ||
    'http://localhost:5174',
  chromeWebStoreUrl:
    (import.meta.env.VITE_CHROME_WEB_STORE_URL as string) ||
    'https://chromewebstore.google.com/detail/commenting-assistant-ai-r/enhioaodkkahloldlojahcipgiglehib',
  chromeExtensionIconUrl:
    (import.meta.env.VITE_CHROME_EXTENSION_ICON_URL as string) || 'icon-34.png',
  postHogKey:
    (import.meta.env.VITE_POSTHOG_KEY as string) ||
    'phc_NYYVXRjptZtafTvffop2imyZgIQrUpjdTKM9oicQrJG',
  postHogHost:
    (import.meta.env.VITE_POSTHOG_HOST as string) || 'https://us.i.posthog.com',
  sentryDsn:
    (import.meta.env.VITE_SENTRY_DSN as string) ||
    'https://6a2618fd7a1e411fd5024bd1e78993bb@o567228.ingest.us.sentry.io/4509928539160576',
}
