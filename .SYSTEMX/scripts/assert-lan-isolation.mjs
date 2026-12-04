#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import ts from 'typescript'

const rootDir = process.cwd()
const distDir = join(rootDir, 'dist')
const readableExtensions = new Set(['.css', '.html', '.js', '.json', '.map', '.mjs', '.txt'])
const forbiddenNames = new Set(['Website_Dashboard.html', 'website_dashboard.html'])
const forbiddenMarkers = [
  '.SYSTEMX/LAN',
  '.SYSTEMX\\LAN',
  'SYSTEMX LAN Builder',
  'SYSTEMX Local Control',
  'systemx-preview-inspector',
  'data-systemx-component',
  'data-systemx-name',
  'data-systemx-region',
  'data-systemx-reusable',
  'data-systemx-source',
]

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = join(directory, entry.name)
    return entry.isDirectory() ? walk(target) : [target]
  })
}

// LAN paths and DOM marker names can appear as quoted documentation in the
// public FAQ. Exempt only a data-only chunk that exactly matches the catalog.
function assertPublicFaqChunk(contents) {
  const source = ts.createSourceFile('helpdesk-faq.js', contents, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  const [data, exported] = source.statements
  const declarations = data && ts.isVariableStatement(data) && data.declarationList.declarations
  const declaration = declarations?.[0]
  const exports = exported && ts.isExportDeclaration(exported) && !exported.moduleSpecifier
    && exported.exportClause && ts.isNamedExports(exported.exportClause) && exported.exportClause.elements
  if (source.parseDiagnostics.length || source.statements.length !== 2 || declarations?.length !== 1
    || !declaration?.initializer || !ts.isIdentifier(declaration.name) || exports?.length !== 1
    || (exports[0].propertyName ?? exports[0].name).text !== declaration.name.text) {
    throw new Error('The production Help Desk catalog chunk must contain only one data declaration and its export.')
  }
  function readLiteral(node) {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
    if (ts.isArrayLiteralExpression(node)) return node.elements.map(readLiteral)
    if (ts.isObjectLiteralExpression(node)) {
      const entries = node.properties.map(property => {
        if (!ts.isPropertyAssignment(property) || (!ts.isIdentifier(property.name) && !ts.isStringLiteral(property.name))) {
          throw new Error('The production Help Desk catalog contains a non-literal property.')
        }
        return [property.name.text, readLiteral(property.initializer)]
      })
      if (new Set(entries.map(([key]) => key)).size !== entries.length || entries.some(([key]) => key === '__proto__')) {
        throw new Error('The production Help Desk catalog contains an invalid property key.')
      }
      return Object.fromEntries(entries)
    }
    throw new Error('The production Help Desk catalog contains executable or unexpected data.')
  }
  const catalog = JSON.parse(readFileSync(join(rootDir, 'src/webappxai/helpdesk-faq.json'), 'utf8'))
  if (!isDeepStrictEqual(readLiteral(declaration.initializer), catalog)) {
    throw new Error('The production Help Desk catalog does not match its reviewed source.')
  }
}

if (!existsSync(distDir) || !statSync(distDir).isDirectory()) {
  throw new Error('Production dist directory does not exist. Run the public build first.')
}

for (const file of walk(distDir)) {
  const localPath = relative(distDir, file)
  const fileName = localPath.replaceAll('\\', '/').split('/').at(-1)
  if (fileName && forbiddenNames.has(fileName)) {
    throw new Error(`SYSTEMX LAN file leaked into dist: ${localPath}`)
  }
  if (!readableExtensions.has(extname(file).toLowerCase())) continue
  const contents = readFileSync(file, 'utf8')
  if (/^assets\/helpdesk-faq-[A-Za-z0-9_-]+\.js$/.test(localPath.replaceAll('\\', '/'))) {
    assertPublicFaqChunk(contents)
    continue
  }
  for (const marker of forbiddenMarkers) {
    if (contents.includes(marker)) {
      throw new Error(`SYSTEMX LAN marker "${marker}" leaked into dist: ${localPath}`)
    }
  }
}

console.log('[SYSTEMX] LAN production-isolation check passed.')
