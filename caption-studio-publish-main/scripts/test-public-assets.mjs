import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { copyPublicAssets } from './public-assets.mjs'
import { checkPublicArtifact } from './check-public-artifact.mjs'

const root = await mkdtemp(path.join(tmpdir(), 'lekha-assets-'))
try {
  const input = path.join(root, 'public')
  const output = path.join(root, 'dist')
  await mkdir(path.join(input, 'landing'), { recursive: true })
  for (const file of ['robots.txt', 'launch-video.mp4', 'dev-sample.mov', '.env', 'landing/private.jpg', 'client.js.map']) {
    await writeFile(path.join(input, file), 'fixture')
  }
  await copyPublicAssets(input, output, { VITE_FIREBASE_AUTH_DOMAIN: 'demo.firebaseapp.com' })
  assert.deepEqual((await readdir(output)).sort(), ['landing', 'robots.txt'])
  assert.deepEqual(await readdir(path.join(output, 'landing')), [])
  await copyPublicAssets(input, output, {
    VITE_FIREBASE_AUTH_DOMAIN: 'app.example.invalid', VITE_FIREBASE_PROJECT_ID: 'demo',
    VITE_FIREBASE_API_KEY: 'public', SERVER_SECRET: 'never publish',
  })
  assert.deepEqual(JSON.parse(await readFile(path.join(output, '__/firebase/init.json'), 'utf8')), {
    authDomain: 'app.example.invalid', projectId: 'demo', apiKey: 'public',
  })
  await checkPublicArtifact(output)
  for (const [file, body] of [
    ['.env.local', 'private'], ['landing/out.js.map', '{}'], ['key.pem', 'private'],
    ['bundle.js', '//# sourceMappingURL=data:application/json;base64,e30='],
    ['config.json', 'ghp_' + 'a'.repeat(36)],
  ]) {
    await writeFile(path.join(output, file), body)
    await assert.rejects(checkPublicArtifact(output), /Unexpected public build entry|Possible credential/)
    await rm(path.join(output, file))
  }
} finally {
  await rm(root, { recursive: true, force: true })
}
console.log('Public asset filtering and artifact checks passed.')
