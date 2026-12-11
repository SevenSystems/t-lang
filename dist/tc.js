#!/usr/bin/env node
// T command-line compiler - https://t-lang.dev - MIT license
//   node tc.js input.t [output.js] [--globals a,b,c]
// Without output.js, the JavaScript goes to stdout. `import 'X'` loads X.t relative to the input file.
'use strict'
const fs = require('fs'), path = require('path')

require(path.join(__dirname, 't.js')) // defines globalThis.T

const args = process.argv.slice(2)
const globalsIndex = args.indexOf('--globals')
const extraGlobals = globalsIndex >= 0 ? args.splice(globalsIndex, 2)[1].split(',').filter(Boolean) : []
const [input, output] = args

if (!input) {
	console.error('usage: node tc.js input.t [output.js] [--globals a,b,c]')
	process.exit(2)
}

// common browser globals, so browser code compiles without --globals
const BROWSER_GLOBALS = 'window document navigator location history localStorage sessionStorage alert confirm prompt fetch Request Response Headers URL URLSearchParams FormData Blob File FileReader Image Audio AudioContext Event CustomEvent KeyboardEvent MouseEvent PointerEvent HTMLElement Element Node NodeList DOMParser XMLHttpRequest WebSocket Worker requestAnimationFrame cancelAnimationFrame getComputedStyle matchMedia innerWidth innerHeight devicePixelRatio scrollX scrollY scrollTo addEventListener removeEventListener postMessage performance crypto indexedDB caches screen open close print'.split(' ')

T.setGlobals([...Object.getOwnPropertyNames(globalThis), ...BROWSER_GLOBALS, ...extraGlobals])

// imports: every .t file below the input's directory, by path relative to it
const baseDir = path.dirname(path.resolve(input)), files = {}
const walk = (dir) => {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name)
		if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules') walk(p)
		else if (e.isFile() && e.name.endsWith('.t')) files[p] = { path: path.relative(baseDir, p), lines: fs.readFileSync(p, 'utf8').split('\n') }
	}
}
walk(baseDir)

let result
try {
	result = T.compile(fs.readFileSync(input, 'utf8'), { path: path.basename(input), files })
} catch (err) {
	result = err && err.message != null ? { error: err } : { error: { message: String(err) } }
}

const where = (e) => `${input}:${(e.row ?? -1) + 1}:${(e.col ?? -1) + 1}`

for (const w of (result && result.warnings) || []) {
	const e = w.warning || w
	console.error(`${where(e)}: warning: ${e.message}`)
}

if (!result || result.error || result.js == null) {
	const e = (result && result.error) || { message: 'no output' }
	console.error(`${where(e)}: error: ${e.message}`)
	process.exit(1)
}

if (output) fs.writeFileSync(output, result.js)
else process.stdout.write(result.js)
