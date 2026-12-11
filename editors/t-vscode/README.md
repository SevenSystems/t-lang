# T for VS Code

Syntax highlighting for [T](https://t-lang.dev), the compile-to-JavaScript language.

- Full highlighting: sigils (`#local`, `@member`, `@@static`), `:` / `::` assignment, `<-` / `<~` returns, `->` / `~>` functions, macros (`!name`), ranges, bitwise words.
- Strings with `<< >>` interpolation (nestable, multi-line, full code inside) and `<>` line interpolation.
- Nestable `<< >>` block comments, `<>` line comments, compiler warnings `<<? ?>>`.
- Toggle comment, bracket matching, indentation-based folding, tabs by default.

## Install

VS Code: Extensions panel → `...` → **Install from VSIX...** → pick `t-language-1.0.0.vsix`.

The grammar (`syntaxes/t.tmLanguage.json`) is a standard TextMate grammar and also works in:

- **JetBrains IDEs**: Settings → Editor → TextMate Bundles → `+` → select this folder.
- **Sublime Text**: copy `T.tmLanguage` into your `Packages/User` folder.
- Anything else that reads TextMate grammars (Shiki, GitHub-style highlighters, Nova, TextMate).

Note: `.t` is also used by Perl test files. If another extension claims `.t`, pick **T** in the language selector (bottom right) once.

## License

MIT
