import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const forbiddenName = /^(?:\.env(?:\..*)?|\.git.*|\.npmrc|service-account.*|.*firebase-adminsdk.*|.*\.(?:map|pem|pfx|key|p12|sql|sqlite|bak|log|py|ts|tsx|jsx|zip))$/i
const privateMaterial = /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{30,}|(?:sk_live_|sk-proj-)[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16}|sourceMappingURL\s*=\s*data:/i
const binary = /\.(?:woff2?|ttf|otf|png|jpg|jpeg|webp|mp4|ico|avif)$/i

export async function checkPublicArtifact(root, relative = '') {
  for (const entry of await readdir(path.join(root, relative), { withFileTypes: true })) {
    const file = path.join(relative, entry.name)
    if (forbiddenName.test(entry.name) || (!entry.isFile() && !entry.isDirectory())) {
      throw new Error('Unexpected public build entry at ' + file)
    }
    if (entry.isDirectory()) {
      await checkPublicArtifact(root, file)
    } else if (!binary.test(file) && privateMaterial.test(await readFile(path.join(root, file), 'utf8'))) {
      // Never include matched content in CI output.
      throw new Error('Possible credential or inline source map in ' + file)
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await checkPublicArtifact(path.resolve(process.argv[2] || 'dist'))
  console.log('Public artifact checks passed.')
}
