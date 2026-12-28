import {createHash} from 'node:crypto'
import {copyFileSync, mkdirSync, readdirSync, readFileSync} from 'node:fs'
mkdirSync('public', {recursive: true})
copyFileSync('node_modules/phaser/dist/phaser.min.js','public/phaser.min.js')
// Changes whenever a game file does, so browsers can keep the files and still never mix old ones with new code.
const files = createHash('sha256')
for (const f of readdirSync('public/game', {recursive: true, withFileTypes: true}).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`).sort()) files.update(f).update(readFileSync(f))
export default {
  env: { NEXT_PUBLIC_GAME_FILES: files.digest('hex').slice(0, 10) },
  headers: async () => [
    {
      source: '/game/:path*',
      has: [{ type: 'query', key: 'v' }],
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    },
  ],
  experimental: { cpus: 2 },
  poweredByHeader: false,
  // The older campus page needs the service role key. Without it, the front page opens the game.
  redirects: async () =>
    process.env.NODE_ENV === 'production' && !process.env.SUPABASE_SERVICE_ROLE_KEY
      ? [{ source: '/', destination: '/play', permanent: false }]
      : [],
}
