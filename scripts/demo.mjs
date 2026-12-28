import { build } from 'esbuild'
import fs from 'node:fs'
import postcss from 'postcss'
import tailwind from 'tailwindcss'
const css = await postcss([tailwind]).process(fs.readFileSync('app/style.css', 'utf8'), {
  from: 'app/style.css',
})
const { outputFiles } = await build({
  entryPoints: ['src/offline.tsx'],
  bundle: true,
  write: false,
  jsx: 'automatic',
  minify: true,
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_OFFLINE': '"yes"',
    'process.env.NEXT_PUBLIC_SUPABASE_URL': 'undefined',
    'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': 'undefined',
  },
})
const script = (s) => '<script>' + s.replace(/<\/script/gi, '<\\/script') + '\n</script>'
fs.writeFileSync(
  'Demo.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>People of CMRTC · Local demo</title><style>' +
    css.css +
    '</style><body><div id="root"></div>' +
    script(fs.readFileSync('node_modules/phaser/dist/phaser.min.js','utf8')) +
    script(outputFiles[0].text) +
    '</body></html>',
)
