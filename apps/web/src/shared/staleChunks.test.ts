import { expect, test } from 'bun:test'
import { loadWithRetry } from './staleChunks'

test('prøver importen på nytt før den gir opp', async () => {
  let calls = 0
  const flaky = () => (++calls < 3 ? Promise.reject(new Error('500')) : Promise.resolve('ok'))
  expect(await loadWithRetry(flaky, [1, 1])).toBe('ok')
  expect(calls).toBe(3)

  calls = 0
  const broken = () => {
    calls++
    return Promise.reject(new Error('borte'))
  }
  await expect(loadWithRetry(broken, [1, 1])).rejects.toThrow('borte')
  expect(calls).toBe(3)
})
