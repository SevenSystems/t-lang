// T compiler (https://t-lang.dev) - MIT license, see LICENSE.txt
// Built 2026-12-11 from T.js, T.Tokenizer.js, T.Parser.js, T.Macros.js
'use strict';

(function() {
	globalThis.T = Object.seal({

		// runtime state (modules are sealed, so these need declaring); @Debug is set by the debug runner, @Tests by its eval of Tests.t, @tokens by the Tokenizer
		tokens: undefined, files: undefined, path: undefined, Debug: undefined, Tests: undefined, Tokenizer: undefined, startTime: undefined, globals: undefined, warnings: undefined, needStaticVars: undefined, needRefVar: undefined, Macros: undefined, Parser: undefined, js: undefined,


		config: {
			__proto__: null,
			normalizeMultilineStrings: false,
			pureObjects: true,
			wrapper: true,
		},

		settings: {
			__proto__: null,
			warningUnknownGlobals: true,
		},


		openBracket: {
			__proto__: null,

			'(': '(',
			'{': '{',
			'[': '[',
			'<<': '<<',

			')': '(',
			'}': '{',
			']': '[',
			'>>': '<<',
		},


		// locals
		withVarName: 'with',
		resolveVarName: 'resolve',
		switchVarName: 'switch',
		eachVarName: 'each',

		// globals
		staticVarsName: '_static',
		refVarName: '_ref',

		input: null,
		output: null,


		// @files: Loom's App.project.files, for imports
		// @path: full path of the file that's being compiled, for relative path resolvement in @files
		compile: function($input, { files:$files, path:$path = '' } = {}) {

			T.files = $files;
			T.path = $path;

			if ((T.Debug!=null)) {
				randomSeed?.(0) ;// for always getting the same random numbers, for diffing (tests)
			};

			T.Tokenizer.input = $input;

			if ((T.Debug!=null)) {
				log('T.compile');
				T.startTime = performance.now();
			};

			if (! (T.globals!=null)) {
				T.setGlobals(Object.getOwnPropertyNames(globalThis));
			};

			T.warnings = [];
			T.needStaticVars = T.needRefVar = false;

			T.output = [];

			if (T.config.wrapper) {
				T.output.push({
						__proto__: null,
						token: null,
						text: "'use strict';\n\t\t\t\n(function() {",
						indentChange: +1
					}
				);
			};

			try {

				T.Tokenizer.tokenize();

				if (T.needStaticVars) {
					T.output.push({
							__proto__: null,
							token: null,
							text: `\n${((T.config.wrapper) ? "\t" : '')}let ${T.staticVarsName} = {};`
						}
					);
				};

				T.Macros.processMacros();
				T.Tokenizer.preprocessTokens();

				if (T.needRefVar) {
					T.output.push({
							__proto__: null,
							token: null,
							text: `\n\tlet ${T.refVarName} = undefined;`
						}
					);
				};

				if (T.needStaticVars || T.needRefVar) {
					T.output.push({ __proto__: null, token: null, text: "\n" });
				};

				T.Parser.parse();
			}

			catch ($err) {

				if ((T.Debug!=null)) {
					console.error($err);
				}
				else {
					return $err;
				}
			}

			if (T.config.wrapper) {
				T.output.push({
					__proto__: null,
					token: null,
					text: "\n})();",
					indentChange: -1,
				});
			};

			if ((T.Debug!=null)) {
				log(`T.compile  done in ${round(performance.now() - T.startTime)} ms`);
			};

			let $h = '';
			T.js = '';

			let $sourceMap = [];
			let $lineMap = [];
			let $mapLastRow =  0 ; let $mapLastCol = $mapLastRow;// backup when token isn't available

			let $indent = 0;
			let $protectedLines = { __proto__: null } ;// output lines that start inside a string or block comment

			let $movableLines = { __proto__: null } ;// comment lines that belong behind the closing brackets that follow them

			const each1 = T.output;
			for (let $index = 0; $index < each1.length; $index++) {
				let $token, $text, $indentChange, $endsStatement, $standaloneComment, $movableComment;
				({ token:$token, text:$text, indentChange:$indentChange, endsStatement:$endsStatement, standaloneComment:$standaloneComment, movableComment:$movableComment } = each1[$index]);

				try {

					if ($indentChange < 0) {
						$indent += $indentChange;
					};


					// we need the NEXT token already because we might be on the newline token that has the indent for the line that reduces the indent! 🥴
					let $nextToken = T.output[$index+1];
					let $nextIndentChange = $nextToken?.indentChange;

					// the "!= '\n'" part is impossible to explain, but it works, is necessary, and my gut knows why 😃
					let $incomingIndentChange = (($nextIndentChange < 0 && $nextToken.text[0] !== "\n") ?
						$nextIndentChange
					:
						0
					);
					let $lineIndent = $indent + $incomingIndentChange;

					if ($lineIndent < 0) {
						console.warn(`T.compile  lineIndent < 0  row ${$token?.row}  col ${$token?.col}`);
						$lineIndent = 0;
					};

					if ((($token!=null) &&
					($token.type !== 'string'/*
 | token.multiline
*/) &&
					($token.type !== 'comment'/*
 | not token.inline
*/)
					)) {
						$text = $text.replace(new RegExp('\\n', 'g'), "\n" + "\t".repeat($lineIndent));
					};


					// `},// comment` -> `},` and the comment on its own line
					if ($standaloneComment && T.js.slice(T.js.lastIndexOf("\n") + 1).trim() !== '') {
						$text = "\n" + "\t".repeat($lineIndent) + $text;
					};

					T.js += $text;

					if ($indentChange > 0) {
						$indent += $indentChange;
					};

					const each2 = $text;
					for (let index = 0; index < each2.length; index++) {
						let $char = each2[index];

						if ($char === "\n") {

							$sourceMap.push($lineMap);
							$lineMap = [];

							if ($token?.type === 'string' || ($token?.type === 'comment' && ! $token.inline)) {
								$protectedLines[$sourceMap.length] = true;
							}
						}

						else {

							let $row = $mapLastRow;
							let $col = $mapLastCol;

							if (($token?.row!=null)) {
								$row = $mapLastRow = $token.row - 1;
							};

							if (($token?.col!=null)) {
								$col = $mapLastCol = $token.col - 1;
							};

							$lineMap.push([$row, $col]);
						}
					}

					if ($movableComment) {
						$movableLines[$sourceMap.length] = true;
					};

					if ((T.Debug!=null)) {
						$h += T.Debug.outputTokenH({ __proto__: null, text:$text, token:$token, endsStatement:$endsStatement });
					};
				}

				catch ($err) {

					console.log('Internal compiler error');
					console.log($err);
					console.log(T.output[$index]);
				}
			}

			T.js = T.blankLinesAfterClosers(T.js, $sourceMap, $protectedLines, $movableLines);

			if ((T.Debug!=null)) {
				T.Debug.debugOutput({ __proto__: null, h:$h, js:T.js });
			};

			return { __proto__: null, js:T.js, warnings:T.warnings, sourceMap:$sourceMap };
		},


		// cosmetics: blank lines (and comment lines marked movable) in front of a line of closing brackets move behind it
		// (they separate the block from the next statement in the T source, but the block only closes when that statement arrives),
		// moved comments take the indent of the line they end up in front of, blank lines lose their indentation, at most 2 follow each other

		// #sourceMap (one entry per line, the last line has none) is reordered with the lines
		blankLinesAfterClosers: function($js, $sourceMap, $protectedLines, $movableLines) {

			let $closerRegExp = new RegExp('^\\s*([}\\])]+[,;]?\\s*)+$') ;// raw string: single backslashes
			let $lines = $js.split("\n");
			let $maps = [... $sourceMap, []];
			let $outLines = [];
			let $outMaps = [];
			let $pending = [] ;// { line, map, blank }
			let $blanks = 0;

			let $flush = function($indent) {
				const each3 = $pending;
				for (let index = 0; index < each3.length; index++) {
					let $p = each3[index];
					$outLines.push((($p.blank) ? '' : $indent + $p.line.trimStart()));
					$outMaps.push($p.map);
				}
				$pending = [];
				$blanks = 0;
			}

			const each4 = $lines;
			for (let $row = 0; $row < each4.length; $row++) {
				let $line = each4[$row];

				switch (true) {

					case $protectedLines[$row]: {
						$flush($line.match(new RegExp('^\\s*'))[0]);
						$outLines.push($line);
						$outMaps.push($maps[$row]);
					}

					break;
					case $line.trim() === '': {
						if ($blanks < 2) {
							$pending.push({ __proto__: null, line:$line, map: $maps[$row], blank: true });
						};
						$blanks += 1;
					}

					break;
					case $movableLines[$row]: {
						$pending.push({ __proto__: null, line:$line, map: $maps[$row], blank: false });
						$blanks = 0;
					}

					break;
					case $closerRegExp.test($line): {
						$outLines.push($line);
						$outMaps.push($maps[$row]);
					}

					break;
					default: {
						$flush($line.match(new RegExp('^\\s*'))[0]);
						$outLines.push($line);
						$outMaps.push($maps[$row]);
					}

					break;
				}
			}
			$flush('');
			$outMaps.pop();

			$sourceMap.length = 0;
			$sourceMap.push(... $outMaps);

			return $outLines.join("\n");
		},


		warning: function($message, { row:$row, col:$col } = {}) {

			let $warning = T.error($message, { __proto__: null, row:$row, col:$col, warning: true });
			T.warnings.push($warning);
		},


		error: function($message, { row:$row, col:$col, warning:$warning = false } = {}) {

			let $type = ((($warning) ? 'warning' : 'error'));

			$row ??= (T.Parser.token?.row ?? T.Tokenizer.row);
			$col ??= (T.Parser.token?.col ?? T.Tokenizer.col);

			let $errorContext = { __proto__: null, type: 'file' };

			if ((T.Parser.context!=null)) {
				const each5 = T.Parser.context;
				for (let index = 0; index < each5.length; index++) {
					let $context = each5[index];
					if ((! ['bracket'].includes($context.type))) {
						$errorContext = $context;
						break;
					};
				}
			};

			let $text = `In ${$errorContext.type}: ${$message}`;
			let $err = { __proto__: null, [`${$type}`]: { __proto__: null, message: $text, row: ($row-1), col: ($col-1) } };

			if ($warning) {

				if ((T.Debug!=null)) {
					log($err[$type]);
				};

				return $err;
			}

			else {

				if ((T.Debug!=null) && (T.Parser.context!=null)) {

					log('--- context ---');
					log(T.Parser.context);

					if ((T.Parser.leftContext!=null)) {
						log('--- leftContext ---');
						log(T.Parser.leftContext);
					};
				};

				throw ((((T.Debug!=null)) ? $err[$type] : $err));
			}
		},


		setGlobals: function($globals) {

			T.globals = [... $globals, T.refVarName];
		},
	})


})();
'use strict';

