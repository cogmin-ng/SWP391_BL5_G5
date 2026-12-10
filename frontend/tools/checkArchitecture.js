import { readdirSync, readFileSync } from 'node:fs'
import { posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontend = fileURLToPath(new URL('../', import.meta.url))
const javascript = /\.(?:js|jsx)$/
const typescript = /\.(?:ts|tsx|mts|cts)$/
const mockPath = /(?:^|\/)(?:__mocks__|mocks?)(?:\/|\.|$)/i
const entry = 'src/main.jsx'
const errors = []

function listFiles(directory) {
  return readdirSync(resolve(frontend, directory), { withFileTypes: true }).flatMap((file) => {
    const path = posix.join(directory, file.name)
    return file.isDirectory() ? listFiles(path) : [path]
  })
}

function importPaths(source, isCss) {
  if (isCss) {
    return [...source.matchAll(/@import\s+(?:url\(\s*)?(['"])([^'"]+)\1/g)].map((match) => match[2])
  }

  const declarations =
    /(?:^|;)\s*(?:import\s+(?:[\w$*{},\s]+\s+from\s+)?|export\s+(?:\*(?:\s+as\s+[\w$]+)?|\{[^}]*\})\s+from\s+)(['"])([^'"\r\n]+)\1/gm
  const dynamicImports = /\bimport\s*\(\s*(['"])([^'"\r\n]+)\1\s*\)/g
  return [...source.matchAll(declarations), ...source.matchAll(dynamicImports)].map((match) => match[2])
}

function localTarget(from, specifier) {
  const path = specifier.split(/[?#]/, 1)[0]
  if (path.startsWith('.')) return posix.normalize(posix.join(posix.dirname(from), path))
  if (path.startsWith('/src/')) return path.slice(1)
  return null
}

function layer(file) {
  const [, name, feature] = file.split('/')
  return { name, feature }
}

function checkBoundary(from, to) {
  const source = layer(from)
  const target = layer(to)
  if (source.name === 'shared' && ['app', 'features'].includes(target.name)) {
    errors.push(`${from} cannot import ${to} from shared`)
  }
  if (source.name === 'features' && target.name === 'app') {
    errors.push(`${from} cannot import ${to} from a feature`)
  }
  const sameFeature = source.name === 'features' && source.feature === target.feature
  if (target.name === 'features' && !sameFeature && to !== `src/features/${target.feature}/index.js`) {
    errors.push(`${from} must import the public index.js for ${target.feature} instead of ${to}`)
  }
}

const files = new Set(listFiles('src'))
const rootFiles = readdirSync(frontend, { withFileTypes: true })
  .filter((file) => file.isFile())
  .map((file) => file.name)

for (const file of [...files, ...rootFiles].sort()) {
  if (typescript.test(file) || /^tsconfig(?:\.[^.]+)*\.json$/.test(posix.basename(file))) {
    errors.push(`${file} is a TypeScript source or configuration file`)
  }
}
if (!files.has(entry)) errors.push(`Missing frontend entry ${entry}`)

const features = new Set()
const graph = new Map()
for (const file of [...files].sort()) {
  const sourceLayer = layer(file)
  if (sourceLayer.name === 'features' && file.split('/').length >= 4) features.add(sourceLayer.feature)
  if (mockPath.test(file)) errors.push(`${file} puts mock code inside the runtime source`)
  if (!javascript.test(file) && !file.endsWith('.css')) continue

  const source = readFileSync(resolve(frontend, file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/[^\r\n]*/gm, '')
  if (javascript.test(file) && !file.startsWith('src/shared/api/') && /\bfetch\s*\(/.test(source)) {
    errors.push(`${file} must use the shared HTTP client instead of calling fetch directly`)
  }

  const imports = []
  for (const specifier of importPaths(source, file.endsWith('.css'))) {
    if (mockPath.test(specifier)) errors.push(`${file} imports a runtime mock via ${specifier}`)
    const target = localTarget(file, specifier)
    if (!target) continue

    const resolved = [target, `${target}.js`, `${target}.jsx`, `${target}/index.js`]
      .find((candidate) => files.has(candidate))
    if (!resolved) {
      errors.push(`${file} has a missing or out-of-source import ${specifier}`)
      continue
    }
    checkBoundary(file, resolved)
    imports.push(resolved)
  }
  graph.set(file, imports)
}

for (const feature of [...features].sort()) {
  if (!files.has(`src/features/${feature}/index.js`)) {
    errors.push(`Feature ${feature} needs a public index.js`)
  }
}

const visited = new Set()
const stack = []
function visit(file) {
  const cycleStart = stack.indexOf(file)
  if (cycleStart >= 0) {
    errors.push(`Circular import: ${[...stack.slice(cycleStart), file].join(' → ')}`)
    return
  }
  if (visited.has(file)) return

  stack.push(file)
  for (const imported of graph.get(file) ?? []) visit(imported)
  stack.pop()
  visited.add(file)
}

if (files.has(entry)) visit(entry)
for (const file of graph.keys()) {
  if (javascript.test(file) && !visited.has(file)) errors.push(`${file} is not reachable from ${entry}`)
}
for (const file of graph.keys()) visit(file)

if (errors.length > 0) {
  for (const error of errors) console.error(`- ${error}`)
  process.exitCode = 1
} else {
  console.log(`Architecture check passed for ${graph.size} source and style modules.`)
}
