# T

T is a minimalist yet powerful language that compiles to readable JavaScript. The full documentation, with a live editor for every example, is at https://t-lang.dev.

## Contents

- `dist/t.js`: the compiler as a single file, for browsers and Node.
- `dist/tc.js`: command-line compiler (needs `t.js` next to it).
- `src/`: the compiler's source, written in T (`T.t`, `T.Tokenizer.t`, `T.Parser.t`, `T.Macros.t`). `dist/t.js` is built from it.
- `examples/`: the tutorial chapters from t-lang.dev as plain `.t` files, from "Hello World" to "Code Golf".
- `editors/t-vscode/`: syntax highlighting. The VS Code extension (`.vsix`, plus its source), a Sublime Text grammar (`T.tmLanguage`) and the plain TextMate grammar (`syntaxes/t.tmLanguage.json`) for any other editor.

## Compiling

With Node installed:

```
node dist/tc.js input.t output.js
```

Without `output.js`, the JavaScript goes to stdout. `import 'X'` loads `X.t` relative to the input file. Common browser globals (`window`, `document`, `fetch`, etc.) are known to the compiler; add others with `--globals a,b,c`.

In the browser, load `t.js` with a `<script>` tag. It defines a global `T` object containing the compiler.

## Building the compiler

The compiler compiles itself. Compile each file in `src/` (its debug output uses a few globals from my own runtime, hence `--globals`), then concatenate the results in this order to get a new `t.js`:

```
mkdir build
for f in T T.Tokenizer T.Parser T.Macros; do node dist/tc.js src/$f.t build/$f.js --globals log,randomSeed,keys,round; done
cat build/T.js build/T.Tokenizer.js build/T.Parser.js build/T.Macros.js > build/t.js
```

## License

MIT, see `LICENSE.txt`. Made by Alexander Ewering.
