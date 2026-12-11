// Shared by the client (inline validation) and the server (enforcement).

export const REPO_NAME_MAX_LENGTH = 100

/** Artifacts-safe characters; repos live at /{name}, so the name must also be URL-safe. */
const REPO_NAME_PATTERN = /^[A-Za-z0-9._-]+$/

/** Files in /public are served before routes, so a repo can't share their names. */
const RESERVED = new Set(['favicon.svg', 'apple-touch-icon.png', 'og.png'])

/** Returns a user-facing problem with the name, or null if it's valid. */
export function validateRepoName(name: string): string | null {
  if (!name) return 'Enter a name.'
  if (name.length > REPO_NAME_MAX_LENGTH)
    return `Use at most ${REPO_NAME_MAX_LENGTH} characters.`
  if (!REPO_NAME_PATTERN.test(name))
    return 'Use only letters, numbers, dots, hyphens and underscores.'
  // "-" is the prefix for app pages (/-/settings); "." and ".." aren't usable paths.
  if (name.startsWith('-') || name.startsWith('.'))
    return 'Start with a letter, number or underscore.'
  // Reserved for Git's clone URLs later: /{name}.git
  if (name.toLowerCase().endsWith('.git')) return 'Leave out “.git” at the end.'
  if (RESERVED.has(name.toLowerCase())) return 'That name is reserved.'
  return null
}
