import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getGitLog } from '../src/index'

describe('should', () => {
  it('exported', () => {
    expect(1).toEqual(1)
  })
})

describe('git', () => {
  it('does not pass arguments through a shell (CWE-78 regression)', () => {
    // A payload that executes in /bin/sh ($(…)) and in cmd.exe
    // (" ends the quoting, & chains commands) if a shell were involved.
    const marker = path.join(os.tmpdir(), `tccp-inj-${process.pid}-${Date.now()}`)
    const payload = process.platform === 'win32'
      ? `v0.0.0" & copy nul ${marker} & rem`
      : `v0.0.0$(touch ${marker})`

    expect(fs.existsSync(marker)).toBe(false)
    const result = getGitLog(payload, 'HEAD')
    expect(fs.existsSync(marker)).toBe(false)
    // git fails to resolve the bogus ref and the git helper swallows the error
    expect(result).toEqual([])
  })

  it('treats a ref starting with "-" as a revision, not a git option', () => {
    // Without --end-of-options, git would parse this as --output=FILE and
    // write the log into it.
    const marker = path.join(os.tmpdir(), `tccp-opt-${process.pid}-${Date.now()}`)

    expect(fs.existsSync(marker)).toBe(false)
    const result = getGitLog(`--output=${marker}`, 'HEAD')
    expect(fs.existsSync(marker)).toBe(false)
    expect(result).toEqual([])
  })

  it('filters log by multiple paths', () => {
    const gitOnly = getGitLog(undefined, 'HEAD', ['src/git.ts'])
    const readmeOnly = getGitLog(undefined, 'HEAD', ['README.md'])
    const both = getGitLog(undefined, 'HEAD', ['src/git.ts', 'README.md'])

    expect(gitOnly.length).toBeGreaterThan(0)
    expect(readmeOnly.length).toBeGreaterThan(0)
    expect(both).toEqual(expect.arrayContaining(gitOnly))
    expect(both).toEqual(expect.arrayContaining(readmeOnly))
  })

  it('returns no commits for a nonexistent path', () => {
    expect(getGitLog(undefined, 'HEAD', ['does-not-exist'])).toEqual([])
  })
})
