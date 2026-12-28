import {copyFileSync} from 'node:fs'
copyFileSync('node_modules/phaser/dist/phaser.min.js','public/phaser.min.js')
export default {
  experimental: { cpus: 2 },
  poweredByHeader: false,
}
