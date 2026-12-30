import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { cachedPublicGet, clearPublicGetCache } from './publicGetCache'

describe('public GET cache', () => {
  beforeEach(() => {
    clearPublicGetCache()
  })

  it('deduplicates identical in-flight requests', async () => {
    let calls = 0
    const loader = async () => {
      calls += 1
      await new Promise((resolve) => setTimeout(resolve, 20))
      return { ok: true }
    }
    const [first, second] = await Promise.all([
      cachedPublicGet('same', loader),
      cachedPublicGet('same', loader),
    ])
    assert.equal(calls, 1)
    assert.deepEqual(first, { ok: true })
    assert.deepEqual(second, { ok: true })
  })

  it('reuses a fresh successful response', async () => {
    let calls = 0
    const loader = async () => {
      calls += 1
      return calls
    }
    assert.equal(await cachedPublicGet('fresh', loader, undefined, 5_000), 1)
    assert.equal(await cachedPublicGet('fresh', loader, undefined, 5_000), 1)
    assert.equal(calls, 1)
  })
})
