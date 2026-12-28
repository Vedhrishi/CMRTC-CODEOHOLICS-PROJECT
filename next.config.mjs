import {copyFileSync, mkdirSync} from 'node:fs'
mkdirSync('public', {recursive: true})
copyFileSync('node_modules/phaser/dist/phaser.min.js','public/phaser.min.js')
export default {
  experimental: { cpus: 2 },
  poweredByHeader: false,
  // The older campus page needs the service role key. Without it, the front page opens the game.
  redirects: async () =>
    process.env.NODE_ENV === 'production' && !process.env.SUPABASE_SERVICE_ROLE_KEY
      ? [{ source: '/', destination: '/play', permanent: false }]
      : [],
}