(function() {
	let _ref = undefined;

	globalThis.T.Tokenizer = Object.seal({

		// runtime state (modules are sealed, so these need declaring)
		context: undefined, pos: undefined, row: undefined, col: undefined, input: undefined,


		whiteSpace: " \t\r",

		identifierChars: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_$öäüÖÄÜßáéíóúàèìòùÁÉÍÓÚÀÈÌÒÙñÑ!',

		keywords: ['if','then','each','yes','no','else','in','switch','break','macro','loop','while','do','when','not','delete','new','by','as','with','undefined','skip','catch','try','none','async','await','throw', 'typeof','instanceof','require','import','module','bit', 'this', 'BREAK'],


		tokenize: function() {

			T.Tokenizer.context = [];
			T.tokens = [];

			let $skipChars = 0;

			T.Tokenizer.pos = null;
			T.Tokenizer.row = 1;
			T.Tokenizer.col = 0;

			let $enterContext = function($state) {

				const with1 = $state;

				with1.value = '';

				T.Tokenizer.context.unshift($state);
			}

			let $leaveContext = function() {
				T.Tokenizer.context.shift();
			}

			let $skip = function($skip) {
				$skipChars = $skip;
			}


			// necessary for parser to recognize first line as new line
			T.Tokenizer.addToken({ __proto__: null, type: 'newline', indent: 0 });

			$enterContext({ __proto__: null, type: 'global' });

			let $pos = -1;

			while ($pos < T.Tokenizer.input.length) {
				$pos += 1;

				T.Tokenizer.pos = $pos;

				let $char = T.Tokenizer.input[$pos];
				let $lastChar = T.Tokenizer.input[$pos-1];
				let $nextChar = T.Tokenizer.input[$pos+1];
				let $nextNextChar = T.Tokenizer.input[$pos+2];

				if ($lastChar === "\n") {
					T.Tokenizer.row += 1;
					T.Tokenizer.col = 1;
				}
				else {
					T.Tokenizer.col += 1;
				}

				if ($skipChars) {
					$skipChars -= 1;
					continue;
				};

				//// leaves
				//// has to be 'if' because multiple contexts can be left at once
				//// have to be in the order in which they can be left


				// leave newline?
				if (T.Tokenizer.context[0].type === 'newline' && $char !== "\t") {

					if ($char === ' ') {
						T.error('Space in indentation');
					};

					T.Tokenizer.addToken({ __proto__: null, type: 'newline', indent: T.Tokenizer.context[0].indent });
					$leaveContext();
				};


				// leave string?
				if (T.Tokenizer.context[0].type === 'string' && $char === T.Tokenizer.context[0].quote && ! T.Tokenizer.escaped()) {

					let $triple = ($nextChar === (_ref = $nextNextChar) && _ref === $char);

					if ($triple) {
						$skip(2);
					};

					if (T.Tokenizer.context[0].multiline === $triple) {

						let $isImport = false;
						let $done = false;

						const each2 = T.tokens;
						for (let $index = each2.length-1; $index >= 0; $index--) {
							let $token = each2[$index];
							if (!( ! $done)) continue;

							switch ($token.type) {
								case 'space': case 'comment': {
									null;
								}
								break;
								case 'keyword': {
									if ($token.value === 'import') {
										T.tokens.splice($index, (((T.tokens[$index+1].type === 'space') ? 2 : 1)));
										$done = $isImport = true;
									}
								}
								break;
								default: {
									$done = true;
								}

								break;
							}
						}
						if ($isImport) {

							let $path = T.Tokenizer.context[0].value;

							if ((! $path.includes('.'))) {
								$path += '.t';
							};

							let $indent = 0;

							const each3 = T.tokens;
							for (let index = each3.length-1; index >= 0; index--) {
								let $token = each3[index];
								if ($token.type === 'newline') {
									$indent = $token.indent;
									break;
								};
							}

							let $levelsUp = ($path.match(new RegExp('\\.\\.\\/', 'g'))?.length ?? 0);
							$path = $path.replace(new RegExp('\\.\\.\\/', 'g'), '');

							let $myPath = T.path.split('/').slice(0, -($levelsUp+1)).join('/') + '/';

							if ($myPath === '/') {
								$myPath = '';
							};

							let $found = false;

							const each4 = T.files;
							for (let key in each4) {
								let $file = each4[key];
								if ($file.path === $myPath + $path) {
									$found = true;

									// while we tokenize the imported stuff, it is NOT IN THE ORIGINAL SOURCE FILE so we have to correct our row counting for the source map etc.!
									T.Tokenizer.row -= $file.lines.length + 1;

									let $text = $file.lines.map(function($line) { return( (("\t".repeat($indent)) + $line)) }).join("\n");
									T.Tokenizer.input = T.Tokenizer.input.slice(0, $pos + 1) + "\n" + $text + "\n" + T.Tokenizer.input.slice($pos+1);
									break;
								};
							}

							if (! $found) {
								T.error(`import '${$path}' not found`);
							}
						}

						else {

							T.Tokenizer.addToken({ __proto__: null, type: 'string', value: T.Tokenizer.context[0].value, quote: T.Tokenizer.context[0].quote, multiline: T.Tokenizer.context[0].multiline });
						}

						$leaveContext();
						continue;
					};
				};


				// leave comment inline?
				if (T.Tokenizer.context[0].type === 'comment' && T.Tokenizer.context[0].inline && $char === "\n") {

					T.Tokenizer.addToken({ __proto__: null, type: 'comment', value: T.Tokenizer.context[0].value, inline: true });
					$leaveContext();
				};


				// leave comment?
				if (T.Tokenizer.context[0].type === 'comment' && (! T.Tokenizer.context[0].inline) && $char === '>' && $nextChar === '>') {

					T.Tokenizer.context[0].level -= 1;

					if (T.Tokenizer.context[0].level < 0) {
						$skip(1);
						T.Tokenizer.addToken({ __proto__: null, type: 'comment', value: T.Tokenizer.context[0].value });
						$leaveContext();
						continue ;// necessary so we don't treat a single '>>' as 'comment end' -> 'interpolation end'
					};
				};


				// leave identifier?
				if (T.Tokenizer.context[0].type === 'identifier' && (! T.Tokenizer.identifierChars.includes($char))) {

					let $identifier = T.Tokenizer.context[0].value;

					let $type = ((((! ['dot', '#', '@', '@@'].includes(T.tokens.at(-1).type))) && (T.Tokenizer.keywords.includes($identifier))) ?
						'keyword'
					:
						'identifier'
					);
					T.Tokenizer.addToken({ __proto__: null, type:$type, value: $identifier, col: (T.Tokenizer.col-$identifier.length) });

					$leaveContext();
				};


				// leave number?
				if (T.Tokenizer.context[0].type === 'number' && (((! '0123456789.exabcdef'.includes($char))) || /*
 range 
*/ $char === '.' && $nextChar === '.')) {

					T.Tokenizer.addToken({ __proto__: null, type: 'number', value: T.Tokenizer.context[0].value });
					$leaveContext();
				};


				// leave space?
				if (T.Tokenizer.context[0].type === 'space' && (! T.Tokenizer.whiteSpace.includes($char))) {

					// skip trailing space
					if ($char !== "\n") {
						T.Tokenizer.addToken({ __proto__: null, type: 'space', length: T.Tokenizer.context[0].length, value: T.Tokenizer.context[0].value });
					};

					$leaveContext();
				};


				// leave interpolation inline?
				if (T.Tokenizer.context[0].type === 'interpolation' && T.Tokenizer.context[0].inline && $char === "\n") {

					T.Tokenizer.addToken({ __proto__: null, type: 'interpolation end' });
					$leaveContext();
					T.Tokenizer.context[0].value = '' ;// old context is reused for rest of string
				};


				// leave interpolation?
				if ($char === '>' && $nextChar === '>' && ! T.Tokenizer.escaped()) {

					switch (true) {

						case T.Tokenizer.context[0].type === 'interpolation': {

							T.Tokenizer.addToken({ __proto__: null, type: 'interpolation end' });
							$skip(1);
							$leaveContext();
							T.Tokenizer.context[0].value = '' ;// old context is reused for rest of string
						}

						break;
						case T.Tokenizer.context[0].type === 'string' && T.Tokenizer.context[0].quote === "'": {
							null;
						}

						break;
						case T.Tokenizer.context[0].type === 'comment': {
							null;
						}

						break;
						default: {

							T.error("Unexpected '\>>' outside interpolation");
						}

						break;
					}
				};
				if ($skipChars > 0) {
					continue;
				};

				//// enters

				switch (true) {

					// enter comment?
					case ['global', 'interpolation'].includes(T.Tokenizer.context[0].type) && $char === '<' && (['<', '>'].includes($nextChar)): {
						$enterContext({ __proto__: null, type: 'comment', inline: ($nextChar === '>'), level: 0 });
						$skip(1);
					}


					break;
					// enter nested comment?
					case T.Tokenizer.context[0].type === 'comment' && (! T.Tokenizer.context[0].inline) && $char === '<' && $nextChar === '<': {
						T.Tokenizer.context[0].level += 1;
						$skip(2);
					}


					break;
					// enter newline?
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === "\n": {
						$enterContext({ __proto__: null, type: 'newline', indent: 0 });
						continue;
					}


					break;
					// enter string?
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && ['"', "'"].includes($char): {

						if ($nextChar === (_ref = $nextNextChar) && _ref === $char) {
							$enterContext({ __proto__: null, type: 'string', quote: $char, multiline: true });
							$skip(2) ;
						}// skip rest of quotes
						else {
							$enterContext({ __proto__: null, type: 'string', quote: $char, multiline: false });
							continue ;// skip quote
						}
					}


					break;
					// enter interpolation?
					case T.Tokenizer.context[0].type === 'string' && T.Tokenizer.context[0].quote !== "'" && $char === '<' && (['<', '>'].includes($nextChar)) && ! T.Tokenizer.escaped(): {
						let $inline = ($nextChar === '>');
						T.Tokenizer.addToken({ __proto__: null, type: 'string', value: T.Tokenizer.context[0].value, quote: T.Tokenizer.context[0].quote, multiline: T.Tokenizer.context[0].multiline });
						$enterContext({ __proto__: null, type: 'interpolation', inline:$inline });
						$skip(1);
						T.Tokenizer.addToken({ __proto__: null, type: 'interpolation start', inline:$inline });
					}


					break;
					// enter space?
					case (! ['comment', 'string', 'space', 'newline'].includes(T.Tokenizer.context[0].type)) && T.Tokenizer.whiteSpace.includes($char): {
						if ($lastChar === "\n") {
							T.error('Space in indentation');
						}
						else {
							$enterContext({ __proto__: null, type: 'space', length: 0 });
						}
					}


					break;
					// enter identifier?
					case (! ['comment', 'string', 'identifier', 'number'].includes(T.Tokenizer.context[0].type)) && T.Tokenizer.identifierChars.includes($char) && (! '0123456789+-'.includes($char)) && $nextChar !== '=': {
						$enterContext({ __proto__: null, type: 'identifier' });
					}


					break;
					// enter number?
					case (! ['comment', 'string', 'identifier', 'number'].includes(T.Tokenizer.context[0].type)) && '0123456789'.includes($char): {
						$enterContext({ __proto__: null, type: 'number' });
					}

					break;
				}
				if ($skipChars > 0) {
					continue;
				};

				//// handle current state

				switch (true) {

					case T.Tokenizer.context[0].type === 'newline': {
						T.Tokenizer.context[0].indent += 1;
					}

					break;
					case T.Tokenizer.context[0].type === 'space': {

						T.Tokenizer.context[0].length += 1;
						T.Tokenizer.context[0].value += $char;
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === ':': {
						switch (true) {

							case '+-*/%?'.includes($lastChar): {

								if ($nextChar === ':') {
									T.error("Unexpected '::' in assignment operator");
								};

								T.Tokenizer.addToken({ __proto__: null, type: 'assignment', operator: $lastChar });
							}

							break;
							case $nextChar === ':': {
								T.Tokenizer.addToken({ __proto__: null, type: 'assignment' });
								$skip(1);
							}

							break;
							default: {
								T.Tokenizer.addToken({ __proto__: null, type: 'declaration' });
							}

							break;
						}
					}
					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === '~' && $lastChar !== '<' && $nextChar !== '>': {
						T.Tokenizer.addToken({ __proto__: null, type: 'await' });
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && ['-', '~', '='].includes($char) && $nextChar === '>': {

						if ($char === '=') {
							T.error("Legacy use of '=>'");
						};

						let $isAsync = ($char === '~');

						T.Tokenizer.addToken({ __proto__: null, type: 'function', isAsync:$isAsync });
						$skip(1);
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === '<' && $lastChar !== '.' && ['-', '~'].includes($nextChar): {
						T.Tokenizer.addToken({ __proto__: null, type: 'return', isAsync: ($nextChar === '~') });
						$skip(1);
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === '!' && $nextChar === '=': {
						T.Tokenizer.addToken({ __proto__: null, type: 'comparison', value: '!=' });
						$skip(1);
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === '=': {

						if ($nextChar === '=') {
							T.error("Unexpected '==', '=' intended?");
						};

						T.Tokenizer.addToken({ __proto__: null, type: 'comparison', value: '=' });
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === '>': {
						switch ($nextChar) {
							case '=': {
								T.Tokenizer.addToken({ __proto__: null, type: 'comparison', value: '>=' });
								$skip(1);
							}
							break;
							case '>': {
								T.error("Unexpected '\>>'");
							}
							break;
							default: {
								T.Tokenizer.addToken({ __proto__: null, type: 'comparison', value: '>' });
							}

							break;
						}
					}
					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === '<': {
						switch (true) {
							case $nextChar === '=': {
								T.Tokenizer.addToken({ __proto__: null, type: 'comparison', value: '<=' });
								$skip(1);
							}
							break;
							case T.tokens.at(-1).type === 'range': {
								T.tokens.at(-1).exclusive = true;
							}
							break;
							case T.tokens.at(-1).type === 'space' && T.tokens.at(-2).type === 'range': {
								T.tokens.pop();
								T.tokens.at(-1).exclusive = true;
							}
							break;
							default: {
								T.Tokenizer.addToken({ __proto__: null, type: 'comparison', value: '<' });
							}

							break;
						}
					}
					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && '+-*/%'.includes($char) && $nextChar !== ':': {

						switch (true) {

							case $char === (_ref = $nextChar) && _ref === '*': {

								T.Tokenizer.addToken({ __proto__: null, type: 'operator', value: '**' });
								$skip(1);
							}

							break;
							case $char === (_ref = $nextChar) && _ref === '/': {

								T.Tokenizer.addToken({ __proto__: null, type: 'operator', value: '//' });
								$skip(1);
							}

							break;
							case ['+', '-'].includes($char) && $nextChar === $char: {

								T.error(`Illegal operator '${$char}${$char}', '${$char}: 1' intended?`);
							}

							break;
							case $nextChar === '=': {

								T.error(`Illegal operator '${$char}${$nextChar}', '${$char}:' intended?`);
							}

							break;
							default: {

								T.Tokenizer.addToken({ __proto__: null, type: 'operator', value: $char });
							}

							break;
						}
					}
					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && '&|?^'.includes($char) && $nextChar !== ':': {
						switch ($nextChar) {
							case '.': {
								T.Tokenizer.addToken({ __proto__: null, type: 'dot', value: '?.' });
								$skip(1);
							}
							break;
							case $char: {
								T.error(`Invalid operator '${$char}${$char}', '${$char}' intended?`);
							}
							break;
							default: {
								T.Tokenizer.addToken({ __proto__: null, type: 'operator', value: $char });
							}

							break;
						}
					}
					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === ',': {
						T.Tokenizer.addToken({ __proto__: null, type: 'comma', value: $char });
					}

					break;
					case (! ['comment', 'string', 'number'].includes(T.Tokenizer.context[0].type)) && $char === '.': {
						if ($nextChar === '.') {
							if ($nextNextChar === '.') {
								T.error("Legacy '...' operator, spread ('each') or exclusive range ('..<') intended?");
							}
							else {
								T.Tokenizer.addToken({ __proto__: null, type: 'range', exclusive: false });
								$skip(1);
							}
						}
						else {
							T.Tokenizer.addToken({ __proto__: null, type: 'dot', value: '.' });
						}
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && '({['.includes($char): {
						T.Tokenizer.addToken({ __proto__: null, type: 'bracket', side: 'open', value: $char });
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && ']})'.includes($char): {
						T.Tokenizer.addToken({ __proto__: null, type: 'bracket', side: 'close', value: $char });
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === '@': {

						if ($nextChar === '@') {

							if (! T.needStaticVars) {
								T.needStaticVars = true;
							};

							T.Tokenizer.addToken({ __proto__: null, type: '@@', value: '@@' });
							$skip(1);
						}

						else {

							T.Tokenizer.addToken({ __proto__: null, type: '@', value: '@' });
						}
					}

					break;
					case (! ['comment', 'string'].includes(T.Tokenizer.context[0].type)) && $char === '#': {
						T.Tokenizer.addToken({ __proto__: null, type: '#', value: '#' });
					}

					break;
					case T.Tokenizer.context[0].type === 'string': {

						switch (true) {
							// skip escape for quote (but not an escaped backslash before the closing quote: "\\")
							case $char === "\\" && $nextChar === T.Tokenizer.context[0].quote && ! T.Tokenizer.escaped(): {
								null;
							}
							break;
							case $char === "\n" && ! T.Tokenizer.context[0].multiline: {
								T.error('Newline in string');
							}
							break;
							default: {
								T.Tokenizer.context[0].value += $char;
							}

							break;
						}
					}
					break;
					default: {

						T.Tokenizer.context[0].value += $char;
					}

					break;
				}
			}
			T.Tokenizer.addToken({ __proto__: null, type: 'newline', indent: 0 });

			// check bracket nesting

			// interpolation matching is not fully effective due to tokens being generated depending on string/interpolation context, but... could be fixed in the future.

			{
			 // forward

				let $brackets = { __proto__: null, '(': 0, '[': 0, '{': 0, '<<': 0 };

				const each5 = T.tokens;
				for (let index = 0; index < each5.length; index++) {
					let $token = each5[index];
					const switch6 = $token.type;
					if (!( ['bracket', 'interpolation start', 'interpolation end'].includes($token.type))) continue;


					let $bracket = (
						switch6 === 'bracket' ?
							T.openBracket[$token.value]
						:
						switch6 === 'interpolation start' || switch6 === 'interpolation end' ?
							'<<'

						:
						undefined
					);
					const switch7 = $token.side;
					const switch8 = $token.type;
					$brackets[$bracket] += (
						switch7 === 'open' ?
							+1
						:
						switch7 === 'close' ?
							-1
						:

						(
							switch8 === 'interpolation start' ?
								+1
							:
							switch8 === 'interpolation end' ?
								-1

							:
							undefined
						)
					);
					if ($brackets[$bracket] < 0) {
						T.error(`Unmatched ${(($token.type === 'bracket') ? `'${$token.value}'` : $token.type)}`);
					};
				}
			}

			{
			 // backward

				let $brackets = { __proto__: null, '(': 0, '[': 0, '{': 0, '<<': 0 };

				const each9 = T.tokens;
				for (let index = each9.length-1; index >= 0; index--) {
					let $token = each9[index];
					const switch10 = $token.type;
					if (!( ['bracket', 'interpolation start', 'interpolation end'].includes($token.type))) continue;


					let $bracket = (
						switch10 === 'bracket' ?
							T.openBracket[$token.value]
						:
						switch10 === 'interpolation start' || switch10 === 'interpolation end' ?
							'<<'

						:
						undefined
					);
					const switch11 = $token.side;
					const switch12 = $token.type;
					$brackets[$bracket] -= (
						switch11 === 'open' ?
							+1
						:
						switch11 === 'close' ?
							-1
						:

						(
							switch12 === 'interpolation start' ?
								+1
							:
							switch12 === 'interpolation end' ?
								-1

							:
							undefined
						)
					);
					if ($brackets[$bracket] < 0) {
						T.error(`Unmatched ${(($token.type === 'bracket') ? `'${$token.value}'` : $token.type)}`);
					};
				}
			}

			//

			if ((T.Debug!=null)) {
				log(`T.tokenize  ${T.tokens.length} tokens`);
			};
		},


		preprocessTokens: function() {

			const each13 = T.tokens;
			for (let $tokenIndex = each13.length-1; $tokenIndex >= 0; $tokenIndex--) {
				let $token = each13[$tokenIndex];

				// convert ~> to -> async ->
				if ($token.type === 'function' && $token.isAsync) {
					T.Tokenizer.addToken({ __proto__: null, type: 'space', value: ' ', length: 1 }, $tokenIndex+1);
					T.Tokenizer.addToken({ __proto__: null, type: 'keyword', value: 'async' }, $tokenIndex+2);
					T.Tokenizer.addToken({ __proto__: null, type: 'space', value: ' ', length: 1 }, $tokenIndex+3);
					T.Tokenizer.addToken({ __proto__: null, type: 'function' }, $tokenIndex+4);
				};


				// convert <~ to async <-
				if ($token.type === 'return' && $token.isAsync) {
					T.Tokenizer.addToken({ __proto__: null, type: 'keyword', value: 'async' }, $tokenIndex+0);
					T.Tokenizer.addToken({ __proto__: null, type: 'space', value: ' ', length: 1 }, $tokenIndex+1);
				};
			}


			// convert `//` to `**(1/...)`
			const each14 = T.tokens;
			for (let $tokenIndex = each14.length-1; $tokenIndex >= 0; $tokenIndex--) {
				let $token = each14[$tokenIndex];

				if ($token.type === 'operator' && $token.value === '//') {

					let $nextToken = T.tokens[$tokenIndex+1];

					let $offset = (($nextToken?.type === 'space') ?
						$nextToken.length
					:
						0
					);
					let $denom = T.Tokenizer.findExpressionOrValue({ __proto__: null, tokenIndex:$tokenIndex, dir: +1, mode: 'value', trim: false });
					T.Tokenizer.addToken({ __proto__: null, type: 'bracket', value: ')', side: 'close' }, $tokenIndex + $denom.length + 1);

					T.Tokenizer.addToken({ __proto__: null, type: 'bracket', value: '(', side: 'open' }, $tokenIndex+$offset+1);
					T.Tokenizer.addToken({ __proto__: null, type: 'number', value: '1' }, $tokenIndex+$offset+2);
					T.Tokenizer.addToken({ __proto__: null, type: 'operator', value: '/' }, $tokenIndex+$offset+3);

					$token.value = '**';
				};
			}

			// convert chained comparisons

			let $tokenIndex = 0;

			while ($tokenIndex < T.tokens.length-1) {
				$tokenIndex += 1;

				let $token = T.tokens[$tokenIndex];

				if ($token.type !== 'comparison') {
					continue;
				};

				let $chained = false;
				let $brackets = { __proto__: null, '(': 0, '[': 0, '{': 0 };
				let $lastTokenIndex = null;

				for (let $peekTokenIndex = ($tokenIndex+1); $peekTokenIndex < (T.tokens.length); $peekTokenIndex++) {

					let $peekToken = T.tokens[$peekTokenIndex];

					let $noBrackets = ($brackets['('] === (_ref = $brackets['[']) && _ref === (_ref = $brackets['{']) && _ref === 0);
					let $done = false;

					switch ($peekToken.type) {

						case 'newline': case 'interpolation end': case 'comma': {

							if ($noBrackets) {
								$done = true;
							};
						}

						break;
						case 'keyword': {

							if ($noBrackets) {
								if (['then', 'else'].includes($peekToken.value)) {
									$done = true;
								};
							};
						}

						break;
						case 'bracket': {

							let $bracket = T.openBracket[$peekToken.value];
							$brackets[$bracket] += ((($peekToken.side === 'open') ? +1 : -1));

							if ($brackets[$bracket] < 0) {
								$done = true;
							};
						}

						break;
						case 'operator': {

							if ($noBrackets) {
								$done = true;
							};
						}

						break;
						case 'comparison': {

							if ($noBrackets) {
								$chained = true;
								$lastTokenIndex = $peekTokenIndex;
								$done = true;
							};
						}

						break;
					}
					if ($done) {
						break;
					};
				}

				if ($chained) {

					if (! T.needRefVar) {
						T.needRefVar = true;
					};

					$tokenIndex += 1;

					T.Tokenizer.addToken({ __proto__: null, type: 'space', value: ' ', length: 1 }, $tokenIndex);
					T.Tokenizer.addToken({ __proto__: null, type: 'bracket', value: '(', side: 'open' }, $tokenIndex+1);
					T.Tokenizer.addToken({ __proto__: null, type: 'identifier', value: T.refVarName }, $tokenIndex+2);
					T.Tokenizer.addToken({ __proto__: null, type: 'space', value: ' ', length: 1 }, $tokenIndex+3);
					T.Tokenizer.addToken({ __proto__: null, type: 'assignment' }, $tokenIndex+4);
					$tokenIndex += 5;

					let $oldLength = T.tokens.length;

					T.Tokenizer.addToken({ __proto__: null, type: 'bracket', value: ')', side: 'close' }, $lastTokenIndex+4);
					T.Tokenizer.addToken({ __proto__: null, type: 'space', value: ' ', length: 1 }, $lastTokenIndex+5);
					T.Tokenizer.addToken({ __proto__: null, type: 'operator', value: '&' }, $lastTokenIndex+6);
					T.Tokenizer.addToken({ __proto__: null, type: 'space', value: ' ', length: 1 }, $lastTokenIndex+7);
					T.Tokenizer.addToken({ __proto__: null, type: 'identifier', value: T.refVarName }, $lastTokenIndex+8);

					// trust me, this is correct and enables arbitrary length chains without recursion 🚽
					$tokenIndex += T.tokens.length - $oldLength;
				};
			}

			// wrap existential (foo?) in parenthesis

			$tokenIndex = 0;

			while (true) {

				let $token = T.tokens[$tokenIndex];

				if ($token.type === 'operator' && $token.value === '?' && T.tokens[$tokenIndex-1].type !== 'space' && ! (T.tokens[$tokenIndex+1].type === 'bracket' && ['(', '['].includes(T.tokens[$tokenIndex+1].value))) {

					T.tokens.splice($tokenIndex+1, 0, {
						__proto__: null,
						type: 'bracket',
						value: ')',
						side: 'close'
					}
					);

					let $left = T.Tokenizer.findExpressionOrValue({ __proto__: null, dir: -1, tokenIndex:$tokenIndex, mode: 'value' });

					T.tokens.splice($tokenIndex-$left.length, 0, {
						__proto__: null,
						type: 'bracket',
						value: '(',
						side: 'open'
					}
					);

					$tokenIndex += 2;
				};

				$tokenIndex += 1;

				if ($tokenIndex >= T.tokens.length) {
					break;
				};
			}

			// Rearrange 'in'

			while (true) {

				let $inFound = false;

				const each16 = T.tokens;
				for (let $tokenIndex = 0; $tokenIndex < each16.length; $tokenIndex++) {
					let $token = each16[$tokenIndex];

					if ($token.type === 'keyword' && $token.value === 'in' && T.tokens[$tokenIndex+1].type !== 'declaration') {

						$inFound = true;

						let $isNot = (
							T.tokens[$tokenIndex-2].type === 'keyword' &&
							T.tokens[$tokenIndex-2].value === 'not'
						);

						let $notTokensLeft = [];
						let $notTokensRight = [];

						if ($isNot) {

							T.tokens.splice($tokenIndex-2, 2);
							$tokenIndex -= 2;

							$notTokensLeft.push(
								{ __proto__: null, type: 'bracket', value: '(', side: 'open' },
								{ __proto__: null, type: 'keyword', value: 'not' },
								{ __proto__: null, type: 'space', value: ' ' }
							);
							$notTokensRight.push(
								{ __proto__: null, type: 'bracket', value: ')', side: 'close' }
							);
						};

						let $left = T.Tokenizer.findExpressionOrValue({ __proto__: null, dir: -1, tokenIndex:$tokenIndex, mode: 'expression' });
						let $right = T.Tokenizer.findExpressionOrValue({ __proto__: null, dir: +1, tokenIndex:$tokenIndex, mode: 'expression' });

						// enclosing brackets commented out... not strictly necessary
						T.tokens = [
							... T.tokens.slice(0, ($tokenIndex - $left.length - 1)),
							//{ type: 'bracket', value: '(', side: 'open' }
							... $notTokensLeft,
							... $right,
							{ __proto__: null, type: 'dot', value: '.' },
							{ __proto__: null, type: 'identifier', value: 'includes' },
							{ __proto__: null, type: 'bracket', side: 'open', value: '(' },
							... $left,
							{ __proto__: null, type: 'bracket', side: 'close', value: ')' },
							... $notTokensRight,
							//{ type: 'bracket', side: 'close', value: ')' }
							... T.tokens.slice(($tokenIndex + $right.length + 2)),
						];

						break;
					};
				}

				if (! $inFound) {
					break;
				};
			}

			// normalize indent in multiline strings

			// CURRENTLY BROKEN for edge cases with interpolation (minIndent with closing `>>` from interpolation either on same line or next line, etc.)
			if (T.config.normalizeMultilineStrings) {

				const each17 = T.tokens;
				for (let $tokenIndex = 0; $tokenIndex < each17.length; $tokenIndex++) {
					let $token = each17[$tokenIndex];

					if ((
						($token.type === 'string' && $token.multiline) ||
						($token.type === 'comment' && ! $token.inline)
					)) {
						// remove first and last lines if they're essentially empty -- they belong to the start and end of the triple-quote!

						if (T.tokens[$tokenIndex-1].type !== 'interpolation end') {

							let $lines = $token.value.split("\n");

							if ($lines[0].trim() === '') {
								$token.value = $lines.slice(1).join("\n");
							};
						};

						if (T.tokens[$tokenIndex+1].type !== 'interpolation start') {

							let $lines = $token.value.split("\n");

							if ($lines.at(-1).trim() === '') {
								$token.value = $lines.slice(0, -1).join("\n");
							};
						};

						if ($token.normalized) {
							continue;
						};


						// normalize indent: find lowest common indent and remove
						let $minIndent = Infinity;

						let $inInterpolation = 0;
						let $done = false;

						// evaluate entire string if interpolated
						for (let $indentIndex = ($tokenIndex); $indentIndex < (T.tokens.length); $indentIndex++) {

							if ($done) {
								break;
							};

							let $indentToken = T.tokens[$indentIndex];

							switch ($indentToken.type) {

								case 'interpolation start': {
									$inInterpolation += 1;
								}

								break;
								case 'interpolation end': {
									$inInterpolation -= 1;
								}

								break;
								case 'string': {

									if ($inInterpolation === 0) {

										let $lines = $indentToken.value.split("\n");

										const each19 = $lines;
										for (let index = 0; index < each19.length; index++) {
											let $line = each19[index];
											if (!( $line.trim() !== '')) continue;


											let $indent = 0;

											const each20 = $line;
											for (let index = 0; index < each20.length; index++) {
												let $char = each20[index];
												if (!( $char === "\t")) continue;

												$indent += 1;
											}

											if ($indent < $minIndent) {
												$minIndent = $indent;
											}
										}
									}
								}

								break;
								default: {

									if ($inInterpolation === 0) {
										$done = true;
									};
								}

								break;
							}
						}
						$inInterpolation = 0;
						$done = false;

						// edit entire string if interpolated
						for (let $editIndex = ($tokenIndex); $editIndex < (T.tokens.length); $editIndex++) {

							if ($done) {
								break;
							};

							let $editToken = T.tokens[$editIndex];

							switch ($editToken.type) {

								case 'interpolation start': {
									$inInterpolation += 1;
								}

								break;
								case 'interpolation end': {
									$inInterpolation -= 1;
								}

								break;
								case 'string': {

									if ($inInterpolation === 0) {

										let $lines = $editToken.value.split("\n");

										const each22 = $lines;
										for (let $row = 0; $row < each22.length; $row++) {
											let $line = each22[$row];
											$lines[$row] = $line.slice($minIndent);
										}


										// prevent double processing down the line
										$editToken.normalized = true;
										$editToken.value = $lines.join("\n");
									}
								}

								break;
								default: {

									if ($inInterpolation === 0) {
										$done = true;
									};
								}

								// Add artificial indent for module

								break;
							}
						}
					};
				}
			};
			let $inModule = false;

			const each23 = T.tokens;
			for (let index = 0; index < each23.length; index++) {
				let $token = each23[index];

				if ($inModule) {

					switch ($token.type) {

						case 'newline': {
							$token.indent += 1;
						}

						break;
						case 'string': {
							if ($token.value.includes("\n")) {
								let $lines = $token.value.split("\n");

								const each24 = $lines;
								for (let $row = 0; $row < each24.length; $row++) {
									let $line = each24[$row];
									if (!( $row > 0)) continue;

									$lines[$row] = "\t" + $line;
								}

								$token.value = $lines.join("\n");
							}
						}

						break;
					}
				}
				else {

					if ($token.type === 'keyword' && $token.value === 'module') {
						$inModule = true;
					};
				}
			}
		},


		addToken: function($token, $index) {

			const with25 = $token;

			with25.row ??= T.Tokenizer.row;
			with25.col ??= T.Tokenizer.col;

			if (($index!=null)) {
				T.tokens.splice($index, 0, $token);
			}
			else {
				T.tokens.push($token);
			}
		},


		escaped: function($offset = 0) {

			let $numSlashes = 0;

			for (let $pos = (T.Tokenizer.pos-1+$offset); $pos >= ($offset); $pos--) {
				if (T.Tokenizer.input[$pos] === "\\") {
					$numSlashes += 1;
				}
				else {
					break;
				}
			}

			return ($numSlashes % 2 === 1);
		},


		findExpressionOrValue: function({ tokenIndex:$tokenIndex, dir:$dir, mode:$mode, trim:$trim = true } = {}) {

			let $tokens = [];
			let $brackets = { __proto__: null, '(': 0, '[': 0, '{': 0 };
			let $stop = false;
			for (let $index = ($tokenIndex+$dir), step = ($dir), to = (((($dir===+1) ?T.tokens.length-1:0))); (step > 0 ? $index <= to : $index >= to); $index += step) {

				let $token = T.tokens[$index];

				if ($brackets['('] === (_ref = $brackets['[']) && _ref === (_ref = $brackets['{']) && _ref === 0) {

					switch ($mode) {

						case 'expression': {

							if (['assignment', 'declaration', 'comparison', 'newline', 'comma', 'interpolation start', 'interpolation end'].includes($token.type)) {
								$stop = true;
							};

							if ($token.type === 'operator' && ['&', '|'].includes($token.value)) {
								$stop = true;
							};

							if ($token.type === 'keyword' && (! ['yes', 'no', 'not', 'undefined', 'none', 'this'].includes($token.value))) {
								$stop = true;
							};
						}

						break;
						case 'value': {

							if (['keyword', 'assignment', 'declaration', 'comparison', 'newline', 'comma', 'interpolation start', 'interpolation end'].includes($token.type)) {
								$stop = true;
							};

							if ($token.type === 'operator' && $token.value !== '?') {
								$stop = true;
							};
						}

						break;
					}
				};
				if ($stop) {
					break;
				};

				if ($token.type === 'bracket') {

					let $bracket = T.openBracket[$token.value];

					$brackets[$bracket] += $dir * ((($token.side === 'open') ? +1 : -1));

					// can happen if we have newlines inside brackets, which we ignore, but NOW we're after a newline and an OUTSIDE CONTEXT bracket closes, which brings the total to < 0.
					if ($brackets[$bracket] < 0) {
						break;
					};
				};

				switch ($dir) {
					case +1: {
						$tokens.push($token);
					}
					break;
					case -1: {
						$tokens.unshift($token);
					}

					break;
				}
			}
			let $start = 0;

			if ($trim) {

				// trim space at end
				const each28 = $tokens;
				for (let index = each28.length-1; index >= 0; index--) {
					let $token = each28[index];
					if ($token.type === 'space') {
						$tokens.pop();
					}
					else {
						break;
					}
				}


				// trim space at start
				const each29 = $tokens;
				for (let index = 0; index < each29.length; index++) {
					let $token = each29[index];
					if ($token.type === 'space') {
						$start += 1;
					}
					else {
						break;
					}
				}
			};

			return $tokens.slice($start);
		},
	})


})();
'use strict';

(function() {
	let _static = {};
	let _ref = undefined;

	globalThis.T.Parser = Object.seal({

		// runtime state (modules are sealed, so these need declaring)
		context: undefined, id: undefined, outputTokensBuffer: undefined, outputTokensBufferCopy: undefined, leftContext: undefined, token: undefined, tokenIndex: undefined,


		blockTypes: ['global', 'function', 'then', 'interpolation', 'else', 'while', 'catch', 'loop', 'try', 'each', 'do'],

		blockVarPrefix: '$',

		keywordsExpression: ['if','then','else','when','yes','no','switch','not','new','undefined','try','none','await','typeof','instanceof','this','bit','require','delete','async','do'],


		parse: function() {

			T.Parser.context = [];
			T.Parser.id = 0;

			let $token =     null; let $lastToken = $token, $nextToken = $token, $lastRealToken = $token, $nextRealToken = $token;
			let $tokenIndex = 0;

			// forward declarations (used by closures defined before them)
			let $isDeclaration, $finalizeReturn;

			////// functions ///////

			// output indent changes by indentChange
			// > 0: FROM NEXT LINE, < 0: ON SAME LINE ALREADY
			let $output = function($text, $indentChange = null, $endsStatement = false) {

				let $outputToken = { __proto__: null, token:$token, text:$text, indentChange:$indentChange, endsStatement:$endsStatement };

				if ((T.Parser.outputTokensBuffer!=null)) {

					T.Parser.outputTokensBuffer.push($outputToken);

					if (! T.Parser.outputTokensBufferCopy) {
						return;
					};
				};

				if ((T.Debug!=null)) {
					$outputToken.contextH = T.Parser.tokenContextH(T.Parser.context);
				};

				T.output.push($outputToken);
			}

			let $endStatement = function() {
				$output(';', null, true);
			}


			// call after creating a new block scope with output and after pushing that context
			let $beginBlock = function() {
				T.output.push({ __proto__: null, beginsBlock: true, text: '' });
			}

			let $endBlock = function() {
				T.output.push({ __proto__: null, endsBlock: true, text: '' });
			}

			let $beginInterpolation = function() {
				T.output.push({ __proto__: null, beginsInterpolation: true, text: '' });
			}

			let $endInterpolation = function() {
				T.output.push({ __proto__: null, endsInterpolation: true, text: '' });
			}

			let $peek = function({ dir:$dir, func:$func } = {}) {
				for (let $peekTokenIndex = ($tokenIndex+$dir), step = ($dir), to = (((($dir===-1) ?0:T.tokens.length-1))); (step > 0 ? $peekTokenIndex <= to : $peekTokenIndex >= to); $peekTokenIndex += step) {

					let $peekToken = T.tokens[$peekTokenIndex];

					if ($func($peekToken, $peekTokenIndex)) {
						return;
					};
				}
			}


			// return yes when done!
			let $peekAhead = function($func) { return( $peek({ __proto__: null, dir: +1, func:$func }) ) }
			let $peekBehind = function($func) { return( $peek({ __proto__: null, dir: -1, func:$func }) ) }

			let $leftGlobal = function() {

				let $identifier = null;
				let $isGlobal = false;

				$peekBehind(function($peekToken) {
					switch ($peekToken.type) {
						case 'space': case 'comment': case 'newline': {
							if (($identifier!=null)) {
								$isGlobal = true;
								return true;
							};
						}
						break;
						case 'identifier': {
							$identifier = $peekToken.value;
						}
						break;
						default: {
							if (($identifier!=null)) {
								return true;
							};
						}
						break;
					}
				}
				);

				return (($isGlobal) ?
					$identifier
				:
					null
				);
			}

			let $leftIsObjectAccess = function() {

				let $isObjectAccess = false;
				let $gotIdentifier =   false; let $gotClosingBracket = $gotIdentifier, $gotOpeningBracket = $gotIdentifier;

				$peekBehind(function($peekToken) {
					switch ($peekToken.type) {
						case 'space': case 'comment': {
							null;
						}
						break;
						case 'identifier': {
							if ($gotIdentifier) {
								if ($gotClosingBracket && $gotOpeningBracket) {
									$isObjectAccess = true;
									return true;
								}
							}
							else {
								$gotIdentifier = true;
							}
						}
						break;
						case '@': {
							if ($gotIdentifier || ($gotOpeningBracket && $gotClosingBracket)) {
								$isObjectAccess = true;
								return true;
							};
						}
						break;
						case 'bracket': {
							switch ($peekToken.value) {
								case ']': {
									$gotClosingBracket = true;
								}
								break;
								case '[': {
									$gotOpeningBracket = true;
								}
								break;
							}
						}
						break;
						case 'dot': {
							if ($gotIdentifier) {
								$isObjectAccess = true;
							};
							return true;
						}
						break;
						default: {
							return true;
						}
						break;
					}
				}
				);

				return $isObjectAccess;
			}

			let $leftVariableType = function() {

				let $identifier = null;
				let $type = null;

				$peekBehind(function($peekToken) {
					switch ($peekToken.type) {
						case 'space': case 'comment': case 'newline': {
							if (($identifier!=null)) {
								return true;
							};
						}
						break;
						case 'identifier': {
							$identifier = $peekToken.value;
						}
						break;
						default: {
							if (($identifier!=null)) {
								if (['#', '@', '@@'].includes($peekToken.type)) {
									$type = $peekToken.type;
								};
								return true;
							};
						}
						break;
					}
				}
				);

				return $type;
			}

			let $lineEnds = function($lineEndIndex) {

				$lineEndIndex ??= $tokenIndex;

				for (let $index = ($lineEndIndex+1); $index < (T.tokens.length); $index++) {
					switch (T.tokens[$index].type) {
						case 'space': case 'comment': {
							null;
						}
						break;
						case 'newline': {
							return true;
						}
						break;
						default: {
							return false;
						}

						break;
					}
				}
			}
			let $isFunctionAutoclose = function($peekTokenIndex) {

				$peekTokenIndex ??= $tokenIndex;

				if ($lineEnds($peekTokenIndex)) {
					return true;
				};


				// check for async next, that's also autoclose then
				for (let $index = ($peekTokenIndex+1); $index < (T.tokens.length); $index++) {
					const with4 = T.tokens[$index];

					switch (with4.type) {
						case 'space': case 'comment': {
							null;
						}
						break;
						case 'keyword': {
							if (with4.value === 'async') {
								return true;
							}
						}
						break;
						default: {
							return false;
						}

						break;
					}
				}
			}
			let $currentStringIndent = function($stringToken) {

				// fallback; for when multiple interpolation blocks on the same string line: use the last known indent
				let $$5 = _static['5'] ??= {};
				$$5.lastKnownIndent ??= 0;

				let $indent = 0;
				let $foundNewline = false;

				const each6 = $stringToken.value;
				for (let index = each6.length-1; index >= 0; index--) {
					let $char = each6[index];
					if (!( ! $foundNewline)) continue;

					switch ($char) {
						case "\t": {
							$indent += 1;
						}
						break;
						case "\n": {
							$foundNewline = true;
						}
						break;
						default: {
							$indent = 0;
						}

						break;
					}
				}
				if ($foundNewline) {
					$$5.lastKnownIndent = $indent;
				}
				else {
					$indent = $$5.lastKnownIndent;
				}

				return $indent;
			}


			let $enterContext = function($context) {

				const with7 = $context;

				with7.tokenIndex = $tokenIndex;
				with7.empty = true;
				with7.numExpressions = 0;

				if (! ($context.inputIndent!=null)) {

					$context.inputIndent = 0;

					// crazy exception: When we encounter an interpolation start in a multiline string, we need to find the current indent INSIDE THE STRING -- otherwise block end detection inside the interpolated block gets thrown off because it'll find some random indentation of a previous code token

					if ($context.type === 'interpolation' && $lastToken.multiline) {

						$context.inputIndent = $currentStringIndent($lastToken);
					}

					else {

						$peekBehind(function($peekToken, $peekTokenIndex) {

							switch ($peekToken.type) {

								case 'interpolation start': {

									let $stringToken = T.tokens[$peekTokenIndex-1];

									if ($stringToken.multiline) {
										$context.inputIndent = $currentStringIndent($stringToken);
										return true;
									};
								}

								break;
								case 'newline': {

									$context.inputIndent = $peekToken.indent;
									return true;
								}

								break;
							}
						}
						);
					}
				};

				T.Parser.context.unshift($context);
			}


			// handles all autoclose context cleanup
			let $leaveContext = function() {

				//log('<---')
				//log(@context[0])

				//if @context[0].type == 'function' & @context[0].isAsync & not (@context[0].hasAsyncReturn | @context[1].type == 'do')
				//	T.warning("async function missing async <-", T.tokens[@context[0].tokenIndex])
				if (T.Parser.context[0].empty && (! ['return', 'interpolation'].includes(T.Parser.context[0].type))) {
					T.error(`Empty '${T.Parser.context[0].type}'`);
				};

				if ((T.Parser.context[0].vars!=null) && (! ['function arguments', 'each when', 'catch subject'].includes(T.Parser.context[0].type))) {

					const each8 = T.Parser.context[0].vars;
					for (let $name in each8) {
						let $info = each8[$name];
						if (!( ! $info.used)) continue;

						T.warning(`Unused variable '${$name}'`, $info.token);
					}
				};

				if (T.Parser.context[0].expression && T.Parser.context[0].numExpressions > 1 && ['then', 'else'].includes(T.Parser.context[0].type)) {
					T.error(`${((T.Parser.context[1].type === 'switch') ? "'switch' case" : `'${T.Parser.context[0].type}' block`)} used in expression can only have single value`, $lastRealToken);
				};

				let $isDo = false;

				if (T.Parser.context[0].autoclose) {

					switch (T.Parser.context[0].type) {

						case 'module': case 'function': case 'object': case 'then': case 'else': {

							switch (true) {

								case T.Parser.context[1].type === 'switch': {

									if (T.Parser.context[1].expression) {
										if (T.Parser.context[0].type !== 'else') {
											$output("\n:", -1);
										}
									}
									else {
										$output("\n}", -1);
										$output("\nbreak;");
									}
								}

								break;
								case T.Parser.context[0].expression: {

									let $ends = false;

									// fallback for ternary without else
									if (T.Parser.context[0].type === 'then' && ! (($nextRealToken!=null) && $nextRealToken.type === 'keyword' && $nextRealToken.value === 'else')) {
										$output('', -1);
										$output(':', +1);
										$output("\n");
										$output('undefined');
										$output("\n");
										$ends = true;
									};

									if ($ends || (['else'].includes(T.Parser.context[0].type))) {

										$output(')', -1);

										if (! (T.Parser.context[1].expression || (['object', 'array'].includes(T.Parser.context[1].type)))) {
											$endStatement();
										};
									};
								}

								break;
								case T.Parser.context[0].type === 'function' && (T.Parser.context[1].type === 'do' && T.Parser.context[1].iife): {

									$isDo = true;

									if (T.Parser.context[0].isAsync) {
										// close "virtual" promise function first, then Promise(, then actual function
										$output('})', -1);
										$output(' })');
									}
									else {
										$output("\n})", -1);
									}

									if ((T.Parser.context[0].argumentsOutputTokens!=null)) {
										T.output.push(... T.Parser.context[0].argumentsOutputTokens);
									}
									else {
										$output('()');
									}

									// this is so one can use 'do' to get a single value from multiple statements in an expression context
									//
									// console.log(switch #a
									// when 1
									// 	do ->
									// 		#h: ''
									//
									// 		each [1..3]
									// 			#h +: '1'
									//
									// 		<- #h

									// )
									if (! T.Parser.inExpression() ) {// ADDED
										$endStatement();
									};
								}

								break;
								case T.Parser.context[0].type === 'function' && T.Parser.context[0].isAsync: {

									// close "virtual" promise function first, then Promise(, then actual function
									$output("\n}) }", -1);

									if (T.Parser.blockTypes.includes(T.Parser.context[1].type)) {
										$endBlock();
									};
								}

								break;
								case T.Parser.context[0].type === 'function' && T.Parser.context[0].promiseOnly: {

									// close "virtual" promise function first, then Promise(
									$output("\n})", -1);

									if (T.Parser.blockTypes.includes(T.Parser.context[1].type)) {
										$endBlock();
									}
								}

								break;
								default: {

									$output("\n}" + (((T.Parser.context[0].type === 'module') ? ')' : '')), -1);

									switch (T.Parser.context[0].type) {

										case 'then': {

											let $hasElse = false;

											$peekAhead(function($peekToken) {
												switch ($peekToken.type) {
													case 'space': case 'comment': case 'newline': {
														null;
													}
													break;
													case 'keyword': {
														if ($peekToken.type === 'keyword' && $peekToken.value === 'else') {
															$hasElse = true;
														};
														return true;
													}
													break;
													default: {
														return true;
													}
													break;
												}
											}
											);

											if (! $hasElse) {
												$endStatement();
											};
										}

										break;
										case 'function': {

											if (T.Parser.blockTypes.includes(T.Parser.context[1].type)) {
												$endBlock();
											};
										}

										break;
										case 'module': {

											// doesn't make much sense, as module stuff will often exclusively be used by other modules
											/*

										each @context[0].keys as name:info
											if not info.used
												T.warning("Unused module key '@#{name}'")
										
*/

											const each9 = T.Parser.context[0].keys;
											for (let $name in each9) {
												let $info = each9[$name];
												if ($info.used && ! $info.declared) {
													T.error(`Module key '@${$name}' not declared`, $info.useToken);
												};
											}

											if ((T.Parser.context[0].doName!=null)) {
												$output("\n");
												$output(T.Parser.context[0].name);
												$output('.');
												$output(T.Parser.context[0].doName);
												$output('()');
												$endStatement();
											};
										}

										break;
									}
								}
								break;
							}
						}
						break;
						case 'while': case 'loop': case 'try': case 'catch': case 'each': case 'do': {

							$output("\n}", -1);

							if (T.Parser.context[0].type === 'try' ) {// check if we need to put a dummy 'catch'

								let $gotCatch = false;

								$peekAhead(function($peekToken) {
									switch ($peekToken.type) {
										case 'keyword': {
											if ($peekToken.value === 'catch') {
												$gotCatch = true;
											};
											return true;
										}
										break;
										case 'space': case 'comment': case 'newline': {
											null;
										}
										break;
										default: {
											return true;
										}
										break;
									}
								}
								);

								if (! $gotCatch) {
									$output(' catch {}');
									$endBlock();
								}
							}

							else { // not try

								$endBlock();
							}
						}


						break;
						case 'return': {

							$finalizeReturn();
						}

						break;
						case 'switch': {

							if (! T.Parser.context[0].hasWhen) {
								T.error("'switch' without any 'when' clauses");
							};

							if (T.Parser.context[0].expression && ! T.Parser.context[0].hasElse ) {// no 'else'? Fallthrough is 'undefined' (':' is already there)
								$output("\n" + 'undefined');
							};


							// close switch or ternary
							$output("\n", -1);

							if (T.Parser.context[0].expression) {

								$output(')');

								if (! (T.Parser.context[1].expression || (['object', 'array'].includes(T.Parser.context[1].type)))) {
									$endStatement();
								}
							}

							else {

								$output('}');
								$endBlock();
							}
						}

						break;
					}
				};
				T.Parser.leftContext = T.Parser.context.shift();

				// leave enclosing 'do' context in do (...) =>
				if ($isDo) {
					$leaveContext();
				};
			}


			// leave all autoclose contexts in order that have indent or larger inputIndent
			let $leaveAutocloseContexts = function($indent) {

				while (T.Parser.context.length > 0) {

					let $context = T.Parser.context[0];

					if ($context.inputIndent >= $indent && $context.autoclose) {

						$leaveContext();
					}

					else { // if we encounter a non-autoclose context, it must be a bracket, which will be closed separately when encountered on the next token
						// or a return, special handling for stuff like:
						//
						// <- if yes
						// 	1
						// else
						// 	2

						if ($context.type === 'return' && ! ($nextRealToken.type === 'keyword' && $nextRealToken.value === 'else') ) {//elseOnOwnLine

							$output("\n");
							$finalizeReturn();
							$leaveContext();
						}

						else {

							break;
						}
					}
				}
			}


			// checks if the following tokens are being used as an expression
			let $isExpression = function() {

				// straightforward cases

				// if we're already in a context being used as expression, then nested must be too
				if (T.Parser.context[0].expression) {
					return true;
				};

				if (['bracket', 'array', 'index'].includes(T.Parser.context[0].type)) {
					return true;
				};

				let $expression = true;

				$peekBehind(function($peekToken) {
					switch ($peekToken.type) {
						case 'space': case 'comment': {
							null;
						}
						break;
						case 'assignment': case 'declaration': case 'operator': case 'comparison': case 'object': case 'return': {
							return true;
						}
						break;
						case 'newline': {
							$expression = false;
							return true;
						}
						break;
					}
				}
				);

				return $expression;
			}

			// checks if the current opening bracket opens a destructured declaration or assignment, and returns yes if so

			// also inserts a 'let ' for declarations, or a '(' for assignments
			let $checkDestructuredLeft = function() {

				if ($lastRealToken.type !== 'newline') {
					return false;
				};

				if ($nextRealToken.type === 'bracket' && $nextRealToken.side === 'close') {
					return false;
				};

				if ((! [... T.Parser.blockTypes, 'with'].includes(T.Parser.context[0].type))) {
					return false;
				};

				if (T.Parser.context[0].expression) {
					return false;
				};

				if ($isDeclaration()) {
					$output('let ');
				}
				else {
					// ; -- prevent JS from misinterpreting this as a function call from the previous line
					$output(';(');
				}

				return true;
			}

			$isDeclaration = function() {

				if (T.Parser.context[0].type === 'catch subject' || (T.Parser.findContext('function arguments')!=null)) {
					return true;
				};

				let $declaration = false;
				let $gotClosingBracket = false;

				$peekAhead(function($peekToken) {
					switch ($peekToken.type) {
						case 'declaration': {
							// man, this is some shit logic to determine if this is a destructured declaration, but not to confuse it with mixed implicit/explicit object keys inside object literals etc... needs cleanup!
							if ($gotClosingBracket || ((! ['object', 'array'].includes(T.Parser.context[0].type)))) {
								$declaration = true;
							};
							return true;
						}
						break;
						case 'space': case 'comment': case 'comma': case '#': case '@': case '@@': {
							null;
						}
						break;
						case 'identifier': {
							if ($gotClosingBracket) {
								return true;
							};
						}
						break;
						case 'bracket': {
							if (['}', ']'].includes($peekToken.value)) {
								$gotClosingBracket = true;
							}
							else {
								return true;
							}
						}
						break;
						default: {
							return true;
						}
						break;
					}
				}
				);

				return $declaration;
			}

			let $skip = function($skip) {
				$tokenIndex += $skip;
			}

			let $processEach = function({ noAs:$noAs = false } = {}) {

				if ((! ['each subject', 'each by'].includes(T.Parser.context[0].type))) {
					T.error("Unexpected 'as'");
				};

				let $eachOutputTokens =  null; let $byOutputTokens = $eachOutputTokens;

				switch (T.Parser.context[0].type) {
					case 'each subject': {
						$eachOutputTokens = T.Parser.collectedOutputTokens();
					}
					break;
					case 'each by': {
						$eachOutputTokens = T.Parser.context[0].eachOutputTokens;
						$byOutputTokens = T.Parser.trimOutputTokens(T.Parser.collectedOutputTokens());
					}

					break;
				}
				$leaveContext();

				let $eachContext = {
					__proto__: null,
					type: 'each',
					autoclose: true,
					mode: 'array',
					id: T.Parser.getId(),
					vars: { __proto__: null },
					natural: false,
				}

				if (! $noAs) {

					{


						let $state = null;
						let $lastPeekToken = null;
						let $varName = null;
						let $skipTokens = 0;

						$peekAhead(function($peekToken) {

							switch ($peekToken.type) {

								case 'space': case 'comment': case '#': case 'comma': {

									null;
								}

								break;
								case 'keyword': case 'newline': {

									if ($eachContext.mode === 'object') {
										if ($varName) {
											$eachContext.valueVarName = T.Parser.blockVarPrefix + $varName;
										};
									};

									if ($peekToken.type === 'keyword') {

										if ($peekToken.value !== 'when') {
											T.error(`Unexpected '${$peekToken.value}'`);
										};

										$eachContext.whenTokens = [];
									};

									return true;
								}

								break;
								case 'operator': {

									if ((! ['+', '-'].includes($peekToken.value))) {
										T.error(`Unexpected '${$peekToken.value}`);
									};

									if ($peekToken.value === '+' && ! ($eachContext.indexVarName!=null)) {
										$eachContext.natural = true;
									};

									if ($state === 'indexVar') {
										$eachContext.dir = $peekToken.value;
									}
									else {
										T.error(`Unexpected '${$peekToken.value}'`);
									}
								}

								break;
								case 'identifier': {

									if ($lastPeekToken?.type === '#') {

										$varName = $peekToken.value;
										$eachContext.vars['#' + $varName] = { __proto__: null, token: $lastPeekToken };

										switch ($state) {
											case null: {
												$eachContext.elementVarName = T.Parser.blockVarPrefix + $varName;
											}
											break;
											case 'indexVar': {
												$eachContext.indexVarName = T.Parser.blockVarPrefix + $varName;
											}
											break;
											case 'keyVars': {
												$eachContext.keyVarNames.push(T.Parser.blockVarPrefix + $varName);
											}

											break;
										}
									}
									else {

										T.error("Missing '#' for loop variable");
									}
								}

								break;
								case 'declaration': {

									$eachContext.mode = 'object';
									delete $eachContext.elementVarName;
									$state = 'valueVarName';

									if (($varName!=null)) {
										$eachContext.keyVarName = T.Parser.blockVarPrefix + $varName;
										$varName = null;
									};
								}

								break;
								case 'bracket': {

									switch ($peekToken.value) {
										case '[': {
											$state = 'indexVar';
										}
										break;
										case '{': {
											if ($state === null) {
												$state = 'keyVars';
												$eachContext.keyVarNames = [];
											}
											else {
												T.error("Unexpected '{'");
											}
										}
										break;
										case '}': {
											if ($state !== 'keyVars') {
												T.error("Unexpected '}'");
											};
										}

										break;
									}
								}
								break;
							}
							$lastPeekToken = $peekToken;
							$skipTokens += 1;
						}
						);


						$skip($skipTokens);
					}
				};

				{
				 // range?

					let $state = null;

					const each10 = $eachOutputTokens;
					for (let index = 0; index < each10.length; index++) {
						let $outputToken = each10[index];
						const with11 = $outputToken.token;


						if ((! ($outputToken.token!=null)) || (['space', 'comment'].includes(with11.type))) {
							continue;
						};

						switch ($state) {

							case null: {

								// only a subject that IS a range loops over numbers; a slice like #path[..-2] is an array
								if (with11.rangeStarts) {
									$eachContext.mode = 'range';
									$eachContext.fromTokens = [];
									$state = 'from';
								}
								else {
									$state = 'done';
								}
							}

							break;
							case 'from': {

								if (with11.type === 'range') {
									$eachContext.toTokens = [];
									$eachContext.exclusive = with11.exclusive;
									$state = 'to';
								}
								else {
									$eachContext.fromTokens.push($outputToken);
								}
							}

							break;
							case 'to': {

								if (with11.rangeEnds) {
									$state = 'done';
								}
								else {
									$eachContext.toTokens.push($outputToken);
								}
							}

							break;
						}
						if ($state === 'done') {
							break;
						};
					}
				}

				//

				let $subjectVar = null;

				if ($eachContext.mode !== 'range') {

					$subjectVar = T.eachVarName + $eachContext.id;

					$output(`const ${$subjectVar} =`);
					T.output.push(... $eachOutputTokens);

					if (T.output.at(-1).token.type === 'space') {
						T.output.pop();
					};

					$endStatement();
					$output("\n");
				};

				switch ($eachContext.mode) {

					case 'range': {

						$eachContext.dir ??= '+';
						$eachContext.elementVarName ??= 'index';

						let $indexVar = $eachContext.elementVarName;

						$output(`for (let ${$indexVar} = (`);

						T.output.push(... $eachContext.fromTokens);

						$output(')');

						if (($byOutputTokens!=null)) {
							$output(', step = (' + $byOutputTokens.map(function($outputToken) { return( $outputToken.text) }).join('') + ')');
							$output(', to = ');
							$output('(');
							T.output.push(... $eachContext.toTokens);
							$output(')');
						};

						$output('; ');

						if (($byOutputTokens!=null)) {

							$output(`(step > 0 ? ${$indexVar} ${(($eachContext.exclusive) ? '<' : '<=')} to : ${$indexVar} ${(($eachContext.exclusive) ? '>' : '>=')} to`);
						}

						else {

							$output(`${$indexVar} ${(($eachContext.dir === '+') ? '<' : '>')}${(($eachContext.exclusive) ? '' : '=')}`);

							$output(' (');
							T.output.push(... $eachContext.toTokens);
						}

						$output('); ');
						$output(`${$indexVar}${((($byOutputTokens!=null)) ? ' += step' : $eachContext.dir.repeat(2) /*
🏌️
*/)}) {`, +1);
					}

					break;
					case 'array': {

						$eachContext.dir ??= '+';
						$eachContext.indexVarName ??= 'index';

						let $indexVar = $eachContext.indexVarName;
						const switch12 = $eachContext.dir;

						let $iter = (
							switch12 === '+' ?
								`let ${$indexVar} = ${(($eachContext.natural) ? 1 : 0)}; ${$indexVar} ${(($eachContext.natural) ? '<=' : '<')} ${$subjectVar}.length; ${$indexVar}++`
							:
							switch12 === '-' ?
								`let ${$indexVar} = ${$subjectVar}.length${(($eachContext.natural) ? '' : '-1')}; ${$indexVar} ${(($eachContext.natural) ? '>' : '>=')} 0; ${$indexVar}--`

							:
							undefined
						);
						let $assign = null;

						if (($eachContext.keyVarNames!=null)) {

							$assign = 'let ' + $eachContext.keyVarNames.join(', ') + ";\n\t" +
							'({ ';

							const each13 = $eachContext.keyVarNames;
							for (let $index = 0; $index < each13.length; $index++) {
								let $name = each13[$index];

								if ($index > 0) {
									$assign += ', ';
								};

								$assign += $name.slice(1) + ':' + $name;
							}

							$assign += ` } = ${$subjectVar}[${$indexVar}])`;
						}

						else {

							$assign = `let ${$eachContext.elementVarName} = ${$subjectVar}[${$indexVar}${(($eachContext.natural) ? ' - 1' : '')}]`;
						}

						$output(`for (${$iter}) {\n\t` + $assign, +1);

						if ($assign !== '') {
							$endStatement();
						};
					}

					break;
					case 'object': {

						$eachContext.keyVarName ??= 'key';

						let $iter = `let ${$eachContext.keyVarName} in ${$subjectVar}`;

						$output(
							`for (${$iter}) {\n` + (
								((($eachContext.valueVarName!=null)) ?
									`\tlet ${$eachContext.valueVarName} = ${$subjectVar}[${$eachContext.keyVarName}]`
								:
									'')
							)
							, +1);

						if (($eachContext.valueVarName!=null)) {
							$endStatement();
						};
					}


					break;
				}
				if (($eachContext.whenTokens!=null)) {

					$enterContext({
							__proto__: null,
							type: 'each when',
							eachContext: $eachContext,
							vars: $eachContext.vars
						}
					);

					T.Parser.collectOutputTokens();
				}

				else {

					$enterContext($eachContext);
					$beginBlock();
				}
			}


			// handles all non-autoclose context cleanup
			let $checkEnd = function() {

				// end of statement heuristic
				// semicolon insertion
				// "If it looks like a statement, smells like a statement, walks like a statement, and we're in a place where statements can exist... IT'S A STATEMENT, SLAP A SEMICOLON ON IT!
				if ((
					(! T.output.at(-1)?.beginsBlock) &&
					(! ($lastRealToken.type === 'bracket' && $lastRealToken.value === '{')) &&
					((! ['{', ';', "\n"].includes(T.output.at(-1)?.text.at(-1)))) &&
					// statements can only appear in "blocks"
					([... T.Parser.blockTypes, 'multipleDeclaration', 'with'].includes(T.Parser.context[0].type)) &&
					// cannot appear in single-line functions
					(! (T.Parser.context[0].type === 'function' && ! T.Parser.context[0].autoclose)) &&
					// cannot appear in single-line interpolations
					(! (T.Parser.context[0].type === 'interpolation' && ! T.Parser.context[0].multiline)) &&
					// cannot appear in ternaries (applied when result of something is used in expression)
					(! T.Parser.context[0].expression) && (
						(['identifier', 'number', 'string', '@'].includes($lastRealToken.type)) ||
						($lastRealToken.type === 'bracket' && $lastRealToken.side === 'close') ||
						($lastRealToken.type === 'keyword' && ['none', 'break', 'undefined', 'yes', 'no', 'this', 'skip'].includes($lastRealToken.value))
					)
				)) {
					$endStatement();
				};

				if ((! T.Parser.context[0].autoclose) && ['then', 'else', 'function', 'return', 'try', 'destructured'].includes(T.Parser.context[0].type)) {

					if (T.Parser.context[0].type === 'function') {
						// close return ()
						$output(' )');
					};

					switch (true) {

						case T.Parser.context[0].type === 'destructured': {
							// close destructured ()
							$output(')');
							$endStatement();
						}

						break;
						case T.Parser.context[0].type === 'return': {

							$finalizeReturn();
							$endStatement();
						}

						break;
						case T.Parser.context[1].type === 'switch': {

							// leaving 'else' context in 'switch'? switch is finished!
							if (T.Parser.context[0].type === 'else') {

								$leaveContext() ;// leave else; switch will be left on newline
							}

							else {

								if (T.Parser.context[1].expression) {
									$output(' :') ;
								}// ternary next condition
								else { // not used as an expression
									$output(' break;');
								}
							}
						}

						break;
						case T.Parser.context[0].expression: {

							// fallback value (required in JS ternary) when there's no explicit 'else'
							if (T.Parser.context[0].type === 'then') {
								$output(' : undefined');
							};

							$output(')');
						}

						break;
						case ['if condition', 'then', 'else', 'function', 'try'].includes(T.Parser.context[0].type): {

							$output(' }');

							if (T.Parser.context[0].type === 'try') {

								$output(' catch {}');
							}

							else {

								if (true) {//@context[1].type in @blockTypes // prevents ';,' when functions are defined in objects or arrays etc.
									$endBlock();
								}
							}
						}

						break;
						default: {

							T.error('Unexpected newline');
						}

						break;
					}
					$leaveContext();

					// 'if x then <- y': the single-line return sits inside a single-line 'then'/'else', which must end on this line too
					// '-> if x then y else z': same for the single-line function around a single-line 'then'/'else'
					if ((
						(T.Parser.leftContext.type === 'return' && (! T.Parser.context[0].autoclose) && ['then', 'else'].includes(T.Parser.context[0].type)) ||
						(['then', 'else'].includes(T.Parser.leftContext.type) && (! T.Parser.context[0].autoclose) && T.Parser.context[0].type === 'function')
					)) {
						$checkEnd();
					};
				};

				//// leave autoclose contexts?

				if ($token.type === 'newline') {

					// only on non-empty lines!
					// empty lines are considered lines that contain only space or comments, or nothing at all
					if (! $lineEnds()) {
						$leaveAutocloseContexts($token.indent);
					}
				}

				else {

					$leaveAutocloseContexts($token.indent);
				}
			}


			let $handleNewline = function() {

				// Mad hack: If we encounter a newline AFTER an inline comment, we have to make sure that whatever we generate here is NOT "disabled" by the comment! So, remove the comment and pop it back in after!
				/*
var afterInlineComment = null
			var afterInlineCommentWasOnOwnLine = no
		
			if T.output[-1]?.token?.type == 'comment' & T.output[-1].token.inline

				// just for cosmetics -- when popping comment back in later, put it on its own line if it already was (but only if the PREVIOUS thing wasn't ALSO an inline comment, because then it's a "block of inline comments")
				afterInlineCommentWasOnOwnLine = (T.output[-2]?.token?.type == 'newline' & not (T.output[-3]?.token?.type == 'comment' & T.output[-3].token.inline))

				afterInlineComment = T.output.pop()
			
*/

				//

				$checkEnd();

				// leave 'each subject'? (for 'each' loops without 'as')

				if (T.Parser.context[0].type === 'each subject') {

					$processEach({ __proto__: null, noAs: true });
				};

				// leave 'each when'?

				if (T.Parser.context[0].type === 'each when') {

					let $whenTokens = T.Parser.collectedOutputTokens();

					$leaveContext();
					$enterContext(T.Parser.leftContext.eachContext);

					$output("\nif (!(");
					T.output.push(... $whenTokens);
					$output(")) continue;\n");
				};

				// leave 'switch subject'?

				if (T.Parser.context[0].type === 'switch subject') {

					$leaveContext();

					if (T.Parser.leftContext.expression) {

						// find start of statement to insert switch subject variable

						for (let $index = (T.output.length-1); $index >= (0); $index--) {

							if (T.output[$index].endsStatement || T.output[$index].endsBlock || T.output[$index].beginsBlock) {

								let $insertOutputTokens = [
									{ __proto__: null, text: `\nconst ${T.switchVarName}${T.Parser.leftContext.id} = `, token:$token },
									... T.Parser.trimOutputTokens(T.Parser.collectedOutputTokens()),
									{ __proto__: null, text: ';', endsStatement: true },
								];

								T.output.splice($index+1, 0, ... $insertOutputTokens);

								break;
							};
						}

						$output('(', +1);
					}

					else {

						$output(') {', +1);
					}

					$enterContext({
							__proto__: null,
							type: 'switch',
							autoclose: true,
							expression: T.Parser.leftContext.expression ,// result is being used as an expression
							hasElse: false,
							hasSubject: true,
							hasWhen: false,
							id: T.Parser.leftContext.id
						}
					);
				};

				// leave 'with subject'?

				if (T.Parser.context[0].type === 'with subject') {

					$endStatement();
					$output("\n");
					$leaveContext();

					$enterContext({
							__proto__: null,
							type: 'with',
							autoclose: true,
							id: T.Parser.leftContext.id
						}
					);
				};

				if (T.Parser.context[0].type === 'multipleDeclaration') {

					$output(' let ');

					const each15 = T.Parser.context[0].names;
					for (let $index = 0; $index < each15.length; $index++) {
						let $name = each15[$index];

						if ($index > 0) {
							$output(', ');
						};

						$output(`${T.Parser.blockVarPrefix}${$name} = ${T.Parser.blockVarPrefix}${T.Parser.context[0].name}`);
					}

					$endStatement();

					$leaveContext();
				};

				if (['object', 'module'].includes(T.Parser.context[0].type)) {

					switch (T.Parser.context[0].side) {

						case 'key': {

							// key without value in module? An undefined member! tokenIndex stuff is to ensure we don't misinterpret the first newline after a 'module' statement
							if (T.Parser.context[0].type === 'module' && ['string', 'identifier'].includes($lastToken.type) && $tokenIndex > T.Parser.context[0].tokenIndex + 1) {

								T.Parser.addObjectKey($lastRealToken.value);
								$output(": undefined,\n");
							};
						}

						break;
						case 'value': {

							// 'declaration' would mean this is the start of a nested object!
							if ($lastToken.type !== 'declaration') {

								// the `& not (...)` stuff fixes:
								//
								// #styles ::
								//	background: if #slider?.line
								//		'transparent'
								//	else
								//		'currentColor'
								//
								// (`else` being misinterpreted as being at 'object' context again and inserting comma!). We really need a proper separate `if` context.
								if ($lastToken.type !== 'comma' && ! (
									//elseOnOwnLine
									($nextRealToken.type === 'keyword' && $nextRealToken.value === 'else')
								)) {
									$output(',');
									T.Parser.context[0].side = 'key';
								};
							};
						}

						// add commas to multiline arrays

						break;
					}
				};
				if (T.Parser.context[0].type === 'array' && T.Parser.context[0].multiline) {
					// lastRealToken: empty and comment-only lines must not add a comma (would create holes: [1, , 2])
					if ($lastToken.type !== 'comma' && $lastToken.value !== '[' && (! ['newline', 'comma'].includes($lastRealToken.type)) && $lastRealToken.value !== '[') {
						$output(',');
					};
				};

				//// enter 'then' block (if)?

				if (T.Parser.context[0].type === 'if condition') {

					if (T.Parser.context[0].expression) {
						$output(') ?', +1);
					}
					else {
						$output(') {', (((T.Parser.context[0].elseIf) ? null : +1)));
					}

					$leaveContext();

					$enterContext({
							__proto__: null,
							type: 'then',
							autoclose: true,
							expression: T.Parser.leftContext.expression,
							hasElse: false
						}
					);

					if (! T.Parser.leftContext.expression) {
						$beginBlock();
					};
				};

				//// enter 'then' block (switch)?

				if (T.Parser.context[0].type === 'when' && T.Parser.context[1].type === 'switch') {

					let $isBlock = ! T.Parser.context[1].expression;

					$output(((($isBlock) ? ': {' : ' ?')), +1);

					$leaveContext() ;// leave 'when' context

					$enterContext({
							__proto__: null,
							type: 'then',
							autoclose: true,
							expression: T.Parser.context[0].expression
						}
					);

					if ($isBlock) {
						$beginBlock();
					};
				};

				//// enter 'while' body?

				if (T.Parser.context[0].type === 'while subject') {

					$output(') {', +1);

					$leaveContext() ;// leave 'while subject' context

					$enterContext({
							__proto__: null,
							type: 'while',
							autoclose: true
						}
					);
					$beginBlock();
				};

				//// enter 'catch' body?

				if (T.Parser.context[0].type === 'catch subject') {

					$output(') {', +1);

					$leaveContext() ;// leave 'catch subject' context

					$enterContext({
							__proto__: null,
							type: 'catch',
							autoclose: true,
							vars: T.Parser.leftContext.vars
						}
					);
					$beginBlock();
				};

				//// enter implicit object?


				// find next code token
				let $nextIndent = $token.indent;
				let $foundCode =  false; let $isObject = $foundCode;
				let $interpolationLevel = 0;

				$peekAhead(function($peekToken, $peekTokenIndex) {

					if ($foundCode) {

						// reference for if we're one indent deeper; the special exceptions enable the following construct:
						//
						// @foo:: if yes
						// 	a: 1
						// 	aa: 2
						// else
						// 	a: 3
						// 	aa: 4


						let $parentIndent = ((['then', 'else', 'bracket', 'return', 'array'].includes(T.Parser.context[0].type)) ?
							T.Parser.context[0].inputIndent
						:
							T.Parser.context[0].inputIndent + 1
						);

						// this is to not confuse the algorithm with the following code:
						//
						// if yes
						// 	@variation::
						// 		oppForce: random(0.95, 1.05)
						// 		oppAttackSpeed: random(0.95, 1.05)
						// 		oppMoveSpeed: random(0.95, 1.05)
						if ($nextIndent - $parentIndent >= 2) {
							$parentIndent += ($nextIndent - $parentIndent) - 1;
						};

						if ($nextIndent !== $parentIndent + 1) {
							return true;
						};

						switch ($peekToken.type) {

							case 'interpolation start': {

								$interpolationLevel += 1;
							}

							break;
							case 'interpolation end': {

								$interpolationLevel -= 1;
							}

							break;
							case 'declaration': {

								if ($interpolationLevel === 0) {

									$isObject = true;

									// we tentatively close a 'return' context on newline when there's no args; however, there's an exception for returning multiline implicit object literals (we detect this too late, i.e. here); so we re-open the 'return' context now (as autoclose!)
									if (T.Parser.leftContext?.type === 'return') {

										$enterContext({ __proto__: null, type: 'return', autoclose: true, isAsync: T.Parser.leftContext.isAsync });

										// we might have already emitted the ;
										if (T.output.at(-1).endsStatement) {
											T.output.pop();
										};

										if (T.Parser.leftContext.isAsync) {
											// we already emitted the closing ')' for the resolve call and the other enchilada; ditch 'em
											// see also FINALIZE_RETURN_NUM_TOKENS_ASYNC
											for (let index = (1); index <= (4); index++) {
												T.output.pop();
											}
										}
										else {
											$output(' ');
										}
									};

									return true;
								};
							}

							break;
							case 'space': case 'comment': case 'identifier': case 'comma': case 'string': {

								null;
							}

							break;
							case 'newline': {

								// significant (non-essentially-empty) line? Set new "reference indent"
								if ($interpolationLevel === 0) {
									if ((! ['newline', 'comment'].includes(T.tokens[$peekTokenIndex+1]?.type))) {
										$nextIndent = $peekToken.indent;
									}
								}
							}

							break;
							default: {

								if ($interpolationLevel === 0) {
									return true;
								}
							}

							break;
						}
					}
					else { // not foundCode

						switch ($peekToken.type) {

							case 'newline': {

								$nextIndent = $peekToken.indent;
							}

							break;
							case 'space': case 'comment': {

								null;
							}

							break;
							default: {

								$foundCode = true;

								if ((! ['identifier', 'string'].includes($peekToken.type))) {
									return true;
								};
							}

							break;
						}
					}
				}
				);

				if ($isObject) {

					$enterContext({
							__proto__: null,
							type: 'object',
							side: 'key',
							autoclose: true,
							keys: { __proto__: null }
						}
					);

					$output(((($lastToken.type === 'bracket' || T.Parser.context[1].type === 'return') ? '' : ' ')) + '{', +1);

					if (T.config.pureObjects) {
						$output("\n__proto__: null,");
					}
				}

				else { // not implicit object

					if ((
						(['assignment', 'declaration'].includes($lastRealToken.type)) && T.Parser.leftContext?.type !== 'each subject'
					)) {
						T.error(`Incomplete ${$lastRealToken.type}`);

						/*

			if afterInlineComment?

				if afterInlineCommentWasOnOwnLine
					output('\n')

				T.output.push(afterInlineComment)
			
*/
					};
				}
			}

			$finalizeReturn = function() {

				// close brackets of resolve call
				if (T.Parser.context[0].isAsync) {

					// convert ugly `resolve(\n)` to `resolve()`
					if ($lastToken.type === 'newline' && T.Parser.leftContext.type !== 'object') {
						T.output.pop();
					};


					// see also FINALIZE_RETURN_NUM_TOKENS_ASYNC
					$output(')');
					$endStatement();
					$output("\n");
					$output('return');
				};
			}


			let $leaveThenElse = function() {

				if (T.Parser.context[0].expression) {

					// fallback value (required in JS ternary) when there's no explicit 'else'
					if (T.Parser.context[0].type === 'then') {
						$output(' : undefined');
					};

					$output(')');
				}

				else {

					$output(' }');
					$endBlock();
				}

				$leaveContext();
			}


			// single-line function used as a value ends at a comma or at its enclosing ']' / '}': [1, (#o) -> 2, 3]
			let $leaveSingleLineFunction = function() {
				// `)` closes generated return(...), `}` closes function
				$output(') }');
				$leaveContext();
			}

			// a return, or a block function, that started on this very line inside brackets ends at the brackets' comma or `)`: setTimeout(-><~, 1000)

			// (only on its starting line: a multi-line function body never ends at a comma)
			let $leaveInlineBlock = function() {

				let $startedOnThisLine = function($context) { return( (T.tokens[$context.tokenIndex]?.row === $token.row) ) }

				switch (true) {

					case T.Parser.context[0].type === 'return' && (! T.Parser.context[0].autoclose) && T.Parser.context[1]?.type === 'function' && $startedOnThisLine(T.Parser.context[1]): {
						$finalizeReturn();
						$endStatement();
						$leaveContext();
						return true;
					}

					break;
					case T.Parser.context[0].type === 'function' && T.Parser.context[0].autoclose && ['bracket', 'array', 'object'].includes(T.Parser.context[1]?.type) && $startedOnThisLine(T.Parser.context[0]): {
						$leaveContext();
						return true;
					}

					break;
				}
				return false;
			}

			let $reprocessToken = function() {

				$token.reprocessed ??= 0;
				$token.reprocessed += 1;

				if ($token.reprocessed > 3) {
					T.error('Internal compiler error: Token reprocessed too many times');
				};

				$tokenIndex -= 1;
			}

			/////// end functions ///////

			$enterContext({ __proto__: null, type: 'global', autoclose: true, inputIndent: -1 });

			// when we encounter an inline comment, we need to defer its output until AFTER we handled the newline that follows it, because that handling can emit stuff that would otherwise be commented out by it!
			let $deferredInlineCommentToken = null;

			while (true) {

				$lastToken = T.tokens[$tokenIndex-1] ?? { __proto__: null, type: 'newline', indent: 0 };
				$token = T.Parser.token = T.tokens[$tokenIndex];
				T.Parser.tokenIndex = $tokenIndex;
				$nextToken = T.tokens[$tokenIndex+1] ?? { __proto__: null, type: 'newline', indent: 0 };

				$peekBehind(function($peekToken) {
					if ((! ['space', 'comment'].includes($peekToken.type))) {
						$lastRealToken = $peekToken;
						return true;
					};
				}
				);
				$lastRealToken ??= { __proto__: null, type: 'newline', indent: 0 };

				$peekAhead(function($peekToken) {
					if ((! ['space', 'comment'].includes($peekToken.type))) {
						$nextRealToken = $peekToken;
						return true;
					};
				}
				);
				$nextRealToken ??= { __proto__: null, type: 'newline', indent: 0 };


				if ((T.Debug!=null)) {
					$token.contextH = T.Parser.tokenContextH(T.Parser.context);
				};


				// fallback: We sometimes default to being in an expression (like in string interpolation). The following tokens always mean we can't be in an expression, so "neutralize"
				if ((['declaration'].includes($token.type)) || (
					$token.type === 'keyword' && ((! T.Parser.keywordsExpression.includes($token.value)))
				)) {
					T.Parser.context[0].expression = false;
				};

				if ((! ['space', 'comment', 'newline', 'interpolation start', 'interpolation end'].includes($token.type))) {
					const each17 = T.Parser.context;
					for (let index = 0; index < each17.length; index++) {
						let $context = each17[index];
						if ($context.empty) {
							delete $context.empty;
						};
					}
				};

				if ($lineEnds() && ['comparison', 'range', 'dot'].includes($token.type)) {
					T.error(`Incomplete ${$token.type} ('${$token.value}')`);
				};

				switch ($token.type) {

					case 'space': {

						$output($token.value);
					}

					break;
					case 'operator': {

						switch ($token.value) {

							case '&': {
								$output('&&');
							}

							break;
							case '|': {
								$output('||');
							}

							break;
							case '?': {

								switch (true) {

									case $lastToken.type === 'space' : {// alternate

										if ((T.Parser.findContext('function arguments')!=null)) {
											$output('=');
										}
										else {
											$output('??');
										}
									}

									break;
									case $nextToken.type === 'bracket' && ['(', '['] .includes($nextToken.value): {// optional calling / index

										$output('?.');
									}

									break;
									default: { // existential

										$output('!=null');
									}

									break;
								}
							}
							break;
							case '+': {

								if (! (
									($lastRealToken.type === 'bracket' && $lastRealToken.value === '[' && ['index', 'range'].includes(T.Parser.context[0].type)) ||
									($lastRealToken.type === 'range' && T.Parser.context[0].type === 'range')
								)) {
									$output($token.value);
								}
							}

							break;
							default: {

								$output($token.value);
							}

							break;
						}
					}
					break;
					case 'comparison': {

						switch ($token.value) {

							case '=': {

								let $isStatement = true;

								$peekBehind(function($peekToken) {

									switch ($peekToken.type) {
										case 'keyword': {
											if (T.Parser.keywordsExpression.includes($peekToken.value)) {
												$isStatement = false;
											};
											return true;
										}
										break;
										case 'bracket': {
											if ($peekToken.value === '(') {
												$isStatement = false;
											};
										}
										break;
										case 'function': {
											return true;
										}
										break;
										case 'operator': {
											$isStatement = false;
											return true;
										}
										break;
									}
								}
								);

								if ($isStatement) {
									if ($lastToken.type === 'operator') {
										T.error(`Invalid operator, '${$lastToken.value}:' intended?`);
									}
									else {
										T.error("Useless comparison with '=', declaration with ':' intended?");
									}
								};

								$output('===');
							}

							break;
							case '!=': {

								$output('!==');
							}

							break;
							default: {

								$output($token.value);
							}

							break;
						}
					}
					break;
					case '#': {

						let $declaration = $isDeclaration();

						if ($nextToken.type !== 'identifier') {
							T.error('Invalid variable' + ((($declaration) ? ' declaration' : '')));
						};

						let $nameToken = $nextToken;
						let $name = '#' + $nameToken.value;

						// happens sometimes when converting Tea2 to T manually (😂)
						if (['dot'].includes($lastRealToken.type)) {
							T.error(`Unexpected variable '${$name}'`);
						};

						let $scope = T.Parser.findContext('function arguments');

						if (! ($scope!=null)) {

							const each18 = T.Parser.context;
							for (let index = 0; index < each18.length; index++) {
								let $context = each18[index];
								// function arguments also count as local variables for the function block; these get extracted later from leftContext when the function starts
								// terrible hack: 'each when' is not really a block type, but it needs to have scope anyway because it contains the 'as' variables from its 'each' block
								// also, 'catch subject' captures the error variable for the following 'catch' context
								if ([... T.Parser.blockTypes, 'each when', 'catch subject'].includes($context.type)) {
									$scope = $context;
									break;
								};
							}
						};

						if (! ($scope!=null)) {
							T.error('Unexpected variable' + ((($isDeclaration) ? ' declaration' : '')));
						};

						// check for undef declaration (not handled in isDeclaration)

						let $skipLet = false;

						if ((T.Parser.blockTypes.includes(T.Parser.context[0].type)) && ! T.Parser.context[0].expression ) {// if we're being used as an expression, it can't be a declaration

							$peekAhead(function($peekToken, $peekTokenIndex) {

								if ($peekTokenIndex === $tokenIndex+1) {
									return;
								};

								switch ($peekToken.type) {

									case 'space': case 'comment': {

										null;
									}

									break;
									case 'comma': case 'newline': {

										$peekBehind(function($peekToken) {
											switch ($peekToken.type) {
												case 'space': case 'comment': {
													null;
												}
												break;
												case 'comma': case 'newline': {
													// undefined declaration; will just emit empty `let #var;` <- works!

													$declaration = true;

													if ($peekToken.type === 'comma') {
														$skipLet = true;
													};

													return true;
												}

												break;
												default: {

													return true;
												}
												break;
											}
										}
										);

										return true;
									}

									break;
									default: {
										return true;
									}
									break;
								}
							}
							);
						};

						if ($declaration) {

							$scope.vars ??= { __proto__: null } ;// identifier:used[yes/no]

							if (($scope.vars[$name]!=null)) {
								T.error(`'${$name}' already declared`);
							}
							else {
								$scope.vars[$name] = { __proto__: null, token:$token };
							}

							if (T.Parser.context[0].type !== 'multipleDeclaration') {

								// 'with' contexts create no block scope
								let $nonWithContext = T.Parser.findContext('with', true);

								if (T.Parser.blockTypes.includes($nonWithContext.type)) {

									let $isMultipleDeclaration = false;
									let $originalName = null;

									$peekBehind(function($peekToken) {
										switch ($peekToken.type) {
											case 'space': case 'comment': {
												null;
											}
											break;
											case 'declaration': {
												$isMultipleDeclaration = true;
											}
											break;
											case 'identifier': {
												if ($isMultipleDeclaration) {
													$originalName = $peekToken.value;
													return true;
												}
											}
											break;
											default: {
												return true;
											}
											break;
										}
									}
									);

									if ($isMultipleDeclaration) {

										$enterContext({
												__proto__: null,
												type: 'multipleDeclaration',
												name: $originalName,
												names: []
											}
										);
									}

									else {

										const each19 = T.Parser.context;
										for (let index = 0; index < each19.length; index++) {
											let $context = each19[index];
											if (!( $context !== $nonWithContext)) continue;

											if (T.Parser.blockTypes.includes($context.type)) {
												if (($context.vars?.[$name]!=null)) {
													T.warning(`'${$name}' overrides variable in higher scope`);
												};
											};
										}

										$output(((($skipLet) ? '' : 'let ')) + T.Parser.blockVarPrefix);
									}
								}

								else { // function argument

									if (T.Parser.context[0].type === 'object') {
										$output($nameToken.value + ':' + T.Parser.blockVarPrefix);
									}
									else {
										$output(T.Parser.blockVarPrefix);
									}
								}
							}
						}

						else { // not a declaration

							// variable not in this scope; search higher scopes
							if (! ($scope.vars?.[$name]!=null)) {

								let $found = false;

								const each20 = T.Parser.context;
								for (let index = 0; index < each20.length; index++) {
									let $context = each20[index];
									// function arguments also count as local variables for the function block; these get extracted later from leftContext when the function starts
									// 'each when' / 'catch subject' hold the loop / error variables, e.g. for a function inside a 'when' clause
									if ([... T.Parser.blockTypes, 'each when', 'catch subject'].includes($context.type)) {
										if (($context.vars?.[$name]!=null)) {
											$scope = $context;
											$found = true;
											break;
										};
									};
								}

								if (! $found) {
									T.error(`'${$name}' not declared`);
								};
							};

							if (T.Parser.context[0].type === 'object' && T.Parser.context[0].side === 'key') {

								T.Parser.context[0].side = 'value';

								// spread?
								if ($lastRealToken.type === 'keyword' && $lastRealToken.value === 'each') {
									$output(T.Parser.blockVarPrefix);
								}
								else {
									$output($nameToken.value + ':' + T.Parser.blockVarPrefix);
								}

								$scope.vars[$name].used = true;
							}

							else {

								$output(T.Parser.blockVarPrefix);

								let $used = false;

								if (! (T.Parser.context[0].type === 'array' && T.Parser.context[0].destructuredLeft)) {

									$used = true;

									$peekAhead(function($peekToken) {
										switch ($peekToken.type) {
											case 'space': case 'comment': case 'identifier': {
												null;
											}
											break;
											case 'assignment': {
												$used = false;
												return true;
											}
											break;
											default: {
												return true;
											}
											break;
										}
									}
									);
								};

								if ($used ) {// just a use

									$scope.vars[$name].used = true;
								}

								else { // modified

									const each21 = T.Parser.context;
									for (let index = 0; index < each21.length; index++) {
										let $context = each21[index];
										if (!( $context.type === 'each')) continue;

										if ([$context.elementVarName, $context.indexVarName, $context.valueVarName, $context.keyVarName].includes((T.Parser.blockVarPrefix + $name.slice(1)))) {
											T.warning(`'each' variable '${$name}' modified`);
										};
									}
								}
							}
						}
					}

					break;
					case 'await': {

						$output('await');

						if ($nextToken.type !== 'space') {
							$output(' ');
						};
					}

					break;
					case 'keyword': {

						if (T.Parser.context[0].type === 'object' && T.Parser.context[0].side === 'key' && $token.value !== 'BREAK' && (! (T.Parser.findContext('function arguments')!=null))) {

							if (T.Parser.context[0].side === 'key' && $token.value === 'each' && $nextRealToken.type !== 'declaration') {
								$output('...');
							}
							else {
								$output($token.value);
							}
						}

						else { // not object key

							if (['each','in','macro','while','when','not','delete','new','by','as','with','async','await','throw','typeof','instanceof','require','import','module','bit'].includes($token.value)) {
								if ($lineEnds()) {
									T.error(`'${$token.value}' requires argument`);
								};
							};

							if (['break','loop','skip'].includes($token.value)) {
								if (! $lineEnds()) {
									T.error(`'${$token.value}' does not take arguments`);
								};
							};

							switch ($token.value) {

								case 'not': {

									$output('!');
								}

								break;
								case 'none': {

									$output('null');
								}

								break;
								case 'if': {

									let $elseIf = false;

									$peekBehind(function($peekToken) {
										switch ($peekToken.type) {
											case 'space': case 'comment': {
												null;
											}
											break;
											case 'keyword': {
												if ($peekToken.value === 'else') {
													$elseIf = true;
													return true;
												}
											}
											break;
											default: {
												return true;
											}
											break;
										}
									}
									);

									let $expression = (($elseIf) ?
										T.Parser.leftContext.expression
									:
										$isExpression()
									);
									let $multiline = true;
									let $brackets = { __proto__: null, '(': 0, '[': 0, '{': 0 };

									$peekAhead(function($peekToken) {

										switch ($peekToken.type) {

											case 'bracket': {

												let $bracket = T.openBracket[$peekToken.value];

												$brackets[$bracket] -= ((($peekToken.side === 'open') ? +1 : -1));
											}

											break;
											case 'keyword': {

												if ($peekToken.value === 'then') {
													$multiline = false;
													return true;
												};
											}

											break;
											case 'newline': {

												if ($brackets['('] === (_ref = $brackets['[']) && _ref === (_ref = $brackets['{']) && _ref === 0) {
													return true;
												};
											}
											break;
										}
									}
									);

									$enterContext({
											__proto__: null,
											type: 'if condition',
											expression: $expression,
											multiline: $multiline,
											elseIf: $elseIf
										}
									);

									if ($expression) {
										// one for encapsulating ternary, one for condition
										if ($elseIf) {
											$output('(');
										}
										else {
											$output('((');
										}
									}
									else {
										$output('if (');
									}


									// skip trailing space, we already have it above
									if ($nextToken.type === 'space') {
										$skip(1);
									};
								}

								break;
								case 'then' : {// for now, 'then' always has to be single-line (no code I ever wrote uses multiline 'then') (but it works anyway!)

									if ($lineEnds()) {
										T.error("Incomplete 'then'");
									};

									switch (T.Parser.context[0].type) {

										case 'if condition': {

											// skip any already output leading space, we don't need it
											if ($lastToken.type === 'space') {
												T.output.pop();
											};

											$output(')');
											$leaveContext() ;// leave 'if' context'

											$enterContext({
													__proto__: null,
													type: 'then',
													expression: T.Parser.leftContext.expression,
													hasElse: false
												}
											);

											if (T.Parser.leftContext.expression) {
												$output(' ?');
											}
											else {
												$output(' {');
											}
										}

										break;
										case 'when': {

											if (T.Parser.context[1].expression) {
												$output('?');
											}
											else { // not used as an expression

												if (T.output.at(-1).token.type === 'space') {
													T.output.pop();
												};

												$output(':');
											}

											$leaveContext() ;// leave 'when' context

											$enterContext({
													__proto__: null,
													type: 'then',
													expression: T.Parser.context[0].expression
												}
											);
										}

										break;
										default: {

											T.error("Unexpected 'then'");
										}

										break;
									}
								}
								break;
								case 'else': {

									let $elseIf = ($nextRealToken?.type === 'keyword' && $nextRealToken.value === 'if');

									// 'if x then <- y else ...': end the single-line return first, then handle 'else' as usual
									if (T.Parser.context[0].type === 'return' && (! T.Parser.context[0].autoclose) && T.Parser.context[1].type === 'then' && ! T.Parser.context[1].autoclose) {
										// the branch below pops the output of the space before 'else' -- pop it now (before async's ')'), and give it a stand-in to pop
										if ($lastToken.type === 'space') {
											T.output.pop();
										};
										$finalizeReturn();
										if ($lastToken.type === 'space') {
											$output(' ');
										};
										$leaveContext();
									};

									switch (true) {

										case T.Parser.context[0].type === 'then' && ! T.Parser.context[0].autoclose : {// single-line 'then'

											if (T.Parser.context[0].expression) {

												$output(':');
											}

											else {

												if ($lastToken.type === 'space') {
													T.output.pop();
												};

												$endStatement();
												$output(' }');
											}

											$leaveContext();

											let $autoclose = $lineEnds() ;// it IS possible to enter 'else' BLOCKS after an inline 'then' in contrived cases

											if (! $elseIf ) {// for 'else if', we just use the following 'if' context

												$enterContext({
														__proto__: null,
														type: 'else',
														expression: T.Parser.leftContext.expression,
														autoclose: $autoclose
													}
												);
											};

											if (T.Parser.leftContext.expression) {
												if ($autoclose) {
													$output('', +1);
												}
											}
											else {
												$output(' else' + ((($elseIf) ? '' : ' {')));
											}
										}

										break;
										case T.Parser.leftContext?.type === 'then' && T.Parser.context[0].type !== 'switch' && T.Parser.leftContext.autoclose : {// 'then' block just left

											if (! $elseIf ) {// for elseIf, we just use the following 'if' context
												$enterContext({
														__proto__: null,
														type: 'else',
														expression: T.Parser.leftContext.expression,
														autoclose: true
													}
												);
											};

											if (T.Parser.leftContext.expression) {

												$output(':', -1);

												// slightly weird: We need to DEDENT for the ':', but immediately INDENT again for the next thing!
												if (! $elseIf) {
													$output('', +1);
												}
											}

											else {

												$output('else' + ((($elseIf) ? '' : ' {')), +1);

												if (! $elseIf) {
													$beginBlock();
												};
											}
										}

										break;
										case T.Parser.context[0].type === 'switch': {

											T.Parser.context[0].hasElse = true;
											let $autoclose = $lineEnds();

											$enterContext({
													__proto__: null,
													type: 'else',
													autoclose: $autoclose,
													expression: T.Parser.context[0].expression
												}
											);

											if (T.Parser.context[1].expression) {

												if ($nextToken.type === 'space') {
													$skip(1);
												}
											}

											else { // not used as an expression

												$output('default:');

												if ($autoclose) {
													$output(' {', +1);
												}
											}
										}

										break;
										default: {

											if (T.Parser.context[0].type === 'object') {
												T.error("'else' has to be quoted when used as object key");
											}
											else {
												T.error("Unexpected 'else'");
											}
										}

										break;
									}
								}
								break;
								case 'break': {

									let $ok = false;

									if (T.Parser.context[0].type === 'object') {

										$ok = true;
									}

									else {

										const each22 = T.Parser.context;
										for (let index = 0; index < each22.length; index++) {
											let $context = each22[index];
											if (['each', 'loop', 'while', 'switch'].includes($context.type)) {
												$ok = true;
												break;
											};
										}
									}

									if ($ok) {
										$output('break');
									}
									else {
										T.error("'break' outside loop or switch");
									}
								}

								break;
								case 'skip': {

									let $ok = false;

									const each23 = T.Parser.context;
									for (let index = 0; index < each23.length; index++) {
										let $context = each23[index];
										if (['each', 'loop', 'while'].includes($context.type)) {
											$ok = true;
											break;
										};
									}

									if ($ok) {
										$output('continue');
									}
									else {
										T.error("'skip' outside loop");
									}
								}

								break;
								case 'while': {

									$enterContext({
											__proto__: null,
											type: 'while subject'
										}
									);

									if ($nextToken.type === 'space') {
										$skip(1);
									};

									$output('while (');
								}

								break;
								case 'catch': {

									if ($lineEnds()) {

										$enterContext({
												__proto__: null,
												type: 'catch',
												autoclose: true
											}
										);

										$output('catch {', +1);
									}

									else {

										$enterContext({
												__proto__: null,
												type: 'catch subject'
											}
										);

										if ($nextToken.type === 'space') {
											$skip(1);
										};

										$output('catch (');
									}
								}

								break;
								case 'loop': {

									$enterContext({
											__proto__: null,
											type: 'loop',
											autoclose: true
										}
									);

									$output('while (true) {', +1);
									$beginBlock();
								}

								break;
								case 'try': {

									let $autoclose = $lineEnds();

									$enterContext({
											__proto__: null,
											type: 'try',
											autoclose: $autoclose
										}
									);

									$output('try {', ((($autoclose) ? +1 : null)));
									$beginBlock();
								}

								break;
								case 'each': {

									switch (true) {

										case ['array', 'bracket', 'function arguments'].includes(T.Parser.context[0].type): {

											$output('...');
										}

										break;
										case [... T.Parser.blockTypes, 'with'].includes(T.Parser.context[0].type): {

											$enterContext({
													__proto__: null,
													type: 'each subject'
												}
											);

											T.Parser.collectOutputTokens();
										}

										break;
										default: {

											T.error("Unexpected 'each'");
										}

										break;
									}
								}
								break;
								case 'by': {

									if (T.Parser.context[0].type !== 'each subject') {
										T.error("Unexpected 'by'");
									};

									$leaveContext();

									$enterContext({
											__proto__: null,
											type: 'each by',
											eachOutputTokens: T.Parser.collectedOutputTokens()
										}
									);

									T.Parser.collectOutputTokens();
								}

								break;
								case 'as': {

									if (! (
										(['#', 'declaration'].includes($nextRealToken.type)) || (
											$nextRealToken.type === 'bracket' &&
											$nextRealToken.value === '{'
										)
									)) {
										T.error("Invalid 'as' clause");
									};

									$processEach();
								}

								break;
								case 'switch': {

									let $expression = $isExpression();
									let $hasSubject = ! $lineEnds();

									if ($hasSubject) {

										$enterContext({
												__proto__: null,
												type: 'switch subject',
												expression: $expression ,// result is being used as an expression
												id: ((($expression) ? T.Parser.getId() : null))
											}
										);

										if ($expression) {
											// for inserting switch subject variable in case of expression = yes after parsing switch subject
											T.Parser.collectOutputTokens();
										}
									}

									else { // no switch subject

										$enterContext({
												__proto__: null,
												type: 'switch',
												autoclose: true,
												expression: $expression ,// result is being used as an expression
												hasElse: false,
												hasSubject: false
											}
										);
									}

									if ($expression) {

										if (! $hasSubject) {
											$output('(', +1);
										}
									}

									else {

										// skip a single whitespace after 'when'
										if ($nextToken.type === 'space') {
											$skip(1);
										};

										if ($hasSubject) {
											$output('switch (');
										}
										else {
											$output('switch (true) {', +1);
										}
									}
								}

								break;
								case 'do': {

									let $block = $lineEnds();

									if ($block) {

										$enterContext({ __proto__: null, type: 'do', autoclose: true });
										$output("{\n", +1);
										$beginBlock();
									}

									else { // function

										if (T.Parser.context[0].type === 'module') {

											$skip(1) ;// handled in '@' code
										}

										else {

											$enterContext({ __proto__: null, type: 'do', iife: true });
											$output('(');

											if ($nextToken.type === 'space') {
												$skip(1);
											};
										}
									}
								}

								break;
								case 'async': {

									let $type = $nextRealToken.type;

									if ((! ['function', 'return'].includes($type))) {
										T.error("Unexpected 'async'");
									};

									switch ($type) {

										case 'function': {

											// `-> async ->`: the current function becomes the async one
											// a standalone `async ->` (`<- async ->`, `#p: async ->`, an `else` branch) gets its own promiseOnly function context instead: marking @context[0] here flagged whatever surrounded it (the return, the else, or worse, the enclosing function, which then closed like a Promise)
											if ($lastRealToken.type === 'function') {
												T.Parser.context[0].isAsync = true;
												$output('return ');
											};

											$output(`new Promise(async function(${T.resolveVarName}) {`);
										}

										break;
										case 'return': {

											let $foundAsync = false;

											const each24 = T.Parser.context;
											for (let index = 0; index < each24.length; index++) {
												let $context = each24[index];
												if ($context.type === 'function' && ($context.isAsync || $context.promiseOnly)) {
													$context.hasAsyncReturn = $foundAsync = true;
													break;
												};
											}

											if (! $foundAsync) {
												T.error("'async <-' but no async function");
											};
										}

										break;
									}
								}
								break;
								case 'await': {

									let $scope = T.Parser.findContext('function');

									if (! ($scope!=null)) {
										T.error("'await' outside function");
									};

									if (! ($scope.isAsync || $scope.promiseOnly)) {
										T.error("'await' in non-async function");
									};

									{
									 // we don't support await directly inside complex string interpolation, but it's fine if it's in a nested function!

										let $ok = false;

										const each25 = T.Parser.context;
										for (let index = 0; index < each25.length; index++) {
											let $context = each25[index];
											if (!( ! $ok)) continue;


											switch (true) {

												case $context.type === 'interpolation' && $context.multiline: {
													T.error("'await' not supported inside complex string interpolation");
												}

												break;
												case $context.type === 'function': {
													$ok = true;
												}

												//

												break;
											}
										}
									}
									$output('await');
								}

								break;
								case 'with': {

									$enterContext({
											__proto__: null,
											type: 'with subject',
											id: T.Parser.getId()
										}
									);

									$output(`const ${T.withVarName}${T.Parser.context[0].id} =`);
								}

								break;
								case 'when': {

									if ((! ['switch', 'each when'].includes(T.Parser.context[0].type))) {
										T.error("Unexpected 'when'");
									};

									if (T.Parser.context[0].type === 'switch') {

										T.Parser.context[0].hasWhen = true;

										$enterContext({
												__proto__: null,
												type: 'when'
											}
										);

										if (T.Parser.context[1].expression) {

											// skip a single whitespace after 'when'
											if ($nextToken.type === 'space') {
												$skip(1);
											};

											if (T.Parser.context[1].hasSubject) {
												$output(`${T.switchVarName}${T.Parser.context[1].id} === `);
											}
										}

										else { // not used as an expression

											$output('case');
										}
									};
								}

								break;
								case 'yes': {

									$output('true');
								}

								break;
								case 'no': {

									$output('false');
								}

								break;
								case 'module': {

									let $context = {
										__proto__: null,
										type: 'module',
										side: 'key',
										autoclose: true,
										name: '',
										keys: { __proto__: null },
									}

									$peekAhead(function($peekToken, $peekTokenIndex) {
										switch ($peekToken.type) {
											case 'space': case 'comment': {
												null;
											}
											break;
											case 'identifier': case 'dot': {
												$context.name += $peekToken.value;
											}
											break;
											case '@' : {// can be skipped, we're already global
												null;
											}
											break;
											case 'newline': {
												// skip module name, we're done
												$tokenIndex = $peekTokenIndex-1;
												return true;
											}
											break;
											default: {
												T.error(`Unexpected ${$peekToken.type} in module name`);
											}
											break;
										}
									}
									);

									$enterContext($context);
									$output(`globalThis.${$context.name} = Object.seal({`, +1);
								}

								break;
								case 'bit': {

									switch ($nextToken.value) {
										case '&': case '|': case '^': $output($nextToken.value); break;
										case '<': $output('<<'); break;
										case '>': $output('>>'); break;
										default: T.error("Unknown 'bit' operation");
									}

									$skip(1);
								}

								break;
								case 'BREAK': {

									if ((T.Debug!=null)) {
										log({ __proto__: null, token:$token, tokenIndex:$tokenIndex });
										T.error('BREAK');
									}
								}

								break;
								default: { // passthrough all other keywords

									$output($token.value);
								}

								break;
							}
						}
					}
					break;
					case 'comma': {

						// an inline 'then'/'else' used as a value ends at a comma: [if #a then 1 else 2, 3]
						if (['then', 'else'].includes(T.Parser.context[0].type) && (! T.Parser.context[0].autoclose) && T.Parser.context[0].expression) {

							$leaveThenElse();
							$reprocessToken();
						}

						else if (T.Parser.context[0].type === 'function' && ! T.Parser.context[0].autoclose) {

							$leaveSingleLineFunction();
							$reprocessToken();
						}

						else if ($leaveInlineBlock()) {

							$reprocessToken();
						}

						else {

							if (['object', 'module'].includes(T.Parser.context[0].type)) {

								if (T.Parser.context[0].side === 'value') {
									T.Parser.context[0].side = 'key';
								}

								// key without value in module? An undefined member!
								else if (T.Parser.context[0].type === 'module') {
									T.Parser.addObjectKey($lastRealToken.value);
									$output(': undefined');
								};
							};

							switch (T.Parser.context[0].type) {

								case 'when': {

									if (T.Parser.context[1].expression) {
										$output(` || ${T.switchVarName}${T.Parser.context[1].id} ===`);
									}
									else {
										$output(': case');
									}
								}

								break;
								case 'array': {

									// there are situations where we separate implicit multiline objects in arrays with a lonely comma on a line of its own, but there, the comma has already been auto-added because of multiline array!
									if (! (T.Parser.context[0].multiline && $lastRealToken.type === (_ref = $nextRealToken.type) && _ref === 'newline')) {
										$output(',');
									}
								}

								break;
								default: {

									$output(',');
								}

								break;
							}
						}
					}
					break;
					case 'function': {

						if ((! ['newline', 'string', 'number', 'bracket', 'keyword', 'identifier', '@', '#', '@@'].includes($nextRealToken.type))) {
							T.error('Invalid function start');
						};

						let $isVirtualAsyncFunction = false;
						let $promiseOnly = true;

						$peekBehind(function($peekToken) {
							switch ($peekToken.type) {
								case 'space': case 'comment': {
									null;
								}
								break;
								case 'keyword': {
									if ($peekToken.value === 'async') {
										$isVirtualAsyncFunction = true;
									};
								}
								break;
								case 'function': {
									$promiseOnly = false;
									return true;
								}
								break;
								default: {
									return true;
								}
								break;
							}
						}
						);

						if (! $isVirtualAsyncFunction) {
							$promiseOnly = false;
						};

						if ($isVirtualAsyncFunction && ! $promiseOnly) {
							break;
						};

						let $autoclose = $isFunctionAutoclose();

						$enterContext({
								__proto__: null,
								type: 'function',
								autoclose: $autoclose,
								promiseOnly: $promiseOnly
							}
						);

						if ($promiseOnly) {
							$output("\n", +1);
						}
						else {
							$output('function() {', ((($autoclose) ? +1 : null)));
						}

						if ($autoclose) {
							$beginBlock();
						}
						else {
							$output(' return(');
						}
					}

					break;
					case 'string': {

						let $quote = (($token.multiline || $nextToken.type === 'interpolation start' || $lastToken.type === 'interpolation end') ?
							'`'
						:
							$token.quote
						);
						let $bracketQuote = (T.Parser.context[0].type === 'object' && T.Parser.context[0].side === 'key' && T.Parser.context[1].type !== 'function arguments' && $quote === '`');

						if ($lastToken.type !== 'interpolation end') {
							$output(((($bracketQuote) ? '[' : '')) + $quote, ((($token.multiline) ? +1 : null)));
						};

						let $s = (($token.quote === "'") ?
							$token.value.replace(new RegExp("\\\\", 'g'), "\\\\")
						:
							$token.value.replace(new RegExp($quote, 'g'), `\\${$quote}`)
						);
						$output($s);

						if ($nextToken.type !== 'interpolation start') {
							$output($quote + ((($bracketQuote) ? ']' : '')), ((($token.multiline) ? -1 : null)));
						};
					}

					break;
					case 'interpolation start': {

						let $multiline = false;

						if (! $token.inline ) {// inline interpolation cannot be multiline

							// check if interpolation contains newlines. If so, we might need an IIFE!
							$peekAhead(function($peekToken) {
								switch ($peekToken.type) {
									case 'newline': {
										$multiline = true;
										return true;
									}
									break;
									case 'interpolation end': {
										return true;
									}
									break;
								}
							}
							);
						};


						// a multiline interpolation with its own '<-' is a code block, not an expression (otherwise a leading 'if' or 'switch' becomes a ternary around statements)
						let $isCodeBlock = false;

						if ($multiline) {

							let $level = 0;
							let $lineIndent = 0;
							let $functionIndent = null ;// inside the body of a nested function, whose '<-' don't count

							$peekAhead(function($peekToken, $peekTokenIndex) {
								switch ($peekToken.type) {
									case 'interpolation start': {
										$level += 1;
									}
									break;
									case 'interpolation end': {
										if ($level === 0) {
											return true;
										};
										$level -= 1;
									}
									break;
									case 'newline': {
										if ((! ['newline', 'space', 'comment'].includes(T.tokens[$peekTokenIndex+1]?.type))) {
											$lineIndent = $peekToken.indent;
											if (($functionIndent!=null) && $lineIndent <= $functionIndent) {
												$functionIndent = null;
											};
										};
									}
									break;
									case 'function': {
										if ($level === 0 && ! ($functionIndent!=null)) {
											$functionIndent = $lineIndent;
										};
									}
									break;
									case 'return': {
										if ($level === 0 && ! ($functionIndent!=null)) {
											$isCodeBlock = true;
											return true;
										};
									}
									break;
								}
							}
							);
						};

						$enterContext({
								__proto__: null,
								type: 'interpolation',
								multiline: $multiline,
								inline: $token.inline,
								hasOwnReturn: false ,// will be set to yes if the context or any non-function child contexts have an explicit <-
								expression: ! $isCodeBlock
							}
						);

						$output('${');

						if ($multiline) {
							$output('(function() {', +1);
							$beginBlock();
						};

						$beginInterpolation();
					}

					break;
					case 'interpolation end': {

						let $interpolationContext = T.Parser.findContext('interpolation');

						if ($interpolationContext.multiline) {

							// if this is a multiline interpolation that does NOT have its "own" return, then it is useless -- developer must mean to return the first "thing". INSERT
							if (! $interpolationContext.hasOwnReturn) {

								let $level = 1;
								let $found = false;

								const each26 = T.output;
								for (let $index = each26.length-1; $index >= 0; $index--) {
									let $outputToken = each26[$index];

									switch (true) {
										case $outputToken.endsInterpolation: {
											$level += 1;
										}
										break;
										case $outputToken.beginsInterpolation: {
											$level -= 1;
										}

										break;
									}
									if ($level === 0) {

										T.output.splice($index, 0, {
											__proto__: null,
											token: { __proto__: null, type: 'return' },
											text: ' return(',
										});

										$output(')');
										$found = true;

										break;
									};
								}

								if (! $found) {
									T.error('Internal compiler error: Could not find start for inserting return');
								};
							};

							$checkEnd();
							$output('})()', -1);
						}

						else {

							$checkEnd();
						}

						if (T.Parser.context[0].inline) {
							$output(' ');
						};


						// allow empty interpolation (for example, for adding comments inside HTML strings etc.) -- JS chokes on `${ /* ... */ }`, so just insert empty string
						if (T.Parser.context[0].empty) {
							$output("'' ");
						};

						$endInterpolation();

						$output('}');

						$leaveContext();
					}

					break;
					case 'comment': {

						if ($token.inline) {
							$deferredInlineCommentToken = $token;
							$token.standalone = ($lastRealToken.type === 'newline') ;// the comment is the whole line
							$token.indent = $lastRealToken.indent;
						}
						else {
							$output(`/*\n${$token.value}\n*/`);
						}
					}

					break;
					case 'dot': {

						if ($token.value === '?.' ) {// optional chaining

							$output('?');
						}

						else {

							let $withContext = T.Parser.findContext('with');

							if ((
								($withContext!=null) &&
								$nextToken.type === 'identifier' && (
									(['newline', 'declaration', 'comma', 'space', 'interpolation start'].includes($lastToken.type)) || (
										$lastToken.type === 'bracket' &&
										$lastToken.side === 'open'
									)
								)
							)) {
								$output(T.withVarName + $withContext.id);
							};
						}

						$output('.');
					}

					break;
					case 'declaration': {

						if (['object', 'module'].includes(T.Parser.context[0].type)) {

							$output(':');
							T.Parser.addObjectKey($lastRealToken.value);
							T.Parser.context[0].side = 'value';
						}

						else {

							if (! (
								(['identifier', 'bracket'].includes($lastRealToken.type)) ||
								(T.Parser.context[0].type === 'object' && $lastRealToken.type === 'keyword')
							)) {
								T.error(`Cannot declare ${$lastRealToken.type}`);
							};

							if (T.Parser.context[0].type !== 'multipleDeclaration') {

								let $global = $leftGlobal();

								if (($global!=null)) {

									T.error(`Declaration of global '${$global}', missing '#'?`);
								}

								else if ($leftIsObjectAccess()) {

									T.error("Object keys must be assigned with '::', not ':'");
								}

								else {

									let $operator = (($leftVariableType() === '@@') ?
										'??=' // @@ always only initialized once
									:
										'='
									);
									$output(((($lastToken.type === 'space') ? '' : ' ')) + $operator);
								}
							};
						}
					}

					break;
					case '@': {

						if (T.Parser.context[0].type === 'module' && T.Parser.context[0].side === 'key') {

							if ($lastRealToken.type === 'keyword' && $lastRealToken.value === 'do') {
								T.Parser.context[0].doName = $nextToken.value;
							}
						}

						else { // not module function

							let $moduleScope = T.Parser.findContext('module');

							if (! ($moduleScope!=null)) {
								T.error("'@' used outside module");
							};

							if ($nextToken.type === 'identifier') {

								if (($moduleScope.keys[$nextToken.value]!=null)) {
									$moduleScope.keys[$nextToken.value].used = true;
								}
								else {
									$moduleScope.keys[$nextToken.value] = { __proto__: null, used: true };
									$moduleScope.keys[$nextToken.value].useToken = $token;
								}
							};

							if (T.Parser.context[0].type === 'object' && T.Parser.context[0].side === 'key') {

								T.Parser.context[0].side = 'value';

								if ($nextToken.type !== 'identifier') {
									T.error('Invalid @variable in destructuring');
								};

								if (! (T.Parser.findContext('function arguments')!=null)) {
									// spread?
									if ($lastRealToken.type === 'keyword' && $lastRealToken.value === 'each') {
										null;
									}
									else {
										$output($nextToken.value + ':');
									}
								};
							};

							$output($moduleScope.name + ((($nextToken.type === 'identifier') ? '.' : '')));
						}
					}

					break;
					case '@@': {

						let $scope = T.Parser.context[0];
						let $useScope = null;
						let $declaration = $isDeclaration();

						if ($declaration && (! ['function', 'array'].includes($scope.type))) {
							T.error('@@variables can only be defined in function scope');
						};

						if ($nextToken.type !== 'identifier') {
							T.error('Invalid @@variable' + ((($declaration) ? ' declaration' : '')));
						};

						let $nameToken = $nextToken;
						let $name = '@@' + $nameToken.value;

						if ($declaration) {

							if (! ($scope.id!=null)) {
								$scope.id = T.Parser.getId();
								$output(`let $$${$scope.id} = ${T.staticVarsName}['${$scope.id}'] ??= {}`);
								$endStatement();
								$output("\n");
							};

							$scope.vars ??= { __proto__: null };

							if (($scope.vars[$name]!=null)) {

								T.error(`'${$name}' already declared`);
							}

							else {

								const each27 = T.Parser.context;
								for (let index = 0; index < each27.length; index++) {
									let $context = each27[index];
									if ($context.type === 'function' && ($context.vars?.[$name]!=null)) {
										T.warning(`'${$name}' overrides variable in higher function`);
									};
								}

								$scope.vars[$name] = { __proto__: null, token:$token };
							}
						}

						else { // not a declaration

							const each28 = T.Parser.context;
							for (let index = 0; index < each28.length; index++) {
								let $context = each28[index];
								if ($context.type === 'function' && ($context.vars?.[$name]!=null)) {
									$useScope = $context;
									break;
								};
							}

							let $used = false;

							if (! (T.Parser.context[0].type === 'array' && T.Parser.context[0].destructuredLeft)) {

								$used = true;

								$peekAhead(function($peekToken) {
									switch ($peekToken.type) {
										case 'space': case 'comment': case 'identifier': {
											null;
										}
										break;
										case 'assignment': {
											$used = false;
											return true;
										}
										break;
										default: {
											return true;
										}
										break;
									}
								}
								);
							};

							if ($used) {

								if (! ($useScope?.vars?.[$name]!=null)) {
									T.error(`'${$name}' not declared`);
								};

								$useScope.vars[$name].used = true;
							};
						}

						if (T.Parser.context[0].type === 'object' && T.Parser.context[0].side === 'key') {

							T.Parser.context[0].side = 'value';

							if ($nextToken.type !== 'identifier') {
								T.error('Invalid @@variable in destructuring');
							};


							// spread?
							if ($lastRealToken.type === 'keyword' && $lastRealToken.value === 'each') {
								null;
							}
							else {
								$output($nextToken.value + ':');
							}
						};

						$output(`$$${($useScope ?? $scope).id}.`);
					}

					break;
					case 'return': {

						const each29 = T.Parser.context;
						for (let index = 0; index < each29.length; index++) {
							let $context = each29[index];

							if ($context.type === 'function') {
								break;
							};

							if ($context.type === 'interpolation') {
								$context.hasOwnReturn = true;
								break;
							};
						}

						let $isAsync = false;

						$peekBehind(function($peekToken) {
							switch ($peekToken.type) {
								case 'space': case 'comment': {
									null;
								}
								break;
								case 'keyword': {
									if ($peekToken.value === 'async') {
										$isAsync = true;
										return true;
									}
								}
								break;
								default: {
									return true;
								}
								break;
							}
						}
						);

						if ($isAsync) {

							if ($lastToken.type === 'space') {
								T.output.pop();
							};

							$output(T.resolveVarName + '(');

							if ($nextToken.type === 'space') {
								$skip(1);
							}
						}

						else {

							$output('return' + ((((! ['space', 'newline'].includes($nextToken.type))) ? ' ' : '')));
						}

						$enterContext({
								__proto__: null,
								type: 'return',
								isAsync: $isAsync
							}
						);
					}

					break;
					case 'range': {

						if (T.Parser.context[0].type !== 'range') {
							T.error("Unexpected '..'");
						};

						// we've already converted the whole thing to .slice()


						// no start? Default to 0
						if ($lastRealToken.type === 'bracket' && $lastRealToken.value === '[') {
							$output('0');
						};


						// no end? Omit second argument to slice
						if (! ($nextRealToken.type === 'bracket' && $nextRealToken.value === ']')) {

							if (T.Parser.context[0].naturalStart) {
								$output(' - 1');
							};

							$output(', ');
						};

						if ($nextRealToken.type === 'operator' && $nextRealToken.value === '+') {
							T.Parser.context[0].naturalEnd = true;
						};
					}

					break;
					case 'bracket': {

						switch (true) {

							case $token.value === '{': {

								let $multiline = $lineEnds();
								let $destructuredLeft = $checkDestructuredLeft();

								if ($destructuredLeft && ! $isDeclaration()) {
									$enterContext({
											__proto__: null,
											type: 'destructured'
										}
									);
								};

								$enterContext({
										__proto__: null,
										type: 'object',
										side: 'key',
										multiline: $multiline,
										destructuredLeft: $destructuredLeft,
										keys: { __proto__: null }
									}
								);

								$output('{', ((($multiline) ? +1 : null)));

								if (T.config.pureObjects && ! ($destructuredLeft || T.Parser.context[1].type === 'function arguments')) {

									$output(((($multiline) ? "\n" : ' ')) + '__proto__: null');

									if ($nextRealToken.type === 'bracket' && $nextRealToken.value === '}' ) {// empty? Skip comma
										$output(' ');
									}
									else {
										$output(',');
									}
								};
							}


							break;
							case $token.value === '}': {

								switch (T.Parser.context[0].type) {

									case 'object': {

										$output('}', (((T.Parser.context[0].multiline) ? -1 : null)));
										$leaveContext();

										if (T.Parser.context[0].type === 'function arguments') {

											// prevent JS from choking on missing object argument
											$output(' = {}');
										};
									}

									break;
									case 'then': case 'else': {

										$leaveThenElse();
										$reprocessToken();
									}

									break;
									case 'function': {

										if (T.Parser.context[0].autoclose) {
											T.error("Unexpected '}'");
										};

										$leaveSingleLineFunction();
										$reprocessToken();
									}

									break;
									default: {

										T.error("Unexpected '}'");
									}

									break;
								}
							}
							break;
							case $token.value === '[': {

								let $rangeToken = null;

								$peekAhead(function($peekToken) {
									switch (true) {
										case $peekToken.type === 'newline' || $peekToken.value === ']': {
											return true;
										}
										break;
										case $peekToken.type === 'range': {
											$rangeToken = $peekToken;
											return true;
										}
										break;
									}
								}
								);

								if (($rangeToken!=null)) {

									$token.rangeStarts = true ;// for each loop ranges
									let $naturalStart = ($nextRealToken.type === 'operator' && $nextRealToken.value === '+');

									$enterContext({ __proto__: null, type: 'range', exclusive: $rangeToken.exclusive, naturalStart:$naturalStart, naturalEnd: false });

									$output('.slice(');
								}

								else { // not a range

									let $isIndex = (
										(['identifier', 'string', '@', '@@'].includes($lastRealToken.type)) ||
										($lastRealToken.type === 'bracket' && $lastRealToken.side === 'close')
									);

									let $multiline = false;

									if (! $isIndex) {
										if ($lineEnds()) {
											$multiline = true;
										};
									};

									if ($isIndex) {

										let $fromEnd = ($nextRealToken.type === 'operator' && $nextRealToken.value === '-');
										let $natural = ($nextRealToken.type === 'operator' && $nextRealToken.value === '+');

										$enterContext({ __proto__: null, type: 'index', fromEnd:$fromEnd, natural:$natural });

										if ($fromEnd) {
											$output('.at(');
										}
										else {
											$output('[');
										}
									}

									else { // not an index

										let $destructuredLeft = $checkDestructuredLeft();

										if ($destructuredLeft && ! $isDeclaration()) {
											$enterContext({
													__proto__: null,
													type: 'destructured'
												}
											);
										};

										$enterContext({
												__proto__: null,
												type: 'array',
												multiline: $multiline,
												destructuredLeft: $destructuredLeft
											}
										);
										$output('[', ((($multiline) ? +1 : null)));
									}
								}
							}

							break;
							case $token.value === ']': {

								switch (T.Parser.context[0].type) {

									case 'index': case 'array': {

										if (T.Parser.context[0].fromEnd) {

											$output(')');
										}

										else {

											if (T.Parser.context[0].natural) {
												$output(' - 1');
											};

											$output(']', (((T.Parser.context[0].multiline) ? -1 : null)));
										}

										$leaveContext();
									}

									break;
									case 'range': {

										$token.rangeEnds = true ;// for each loop ranges

										let $offset = 0;

										if (T.Parser.context[0].naturalEnd || ($lastRealToken.type === 'range' && T.Parser.context[0].naturalStart)) {
											$offset -= 1;
										};

										if (! (T.Parser.context[0].exclusive || $lastRealToken.type === 'range')) {
											$offset += 1;
										};

										switch ($offset) {
											case +1: {
												$output(' + 1');
											}
											break;
											case -1: {
												$output(' - 1');
											}

											break;
										}
										$output(')');

										$leaveContext();
									}

									break;
									case 'then': case 'else' : {// [if yes then 'yes' else 'no']

										$leaveThenElse();
										$reprocessToken();
									}

									break;
									case 'function': {

										if (T.Parser.context[0].autoclose) {
											T.error("Unexpected ']'");
										};

										$leaveSingleLineFunction();
										$reprocessToken();
									}

									break;
									default: {

										T.error("Unexpected ']'");
									}

									break;
								}
							}
							break;
							case $token.value === '(': {

								let $functionToken = null;
								let $brackets = 1;

								$peekAhead(function($peekToken, $peekTokenIndex) {

									switch ($peekToken.value) {
										case '(': {
											$brackets += 1;
										}
										break;
										case ')': {
											$brackets -= 1;
										}


										break;
									}
									// arriving at closing bracket? Let's see if next token is a 'function'
									if ($brackets === 0) {

										$peekAhead(function($peekFunctionToken, $peekFunctionTokenIndex) {

											if ($peekFunctionTokenIndex > $peekTokenIndex) {
												switch ($peekFunctionToken.type) {
													case 'function': {
														$functionToken = $peekFunctionToken;
														return true;
													}
													break;
													case 'space': case 'comment': {
														null;
													}
													break;
													default: {
														return true;
													}
													break;
												}
											};
										}
										);

										return true;
									};
								}
								);

								let $multiline = false;

								if (($functionToken!=null)) {

									$output('function');

									// for collecting arguments for later inserting into IIFE at end
									if (T.Parser.context[0].type === 'do' && T.Parser.context[0].iife) {
										T.Parser.collectOutputTokens({ __proto__: null, copy: true });
									};

									$enterContext({
											__proto__: null,
											type: 'function arguments'
										}
									);
								}

								else {

									$multiline = $lineEnds();

									$enterContext({
											__proto__: null,
											type: 'bracket',
											multiline: $multiline,
											expression: true 
										}// if something is in brackets, it's always an expression
									);
								}

								$output('(', ((($multiline) ? +1 : null)));
							}

							break;
							case $token.value === ')': {

								switch (true) {

									case T.Parser.context[0].type === 'bracket': {

										$output(')', (((T.Parser.context[0].multiline) ? -1 : null)));
										$leaveContext();
									}

									break;
									case T.Parser.context[0].type === 'function arguments': {

										$output(')');
										$leaveContext();

										$peekAhead(function($peekToken, $peekTokenIndex) {

											if ($peekToken.type === 'function') {

												let $autoclose = $isFunctionAutoclose($peekTokenIndex);

												let $context = {
													__proto__: null,
													type: 'function',
													autoclose: $autoclose,
												}


												// collected arguments tokens, for later use in IIFE call for 'do'
												if (T.Parser.context[0].type === 'do' && T.Parser.context[0].iife) {
													$context.argumentsOutputTokens = T.Parser.collectedOutputTokens();
												};

												$enterContext($context);

												if (T.Parser.leftContext?.type === 'function arguments') {
													T.Parser.context[0].vars = T.Parser.leftContext.vars;
												};

												$output(' {', ((($autoclose) ? +1 : null)));

												if ($autoclose) {
													$beginBlock();
												};

												if (! $autoclose) {
													$output(' return(');
												};

												$tokenIndex = $peekTokenIndex;
												return true;
											};
										}
										);
									}


									break;
									// inline then/else
									case ['then', 'else'].includes(T.Parser.context[0].type): {

										$leaveThenElse();
										$reprocessToken();
									}

									break;
									case T.Parser.context[0].type === 'function' && ! T.Parser.context[0].autoclose: {

										// `)`: closes generated return(...)
										// `}`: closes function
										// `)`: the actual `)` that was encountered
										$output(') })');
										$leaveContext() ;// leave function context
										$leaveContext() ;// leave bracket context
									}

									break;
									case $leaveInlineBlock(): {

										$reprocessToken();
									}

									break;
									default: {

										T.error("Unexpected ')'");
									}

									break;
								}
							}
							break;
							default: {

								$output($token.value);
							}

							break;
						}
					}
					break;
					case 'newline': {

						$handleNewline();

						if (($deferredInlineCommentToken!=null)) {
							$output(`//${$deferredInlineCommentToken.value.replace(new RegExp('<>', 'g'), '//')}`);
							// a comment line that ends a block comes out after the block's closing (#handleNewline above): T.compile puts it back on its own line
							T.output.at(-1).standaloneComment = $deferredInlineCommentToken.standalone;

							// a comment line followed by a blank line comes out INSIDE the block that only closes at the next code line; if that line is
							// at the comment's indent or less, the comment belongs to it: T.compile moves it behind the block's closing
							if ($deferredInlineCommentToken.standalone && T.Parser.context[0].autoclose && $deferredInlineCommentToken.indent <= T.Parser.context[0].inputIndent) {
								let $nextCodeIndent = null;
								$peekAhead(function($peekToken) {
									switch ($peekToken.type) {
										case 'newline': {
											$nextCodeIndent = $peekToken.indent;
										}
										break;
										case 'space': case 'comment': {
											null;
										}
										break;
										default: {
											return true;
										}
										break;
									}
								}
								);
								T.output.at(-1).movableComment = (($nextCodeIndent!=null) && $deferredInlineCommentToken.indent <= $nextCodeIndent);
							};

							$deferredInlineCommentToken = null;
						};

						$output("\n");
					}

					break;
					case 'assignment': {

						if ((! ['identifier', 'bracket'].includes($lastRealToken.type))) {
							T.error(`Cannot assign to ${$lastRealToken.type}`);
						};

						if ($lastToken.type !== 'space') {
							$output(' ');
						};

						if ($token.operator === '?') {
							$output('??=');
						}
						else {
							$output(($token.operator ?? '') + '=');
						}

						$token.destructured = T.Parser.leftContext?.destructuredLeft;
					}

					break;
					case 'identifier': {

						if (T.Parser.context[0].type === 'module' && T.Parser.context[0].side === 'key' && $lastToken.type !== '@') {
							T.error("Module keys must be prefixed with '@'");
						};

						if (T.Parser.context[0].type === 'multipleDeclaration' && $lastToken.type === '#') {

							T.Parser.context[0].names.push($token.value);
						}

						else {

							if ((T.Parser.findContext('function arguments')!=null) && ! ((['#', '@', 'dot'].includes($lastToken.type)) || ($lastRealToken.type === 'operator' && $lastRealToken.value === '?'))) {
								T.error(`Missing '#' for '${$token.value}'`);
							};


							// is this being used as a global?
							if (T.settings.warningUnknownGlobals && ! (T.Debug!=null)) {
								if (! (T.Parser.context[0].type === 'object' && T.Parser.context[0].side === 'key')) {
									if ((! ['#', '@', '@@', 'dot'].includes($lastRealToken.type))) {
										if ((! T.globals.includes($token.value))) {
											T.error(`Unknown identifier '${$token.value}'`);
										};
									};
								};
							};

							$output($token.value);
						}
					}

					break;
					default: {

						if (($token.value!=null) ) {// fallback: just output value

							$output($token.value);
						}

						else {

							null;//<- T.error("Unexpected #{token.type}")
						}
					}

					// count "things" (for our use case: expressions) in current context (and current context ONLY! NOT children)

					break;
				}
				if ((
					$token.type === 'newline' &&
					($nextToken!=null) &&
					((! ['newline', 'space', 'comment'].includes($nextToken.type))) &&
					(! ($nextToken.type === 'keyword' && $nextToken.value === 'else')) &&//elseOnOwnLine
					T.Parser.context[0].type !== 'bracket' &&
					$token.indent <= T.Parser.context[0].inputIndent+1
				)) {
					T.Parser.context[0].numExpressions += 1;
				};

				//

				$tokenIndex += 1;

				if ($tokenIndex >= T.tokens.length) {
					break;
				};
			}

			$leaveAutocloseContexts(0);
		},


		tokenContextH: function($context) {

			let $contextH = '';

			if (($context!=null)) {

				const each30 = $context;
				for (let index = 0; index < each30.length; index++) {
					let $c = each30[index];
					$contextH += `<div class="${$c.type.replace(new RegExp(' ', 'g'), '-')}">\n`;
					$contextH += `\t<b>${$c.type}</b>\n`;
					$contextH += `\tindent ${$c.inputIndent}\n`;
					$contextH += `\t${(($c.autoclose) ? ' [ac] ' : '')}\n`;
					$contextH += `\t${(($c.multiline) ? ' [m] ' : '')}\n`;
					$contextH += `\t${((($c.name!=null)) ? `[${$c.name}]` : '')}\n`;
					$contextH += `\t${((($c.side!=null)) ? `[${$c.side}]` : '')}\n`;
					$contextH += `\t${((($c.vars!=null)) ? ` [ ${keys($c.vars).join(' ')} ] ` : '')}\n`;
					$contextH += `\t${(($c.arguments?.length > 0) ? ` ( ${$c.arguments.join(' ')} ) ` : '')}\n`;
					$contextH += "</div>";
				}
			};

			return $contextH;
		},


		// invert: find closest context that is NOT of type
		findContext: function($type, $invert = false) {

			const each31 = T.Parser.context;
			for (let index = 0; index < each31.length; index++) {
				let $context = each31[index];
				if ((
					((! $invert) && $context.type === $type) ||
					(($invert) && $context.type !== $type)
				)) {
					return $context;
				};
			}

			return null;
		},


		collectOutputTokens: function({ copy:$copy = false } = {}) {

			T.Parser.outputTokensBuffer = [];
			T.Parser.outputTokensBufferCopy = $copy;
		},


		collectedOutputTokens: function() {

			let $outputTokens = T.Parser.outputTokensBuffer;
			T.Parser.outputTokensBuffer = null;
			return $outputTokens;
		},


		getId: function() {

			T.Parser.id += 1;

			return T.Parser.id;
		},


		// trims space tokens at beginning and end of output token array
		trimOutputTokens: function($outputTokens) {

			// trim space at end
			const each32 = $outputTokens;
			for (let index = each32.length-1; index >= 0; index--) {
				let $outputToken = each32[index];
				if ($outputToken.token.type === 'space') {
					$outputTokens.pop();
				}
				else {
					break;
				}
			}


			// trim space at start
			let $start = 0;

			const each33 = $outputTokens;
			for (let index = 0; index < each33.length; index++) {
				let $outputToken = each33[index];
				if ($outputToken.token.type === 'space') {
					$start += 1;
				}
				else {
					break;
				}
			}

			return $outputTokens.slice($start);
		},


		inExpression: function($level = 0) {

			const each34 = T.Parser.context;
			for (let $index = 0; $index < each34.length; $index++) {
				let $context = each34[$index];
				if (!( $index >= $level)) continue;

				if ($context.expression) {
					return true;
				};
			}

			return false;
		},


		addObjectKey: function($key) {

			if (T.Parser.context[0].keys[$key]?.declared) {
				T.error(`Key '${$key}' already declared`);
			};

			if ((T.Parser.context[0].keys[$key]!=null)) {
				T.Parser.context[0].keys[$key].declared = true;
			}
			else {
				T.Parser.context[0].keys[$key] = { __proto__: null, declared: true, used: false };
			}
		},
	})


})();
'use strict';

(function() {
	globalThis.T.Macros = Object.seal({

		// runtime state (modules are sealed, so these need declaring)
		macros: undefined,


		processMacros: function() {

			T.Macros.macros = { __proto__: null };

			let $macroIndent = null;
			let $tokenIndex = 0;

			while ($tokenIndex < T.tokens.length) {

				let $token = T.tokens[$tokenIndex];

				switch ($token.type) {

					case 'newline': {

						$macroIndent = $token.indent ;// used to detect macro block end
					}

					break;
					case 'keyword': {

						if ($token.value === 'macro' && T.tokens[$tokenIndex+1].type !== 'declaration') {

							let $nameToken = T.tokens[$tokenIndex+2];

							if ($nameToken.type !== 'identifier') {
								T.error('Invalid macro definition');
							};

							let $name = T.tokens[$tokenIndex+2].value;

							if (! $name.startsWith('!')) {
								T.error("Macro name must start with '!'");
							};

							let $daMacro = { __proto__: null, tokens: [] };

							let $macroStartTokenIndex = $tokenIndex;

							$tokenIndex += 3;
							let $state = null;

							while ($tokenIndex < T.tokens.length) {

								let $macroToken = T.tokens[$tokenIndex];

								if ($macroToken.type === 'newline' && $macroToken.indent <= $macroIndent) {

									let $nextToken = T.tokens[$tokenIndex+1];

									if (! ($nextToken!=null)) {
										break;
									};

									if ((! ['newline', 'comment'].includes($nextToken.type))) {
										// we allow closing brackets on the same indent level as the macro definition, for situations like:
										//
										// macro FOO -> (
										//     1 + 2
										// )
										if (! ($nextToken.type === 'bracket' && $nextToken.side === 'close')) {
											break;
										};
									};
								};

								switch ($state) {

									case null: {

										switch (true) {

											case $macroToken.type === 'bracket' && $macroToken.value === '(': {
												$state = 'args';
											}

											break;
											case $macroToken.type === 'declaration': {
												$state = 'body';
											}

											break;
											case ['space', 'comment'].includes($macroToken.type): {
												null;
											}

											break;
											default: {
												T.error(`Unexpected ${$macroToken.type} in macro definition`);
											}

											break;
										}
									}
									break;
									case 'args': {

										switch (true) {

											case $macroToken.type === 'bracket' && $macroToken.value === ')': {
												null;
											}

											break;
											case $macroToken.type === 'declaration': {
												$state = 'body';
											}

											break;
											case $macroToken.type === 'identifier': {
												$daMacro.args ??= [];
												$daMacro.args.push($macroToken.value);
											}

											break;
											case ['space', 'comment', 'comma'].includes($macroToken.type): {
												null;
											}

											break;
											default: {
												T.error(`Unexpected ${$macroToken.type} in macro arguments`);
											}

											break;
										}
									}
									break;
									case 'body': {

										$daMacro.tokens.push($macroToken);
									}

									break;
								}
								$tokenIndex += 1;
							}

							// trim space / newlines / comments at start and end (the definition runs on through following blank and comment lines, which belong to the code after it)

							let $first = 0;

							const each1 = $daMacro.tokens;
							for (let $index = 0; $index < each1.length; $index++) {
								let $macroToken = each1[$index];
								if ((! ['space', 'newline', 'comment'].includes($macroToken.type))) {
									$first = $index;
									break;
								};
							}

							let $last = $daMacro.tokens.length-1;

							const each2 = $daMacro.tokens;
							for (let $index = each2.length-1; $index >= 0; $index--) {
								let $macroToken = each2[$index];
								if ((! ['space', 'newline', 'comment'].includes($macroToken.type))) {
									$last = $index;
									break;
								};
							}

							// normalize indent (only up to #last: the trailing newlines stay in the stream, untouched)

							let $minIndent = Infinity;

							const each3 = $daMacro.tokens;
							for (let $index = 0; $index < each3.length; $index++) {
								let $macroToken = each3[$index];
								if (!( $macroToken.type === 'newline' && $index <= $last)) continue;

								if (($daMacro.tokens[$index+1]!=null) && ((! ['newline', 'comment'].includes($daMacro.tokens[$index+1]?.type))) && ($macroToken.indent!=null) && $macroToken.indent < $minIndent) {
									$minIndent = $macroToken.indent;
								};
							}

							const each4 = $daMacro.tokens;
							for (let $index = 0; $index < each4.length; $index++) {
								let $macroToken = each4[$index];
								if (!( $macroToken.type === 'newline' && $index <= $last)) continue;

								if ($macroToken.indent >= $minIndent) {
									$macroToken.indent -= $minIndent;
								};
							}


							// trailing blank lines and comments belong to the code after the definition: they stay in the token stream
							let $trailing = $daMacro.tokens.length - 1 - $last;
							$daMacro.tokens = $daMacro.tokens.slice($first, $last + 1);

							let $numTokens = $tokenIndex - $trailing - $macroStartTokenIndex + 1;
							T.tokens.splice($macroStartTokenIndex, $numTokens);
							$tokenIndex = $macroStartTokenIndex - 1;

							//

							T.Macros.macros[$name] = $daMacro;
						};
					}

					break;
				}
				$tokenIndex += 1;
			}

			// expand

			$tokenIndex = 2;
			let $expandIndent = 0;

			while ($tokenIndex < T.tokens.length-1) {
				$tokenIndex += 1;

				let $token = T.tokens[$tokenIndex];

				if ($token.type === 'newline') {
					$expandIndent = $token.indent;
				};

				if ($token.type !== 'identifier') {
					continue;
				};

				const with5 = T.tokens[$tokenIndex-2];

				if (with5.type === 'keyword' && with5.value === 'macro') {
					continue;
				};

				const with6 = T.tokens[$tokenIndex-1];

				if (['#', '@', '@@'].includes(with6.type)) {
					continue;
				};

				let $daMacro = T.Macros.macros[$token.value];

				if (! ($daMacro?.tokens!=null)) {
					continue;
				};

				let $state = null;
				let $argIndex = 0;

				let $argTokens = { __proto__: null } ;// arg:[tokens]

				if (($daMacro.args!=null)) {
					const each7 = $daMacro.args;
					for (let index = 0; index < each7.length; index++) {
						let $arg = each7[index];
						$argTokens[$arg] = [];
					}
				};

				let $brackets = { __proto__: null, '(': 1, '[': 0, '{': 0 };
				let $insertTokenIndex = $tokenIndex;

				while ($tokenIndex < T.tokens.length-1) {
					$tokenIndex += 1;

					let $callToken = T.tokens[$tokenIndex];

					switch ($state) {

						case null: {

							switch ($callToken.type) {

								case 'space': case 'comment': {

									null;
								}

								break;
								case 'bracket': {

									if ($callToken.value === '(') {

										// macros without args can be used with brackets too! Then they're just considered part of the local code
										if (($daMacro.args!=null)) {
											$state = 'args';
										}
										else {
											$state = 'expand';
											$tokenIndex -= 1 ;// include bracket in expansion
											break;
										}
									}

									else { // no opening bracket

										if (($daMacro.args!=null)) {
											T.error('Macro with arguments called without arguments');
										}
										else {
											$state = 'expand';
											$tokenIndex -= 1;
										}
									}
								}

								break;
								default: {

									$state = 'expand';
									$tokenIndex -= 1;
								}

								break;
							}
						}
						break;
						case 'args': {

							let $pushToken = true;

							switch ($callToken.type) {

								case 'comma': {

									if ($brackets['('] === 1 && $brackets['['] === 0 && $brackets['{'] === 0) {

										$argIndex += 1;
										$pushToken = false;

										if ($argIndex >= $daMacro.args.length) {
											T.error(`Too many arguments to macro '${$token.value}'`);
										};
									};
								}
								break;
								case 'bracket': {

									let $bracket = T.openBracket[$callToken.value];

									$brackets[$bracket] += ((($callToken.side === 'open') ? +1 : -1));

									if ($callToken.value === ')' && $brackets['('] === 0) {
										$state = 'expand';
										$pushToken = false;
									};
								}

								break;
							}
							if ($pushToken) {
								$argTokens[$daMacro.args[$argIndex]].push($callToken);
							};
						}

						break;
						case 'expand': {

							let $insertTokens = JSON.parse(JSON.stringify($daMacro.tokens)) ;// deep copy; no SevenApp clone(), the compiler runs standalone

							let $insertArgsTokenIndex = -1 ;// -1: the loop pre-increments, and the body may start with an argument

							while ($insertArgsTokenIndex < $insertTokens.length-1) {
								$insertArgsTokenIndex += 1;

								let $insertToken = $insertTokens[$insertArgsTokenIndex];

								switch ($insertToken.type) {

									case 'newline': {
										$insertToken.indent += $expandIndent;
									}

									break;
									case 'identifier': {

										if (($daMacro.args!=null)) {

											if ((! ['#', '@', '@@'].includes($insertTokens[$insertArgsTokenIndex-1]?.type))) {

												let $argReplaceTokens = $argTokens[$insertToken.value];

												if (($argReplaceTokens!=null)) {

													if ($argReplaceTokens[0]?.type === 'space') {
														$argReplaceTokens.shift();
													};

													if ($argReplaceTokens.at(-1)?.type === 'space') {
														$argReplaceTokens.pop();
													};


													// omitted argument -> undefined
													if ($argReplaceTokens.length === 0) {
														$argReplaceTokens = [{ __proto__: null, type: 'keyword', value: 'undefined', row: $insertToken.row, col: $insertToken.col }];
													};

													$insertTokens.splice($insertArgsTokenIndex, 1, ... $argReplaceTokens);
													$insertArgsTokenIndex += $argReplaceTokens.length - 1;
												};
											};
										};
									}

									break;
								}
							}
							let $deleteTokens = $tokenIndex - $insertTokenIndex;
							T.tokens.splice($insertTokenIndex, $deleteTokens, ... $insertTokens);
							$tokenIndex += $insertTokens.length - $deleteTokens;
							$state = 'done';
						}

						break;
					}
					if ($state === 'done') {
						break;
					};
				}
			}
		},
	})


})();