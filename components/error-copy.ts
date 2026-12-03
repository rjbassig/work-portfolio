export const errorCopy = {
  "401": "Sign in if you have access to this page.",
  "403": "This page may be private. Return to the public portfolio.",
  "404": "Check the URL for typos or return to the homepage.",
  "503": "The website is temporarily unavailable. Check back in a moment.",
  "500": "Refresh the page once. If the problem continues, please let me know.",
} as const;

export type ErrorCode = keyof typeof errorCopy;
