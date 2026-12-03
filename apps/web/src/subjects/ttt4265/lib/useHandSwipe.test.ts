import { expect, test } from 'bun:test'
import pkg from '../../../../package.json'
import { MEDIAPIPE_VERSION } from './useHandSwipe'

test('WASM fra CDN har samme versjon som biblioteket', async () => {
  expect(pkg.dependencies['@mediapipe/tasks-vision']).toBe(MEDIAPIPE_VERSION)
  const installed = await Bun.file(new URL('../../../../node_modules/@mediapipe/tasks-vision/package.json', import.meta.url)).json()
  expect(installed.version).toBe(MEDIAPIPE_VERSION)
})
