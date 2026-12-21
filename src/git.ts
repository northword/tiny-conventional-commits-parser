import { execFileSync } from 'node:child_process'

// Run git without a shell: tag names and from/to/path are data, not shell text.
function git(args: string[]): string {
  try {
    return execFileSync('git', args, { encoding: 'utf8' }).trim()
  }
  catch {
    return ''
  }
}

export function getLastGitTag(): string | undefined {
  return git(['describe', '--tags', '--abbrev=0'])?.split('\n').at(0) || undefined
}

export function getCurrentGitTag(): string | undefined {
  return git(['tag', '--points-at', 'HEAD']) || undefined
}

/**
 * The format of git log.
 *
 * commit_short_hash | subject | author_name | author_email | author_date | body
 *
 * @see {@link https://git-scm.com/docs/pretty-formats | documentation} for details.
 *
 * Note: Make sure that `body` is in last position, as `\n` or `|` in body may breaks subsequent processing.
 *
 * @example stdout
 *
 * ```bash
 * $ git log --format="%h|%s|%an|%ae|%ad|%b[GIT_LOG_COMMIT_END]"
 * 9cfa09f|feat(scope): commit message|author1|author1@example.com|Thu Jan 23 17:42:15 2025 +0800|breaking changes: this is a breaking change
 * Co-authored-by: author2 <test@example.com>[GIT_LOG_COMMIT_END]
 * 0000001|feat(scope): commit message2|author1|author1@example.com|Thu Jan 23 17:42:15 2025 +0800|[GIT_LOG_COMMIT_END]
 * (END)
 * ```
 */
const GIT_LOG_FORMAT = '%h|%s|%an|%ae|%ad|%b[GIT_LOG_COMMIT_END]'

export function getGitLog(from: string | undefined, to = 'HEAD', paths?: string[]): string[] {
  // --end-of-options: a ref starting with "-" must not become a git option (e.g. --output=FILE)
  const range = from
    ? `${from}...${to}`
    : `${to}`
  return git([
    '--no-pager',
    'log',
    `--pretty=${GIT_LOG_FORMAT}`,
    '--end-of-options',
    range,
    ...(paths?.length
      ? ['--', ...paths]
      : []),
  ])
    .split('[GIT_LOG_COMMIT_END]\n')
    .filter(Boolean)
}
