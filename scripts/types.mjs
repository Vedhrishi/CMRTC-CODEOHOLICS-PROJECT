import { registerHooks } from 'node:module'
import ts from 'typescript'
import fs from 'node:fs'
registerHooks({
  resolve(id, ctx, next) {
    try {
      return next(id, ctx)
    } catch (err) {
      if (id.startsWith('.')) return next(id + '.ts', ctx)
      throw err
    }
  },
  load(url, ctx, next) {
    if (url.endsWith('.ts'))
      return {
        shortCircuit: true,
        format: 'module',
        source: ts.transpile(fs.readFileSync(new URL(url), 'utf8'), {
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.ESNext,
        }),
      }
    return next(url, ctx)
  },
})
