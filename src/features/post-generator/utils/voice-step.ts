/**
 * What the "Analyze Voice" step of posting setup shows.
 *
 * A saved result with no posts is not the end of the step: the read behind it
 * may have failed (X refused it, the login had dropped), and the account may
 * have posted since. So `empty` keeps a way to run the analysis again. It used
 * to count as `done`, which left only "No posts found" and Continue until
 * setup was finished.
 */
export type VoiceStepView = 'running' | 'start' | 'empty' | 'done'

export function voiceStepView(opts: {
  hasResult: boolean
  postsAnalyzed: number
  isRunning: boolean
}): VoiceStepView {
  // A re-run replaces the old result on screen, so its progress shows even
  // when an earlier result is saved.
  if (opts.isRunning) return 'running'
  if (!opts.hasResult) return 'start'
  return opts.postsAnalyzed > 0 ? 'done' : 'empty'
}
