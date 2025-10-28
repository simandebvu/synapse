import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import ts from 'typescript'

const projectRoot = process.cwd()

const resolveAlias = (specifier) => {
  if (specifier.startsWith('@/')) {
    const resolved = path.resolve(projectRoot, 'src', specifier.slice(2))
    return resolved
  }
  return null
}

export async function resolve(specifier, context, defaultResolve) {
  const aliasPath = resolveAlias(specifier)
  if (aliasPath) {
    const withExtension = aliasPath.endsWith('.ts') ? aliasPath : `${aliasPath}.ts`
    return defaultResolve(pathToFileURL(withExtension).href, context, defaultResolve)
  }

  if (specifier.startsWith('.') && !specifier.endsWith('.ts') && !specifier.endsWith('.js')) {
    const parentPath = fileURLToPath(context.parentURL)
    const resolved = path.resolve(path.dirname(parentPath), `${specifier}.ts`)
    return defaultResolve(pathToFileURL(resolved).href, context, defaultResolve)
  }

  return defaultResolve(specifier, context, defaultResolve)
}

export async function load(url, context, defaultLoad) {
  if (!url.endsWith('.ts')) {
    return defaultLoad(url, context, defaultLoad)
  }

  const filepath = fileURLToPath(url)
  const source = await readFile(filepath, 'utf8')

  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
      skipLibCheck: true,
      allowSyntheticDefaultImports: true,
      baseUrl: projectRoot,
      paths: { '@/*': ['src/*'] },
    },
    fileName: filepath,
  })

  return {
    format: 'module',
    source: transpiled.outputText,
    shortCircuit: true,
  }
}
