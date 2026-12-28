import {copyFileSync, mkdirSync} from 'node:fs'
mkdirSync('public', {recursive: true})
copyFileSync('node_modules/phaser/dist/phaser.min.js','public/phaser.min.js')
export default {
  experimental: { cpus: 2 },
  poweredByHeader: false,
}
