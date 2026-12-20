import { createFileRoute } from '@tanstack/react-router'
import CommentifyWelcome from '@/features/askmysocials/welcome'

// Outside `_authenticated` and `/onboarding`: both send an account that has
// not agreed to Commentify's terms here, and must not run their own checks
// on this page.
export const Route = createFileRoute('/welcome')({
  component: CommentifyWelcome,
})
