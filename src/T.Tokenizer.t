module T.Tokenizer

	<> runtime state (modules are sealed, so these need declaring)
	@context, @pos, @row, @col, @input


	@whiteSpace: " \t\r"

	@identifierChars: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_$öäüÖÄÜßáéíóúàèìòùÁÉÍÓÚÀÈÌÒÙñÑ!'

	@keywords: ['if','then','each','yes','no','else','in','switch','break','macro','loop','while','do','when','not','delete','new','by','as','with','undefined','skip','catch','try','none','async','await','throw', 'typeof','instanceof','require','import','module','bit', 'this', 'BREAK']
	
	
	@tokenize: ->
	
		@context :: []
		T.tokens :: []

		#skipChars: 0
		
		@pos :: none
		@row :: 1
		@col :: 0

		#enterContext: (#state) ->
		
			with #state
				.value :: ''

			@context.unshift(#state)
			
		#leaveContext: ->
			@context.shift()
	
		#skip: (#skip) ->
			#skipChars :: #skip
			
		<> necessary for parser to recognize first line as new line
		@addToken({ type: 'newline', indent: 0 })

		#enterContext({ type: 'global' })
		
		#pos: -1
		
		while #pos < @input.length
			#pos +: 1
		
			@pos :: #pos

			#char: @input[#pos]
			#lastChar: @input[#pos-1]
			#nextChar: @input[#pos+1]
			#nextNextChar: @input[#pos+2]

			if #lastChar = "\n"
				@row +: 1
				@col :: 1
			else
				@col +: 1
		
			if #skipChars
				#skipChars -: 1
				skip

			<><> leaves
			<><> has to be 'if' because multiple contexts can be left at once
			<><> have to be in the order in which they can be left
			
			<> leave newline?
			if @context[0].type = 'newline' & #char != "\t"
			
				if #char = ' '
					T.error('Space in indentation')
			
				@addToken({ type: 'newline', indent: @context[0].indent })
				#leaveContext()

			<> leave string?
			if @context[0].type = 'string' & #char = @context[0].quote & not @escaped()

				#triple: (#nextChar = #nextNextChar = #char)
			
				if #triple
					#skip(2)
					
				if @context[0].multiline = #triple

					#isImport: no
					#done: no
					
					each T.tokens as #token[#index-] when not #done
						switch #token.type
							when 'space', 'comment'
								none
							when 'keyword'
								if #token.value = 'import'
									T.tokens.splice(#index, (if T.tokens[#index+1].type = 'space' then 2 else 1))
									#done :: #isImport :: yes
							else
								#done :: yes
								
					if #isImport

						#path: @context[0].value
						
						if '.' not in #path
							#path +: '.t'
							
						#indent: 0
							
						each T.tokens as #token[-]
							if #token.type = 'newline'
								#indent :: #token.indent
								break

						#levelsUp: (#path.match(new RegExp('\.\.\/', 'g'))?.length ? 0)
						#path :: #path.replace(new RegExp('\.\.\/', 'g'), '')

						#myPath: T.path.split('/')[..<-(#levelsUp+1)].join('/') + '/'

						if #myPath = '/'
							#myPath :: ''
							
						#found: no
						
						each T.files as :#file
							if #file.path = #myPath + #path
								#found :: yes

								<> while we tokenize the imported stuff, it is NOT IN THE ORIGINAL SOURCE FILE so we have to correct our row counting for the source map etc.!
								@row -: #file.lines.length + 1

								#text: #file.lines.map((#line) -> (("\t".repeat(#indent)) + #line)).join("\n")
								@input :: @input[0..#pos] + "\n" + #text + "\n" + @input[#pos+1..]
								break
								
						if not #found
							T.error("import '<<#path>>' not found")
								
					else

						@addToken({ type: 'string', value: @context[0].value, quote: @context[0].quote, multiline: @context[0].multiline })

					#leaveContext()
					skip
					
			<> leave comment inline?
			if @context[0].type = 'comment' & @context[0].inline & #char = "\n"
			
				@addToken({ type: 'comment', value: @context[0].value, inline: yes })
				#leaveContext()
				
			<> leave comment?
			if @context[0].type = 'comment' & (not @context[0].inline) & #char = '>' & #nextChar = '>'
			
				@context[0].level -: 1
				
				if @context[0].level < 0
					#skip(1)
					@addToken({ type: 'comment', value: @context[0].value })
					#leaveContext()
					skip <> necessary so we don't treat a single '>>' as 'comment end' -> 'interpolation end'

			<> leave identifier?
			if @context[0].type = 'identifier' & #char not in @identifierChars
			
				#identifier: @context[0].value
				
				#type: if (T.tokens[-1].type not in ['dot', '#', '@', '@@']) & (#identifier in @keywords)
					'keyword'
				else
					'identifier'
			
				@addToken({ #type, value: #identifier, col: (@col-#identifier.length) })
				
				#leaveContext()
				
			<> leave number?
			if @context[0].type = 'number' & ((#char not in '0123456789.exabcdef') | << range >> #char = '.' & #nextChar = '.')
			
				@addToken({ type: 'number', value: @context[0].value })
				#leaveContext()
				
			<> leave space?
			if @context[0].type = 'space' & #char not in @whiteSpace
			
				<> skip trailing space
				if #char != "\n"
					@addToken({ type: 'space', length: @context[0].length, value: @context[0].value })

				#leaveContext()

			<> leave interpolation inline?
			if @context[0].type = 'interpolation' & @context[0].inline & #char = "\n"

				@addToken({ type: 'interpolation end' })
				#leaveContext()
				@context[0].value :: '' <> old context is reused for rest of string

			<> leave interpolation?
			if #char = '>' & #nextChar = '>' & not @escaped()
			
				switch
				
					when @context[0].type = 'interpolation'
		
						@addToken({ type: 'interpolation end' })
						#skip(1)
						#leaveContext()
						@context[0].value :: '' <> old context is reused for rest of string
						
					when @context[0].type = 'string' & @context[0].quote = "'"
						none
						
					when @context[0].type = 'comment'
						none
						
					else
					
						T.error("Unexpected '\>>' outside interpolation")

			if #skipChars > 0
				skip

			<><> enters
		
			switch

				<> enter comment?
				when @context[0].type in ['global', 'interpolation'] & #char = '<' & (#nextChar in ['<', '>'])
					#enterContext({ type: 'comment', inline: (#nextChar = '>'), level: 0 })
					#skip(1)
					
				<> enter nested comment?
				when @context[0].type = 'comment' & (not @context[0].inline) & #char = '<' & #nextChar = '<'
					@context[0].level +: 1
					#skip(2)
					
				<> enter newline?
				when @context[0].type not in ['comment', 'string'] & #char = "\n"
					#enterContext({ type: 'newline', indent: 0 })
					skip
					
				<> enter string?
				when @context[0].type not in ['comment', 'string'] & #char in ['"', "'"]
				
					if #nextChar = #nextNextChar = #char
						#enterContext({ type: 'string', quote: #char, multiline: yes })
						#skip(2) <> skip rest of quotes
					else
						#enterContext({ type: 'string', quote: #char, multiline: no })
						skip <> skip quote

				<> enter interpolation?
				when @context[0].type = 'string' & @context[0].quote != "'" & #char = '<' & (#nextChar in ['<', '>']) & not @escaped()
					#inline: (#nextChar = '>')
					@addToken({ type: 'string', value: @context[0].value, quote: @context[0].quote, multiline: @context[0].multiline })
					#enterContext({ type: 'interpolation', #inline })
					#skip(1)
					@addToken({ type: 'interpolation start', #inline })

				<> enter space?
				when @context[0].type not in ['comment', 'string', 'space', 'newline'] & #char in @whiteSpace
					if #lastChar = "\n"
						T.error('Space in indentation')
					else
						#enterContext({ type: 'space', length: 0 })
					
				<> enter identifier?
				when @context[0].type not in ['comment', 'string', 'identifier', 'number'] & #char in @identifierChars & #char not in '0123456789+-' & #nextChar != '='
					#enterContext({ type: 'identifier' })
					
				<> enter number?
				when @context[0].type not in ['comment', 'string', 'identifier', 'number'] & #char in '0123456789'
					#enterContext({ type: 'number' })

			if #skipChars > 0
				skip

			<><> handle current state
			
			switch
			
				when @context[0].type = 'newline'
					@context[0].indent +: 1
					
				when @context[0].type = 'space'
				
					@context[0].length +: 1
					@context[0].value +: #char

				when @context[0].type not in ['comment', 'string'] & #char = ':'
					switch

						when #lastChar in '+-*/%?'

							if #nextChar = ':'
								T.error("Unexpected '::' in assignment operator")
						
							@addToken({ type: 'assignment', operator: #lastChar })

						when #nextChar = ':'
							@addToken({ type: 'assignment' })
							#skip(1)
							
						else
							@addToken({ type: 'declaration' })

				when @context[0].type not in ['comment', 'string'] & #char = '~' & #lastChar != '<' & #nextChar != '>'
					@addToken({ type: 'await' })

				when @context[0].type not in ['comment', 'string'] & #char in ['-', '~', '='] & #nextChar = '>'

					if #char = '='
						T.error("Legacy use of '=>'")
				
					#isAsync: (#char = '~')
					
					@addToken({ type: 'function', #isAsync })
					#skip(1)

				when @context[0].type not in ['comment', 'string'] & #char = '<' & #lastChar != '.' & #nextChar in ['-', '~']
					@addToken({ type: 'return', isAsync: (#nextChar = '~') })
					#skip(1)

				when @context[0].type not in ['comment', 'string'] & #char = '!' & #nextChar = '='
					@addToken({ type: 'comparison', value: '!=' })
					#skip(1)
					
				when @context[0].type not in ['comment', 'string'] & #char = '='
				
					if #nextChar = '='
						T.error("Unexpected '==', '=' intended?")
				
					@addToken({ type: 'comparison', value: '=' })
					
				when @context[0].type not in ['comment', 'string'] & #char = '>'
					switch #nextChar
						when '='
							@addToken({ type: 'comparison', value: '>=' })
							#skip(1)
						when '>'
							T.error("Unexpected '\>>'")
						else
							@addToken({ type: 'comparison', value: '>' })

				when @context[0].type not in ['comment', 'string'] & #char = '<'
					switch
						when #nextChar = '='
							@addToken({ type: 'comparison', value: '<=' })
							#skip(1)
						when T.tokens[-1].type = 'range'
							T.tokens[-1].exclusive :: yes
						when T.tokens[-1].type = 'space' & T.tokens[-2].type = 'range'
							T.tokens.pop()
							T.tokens[-1].exclusive :: yes
						else
							@addToken({ type: 'comparison', value: '<' })

				when @context[0].type not in ['comment', 'string'] & #char in '+-*/%' & #nextChar != ':'

					switch
					
						when #char = #nextChar = '*'
	
							@addToken({ type: 'operator', value: '**' })
							#skip(1)
	
						when #char = #nextChar = '/'
	
							@addToken({ type: 'operator', value: '//' })
							#skip(1)
							
						when #char in ['+', '-'] & #nextChar = #char

							T.error("Illegal operator '<<#char>><<#char>>', '<<#char>>: 1' intended?")
	
						when #nextChar = '='
						
							T.error("Illegal operator '<<#char>><<#nextChar>>', '<<#char>>:' intended?")
								
						else
								
							@addToken({ type: 'operator', value: #char })
						
				when @context[0].type not in ['comment', 'string'] & #char in '&|?^' & #nextChar != ':'
					switch #nextChar
						when '.'
							@addToken({ type: 'dot', value: '?.' })
							#skip(1)
						when #char
							T.error("Invalid operator '<<#char>><<#char>>', '<<#char>>' intended?")
						else
							@addToken({ type: 'operator', value: #char })
						
				when @context[0].type not in ['comment', 'string'] & #char = ','
					@addToken({ type: 'comma', value: #char })
						
				when @context[0].type not in ['comment', 'string', 'number'] & #char = '.'
					if #nextChar = '.'
						if #nextNextChar = '.'
							T.error("Legacy '...' operator, spread ('each') or exclusive range ('..<') intended?")
						else
							@addToken({ type: 'range', exclusive: no })
							#skip(1)
					else
						@addToken({ type: 'dot', value: '.' })

				when @context[0].type not in ['comment', 'string'] & #char in '({['
					@addToken({ type: 'bracket', side: 'open', value: #char })

				when @context[0].type not in ['comment', 'string'] & #char in ']})'
					@addToken({ type: 'bracket', side: 'close', value: #char })

				when @context[0].type not in ['comment', 'string'] & #char = '@'
					
					if #nextChar = '@'

						if not T.needStaticVars
							T.needStaticVars :: yes

						@addToken({ type: '@@', value: '@@' })
						#skip(1)

					else

						@addToken({ type: '@', value: '@' })

				when @context[0].type not in ['comment', 'string'] & #char = '#'
					@addToken({ type: '#', value: '#' })

				when @context[0].type = 'string'

					switch
						<> skip escape for quote (but not an escaped backslash before the closing quote: "\\")
						when #char = "\\" & #nextChar = @context[0].quote & not @escaped()
							none
						when #char = "\n" & not @context[0].multiline
							T.error('Newline in string')
						else
							@context[0].value +: #char
						
				else
				
					@context[0].value +: #char
					
		@addToken({ type: 'newline', indent: 0 })
		
		<> check bracket nesting
		
		<> interpolation matching is not fully effective due to tokens being generated depending on string/interpolation context, but... could be fixed in the future.

		do <> forward
			
			#brackets: { '(': 0, '[': 0, '{': 0, '<<': 0 }
			
			each T.tokens as #token when #token.type in ['bracket', 'interpolation start', 'interpolation end']
	
				#bracket: switch #token.type
					when 'bracket'
						T.openBracket[#token.value]
					when 'interpolation start', 'interpolation end'
						'<<'
			
				#brackets[#bracket] +: switch #token.side
					when 'open'
						+1
					when 'close'
						-1
					else
						switch #token.type
							when 'interpolation start'
								+1
							when 'interpolation end'
								-1
					
				if #brackets[#bracket] < 0
					T.error("Unmatched <<if #token.type = 'bracket' then "'<<#token.value>>'" else #token.type>>")

		do <> backward
			
			#brackets: { '(': 0, '[': 0, '{': 0, '<<': 0 }
			
			each T.tokens as #token[-] when #token.type in ['bracket', 'interpolation start', 'interpolation end']
	
				#bracket: switch #token.type
					when 'bracket'
						T.openBracket[#token.value]
					when 'interpolation start', 'interpolation end'
						'<<'
			
				#brackets[#bracket] -: switch #token.side
					when 'open'
						+1
					when 'close'
						-1
					else
						switch #token.type
							when 'interpolation start'
								+1
							when 'interpolation end'
								-1
					
				if #brackets[#bracket] < 0
					T.error("Unmatched <<if #token.type = 'bracket' then "'<<#token.value>>'" else #token.type>>")

		<>
					
		if T.Debug?
			log("T.tokenize  <<T.tokens.length>> tokens")


	@preprocessTokens: ->

		each T.tokens as #token[#tokenIndex-]

			<> convert ~> to -> async ->
			if #token.type = 'function' & #token.isAsync
				@addToken({ type: 'space', value: ' ', length: 1 }, #tokenIndex+1)
				@addToken({ type: 'keyword', value: 'async' }, #tokenIndex+2)
				@addToken({ type: 'space', value: ' ', length: 1 }, #tokenIndex+3)
				@addToken({ type: 'function' }, #tokenIndex+4)
				
			<> convert <~ to async <-
			if #token.type = 'return' & #token.isAsync
				@addToken({ type: 'keyword', value: 'async' }, #tokenIndex+0)
				@addToken({ type: 'space', value: ' ', length: 1 }, #tokenIndex+1)

		<> convert `//` to `**(1/...)`
		each T.tokens as #token[#tokenIndex-]

			if #token.type = 'operator' & #token.value = '//'
			
				#nextToken: T.tokens[#tokenIndex+1]
			
				#offset: if #nextToken?.type = 'space'
					#nextToken.length
				else
					0
			
				#denom: @findExpressionOrValue({ #tokenIndex, dir: +1, mode: 'value', trim: no })
				@addToken({ type: 'bracket', value: ')', side: 'close' }, #tokenIndex + #denom.length + 1)
			
				@addToken({ type: 'bracket', value: '(', side: 'open' }, #tokenIndex+#offset+1)
				@addToken({ type: 'number', value: '1' }, #tokenIndex+#offset+2)
				@addToken({ type: 'operator', value: '/' }, #tokenIndex+#offset+3)
				
				#token.value :: '**'
				
		<> convert chained comparisons
		
		#tokenIndex: 0
		
		while #tokenIndex < T.tokens.length-1
			#tokenIndex +: 1
		
			#token: T.tokens[#tokenIndex]
			
			if #token.type != 'comparison'
				skip
		
			#chained: no
			#brackets: { '(': 0, '[': 0, '{': 0 }
			#lastTokenIndex: none
			
			each [#tokenIndex+1..<T.tokens.length] as #peekTokenIndex
			
				#peekToken: T.tokens[#peekTokenIndex]
			
				#noBrackets: (#brackets['('] = #brackets['['] = #brackets['{'] = 0)
				#done: no

				switch #peekToken.type

					when 'newline', 'interpolation end', 'comma'
					
						if #noBrackets
							#done :: yes
							
					when 'keyword'
					
						if #noBrackets
							if #peekToken.value in ['then', 'else']
								#done :: yes

					when 'bracket'
		
						#bracket: T.openBracket[#peekToken.value]
						#brackets[#bracket] +: (if #peekToken.side = 'open' then +1 else -1)
						
						if #brackets[#bracket] < 0
							#done :: yes
						
					when 'operator'
					
						if #noBrackets
							#done :: yes
							
					when 'comparison'
					
						if #noBrackets
							#chained :: yes
							#lastTokenIndex :: #peekTokenIndex
							#done :: yes
							
				if #done
					break
					
			if #chained

				if not T.needRefVar
					T.needRefVar :: yes
			
				#tokenIndex +: 1

				@addToken({ type: 'space', value: ' ', length: 1 }, #tokenIndex)
				@addToken({ type: 'bracket', value: '(', side: 'open' }, #tokenIndex+1)
				@addToken({ type: 'identifier', value: T.refVarName }, #tokenIndex+2)
				@addToken({ type: 'space', value: ' ', length: 1 }, #tokenIndex+3)
				@addToken({ type: 'assignment' }, #tokenIndex+4)
				#tokenIndex +: 5
			
				#oldLength: T.tokens.length

				@addToken({ type: 'bracket', value: ')', side: 'close' }, #lastTokenIndex+4)
				@addToken({ type: 'space', value: ' ', length: 1 }, #lastTokenIndex+5)
				@addToken({ type: 'operator', value: '&' }, #lastTokenIndex+6)
				@addToken({ type: 'space', value: ' ', length: 1 }, #lastTokenIndex+7)
				@addToken({ type: 'identifier', value: T.refVarName }, #lastTokenIndex+8)
				
				<> trust me, this is correct and enables arbitrary length chains without recursion 🚽
				#tokenIndex +: T.tokens.length - #oldLength

		<> wrap existential (foo?) in parenthesis
		
		#tokenIndex :: 0
		
		loop
		
			#token: T.tokens[#tokenIndex]
		
			if #token.type = 'operator' & #token.value = '?' & T.tokens[#tokenIndex-1].type != 'space' & not (T.tokens[#tokenIndex+1].type = 'bracket' & T.tokens[#tokenIndex+1].value in ['(', '['])
			
				T.tokens.splice(#tokenIndex+1, 0,
					type: 'bracket'
					value: ')'
					side: 'close'
				)
				
				#left: @findExpressionOrValue({ dir: -1, #tokenIndex, mode: 'value' })
				
				T.tokens.splice(#tokenIndex-#left.length, 0,
					type: 'bracket'
					value: '('
					side: 'open'
				)
				
				#tokenIndex +: 2
				
			#tokenIndex +: 1
			
			if #tokenIndex >= T.tokens.length
				break
				
		<> Rearrange 'in'
		
		loop

			#inFound: no
			
			each T.tokens as #token[#tokenIndex]
			
				if #token.type = 'keyword' & #token.value = 'in' & T.tokens[#tokenIndex+1].type != 'declaration'
				
					#inFound :: yes

					#isNot: (
						T.tokens[#tokenIndex-2].type = 'keyword' &
						T.tokens[#tokenIndex-2].value = 'not'
					)
					
					#notTokensLeft: []
					#notTokensRight: []
					
					if #isNot

						T.tokens.splice(#tokenIndex-2, 2)
						#tokenIndex -: 2
						
						#notTokensLeft.push(
							{ type: 'bracket', value: '(', side: 'open' },
							{ type: 'keyword', value: 'not' },
							{ type: 'space', value: ' ' }
						)
						#notTokensRight.push(
							{ type: 'bracket', value: ')', side: 'close' }
						)
	
					#left: @findExpressionOrValue({ dir: -1, #tokenIndex, mode: 'expression' })
					#right: @findExpressionOrValue({ dir: +1, #tokenIndex, mode: 'expression' })
					
					<> enclosing brackets commented out... not strictly necessary
					T.tokens :: [
						each T.tokens[..<(#tokenIndex - #left.length - 1)]
						<>{ type: 'bracket', value: '(', side: 'open' }
						each #notTokensLeft
						each #right
						{ type: 'dot', value: '.' }
						{ type: 'identifier', value: 'includes' }
						{ type: 'bracket', side: 'open', value: '(' }
						each #left
						{ type: 'bracket', side: 'close', value: ')' }
						each #notTokensRight
						<>{ type: 'bracket', side: 'close', value: ')' }
						each T.tokens[(#tokenIndex + #right.length + 2)..]
					]
					
					break
					
			if not #inFound
				break

		<> normalize indent in multiline strings
		<> CURRENTLY BROKEN for edge cases with interpolation (minIndent with closing `>>` from interpolation either on same line or next line, etc.)
		if T.config.normalizeMultilineStrings
			
			each T.tokens as #token[#tokenIndex]
			
				if (
					(#token.type = 'string' & #token.multiline) |
					(#token.type = 'comment' & not #token.inline)
				)
					<> remove first and last lines if they're essentially empty -- they belong to the start and end of the triple-quote!
	
					if T.tokens[#tokenIndex-1].type != 'interpolation end'
						
						#lines: #token.value.split("\n")
						
						if #lines[0].trim() = ''
							#token.value :: #lines[1..].join("\n")
						
					if T.tokens[#tokenIndex+1].type != 'interpolation start'
						
						#lines: #token.value.split("\n")
						
						if #lines[-1].trim() = ''
							#token.value :: #lines[..<-1].join("\n")
							
					if #token.normalized
						skip
	
					<> normalize indent: find lowest common indent and remove
					#minIndent: Infinity
					
					#inInterpolation: 0
					#done: no
	
					<> evaluate entire string if interpolated
					each [#tokenIndex..<T.tokens.length] as #indentIndex
					
						if #done
							break
					
						#indentToken: T.tokens[#indentIndex]
						
						switch #indentToken.type
						
							when 'interpolation start'
								#inInterpolation +: 1
								
							when 'interpolation end'
								#inInterpolation -: 1
								
							when 'string'
							
								if #inInterpolation = 0
								
									#lines: #indentToken.value.split("\n")
					
									each #lines as #line when #line.trim() != ''
									
										#indent: 0
									
										each #line as #char when #char = "\t"
											#indent +: 1
											
										if #indent < #minIndent
											#minIndent :: #indent
											
							else
							
								if #inInterpolation = 0
									#done :: yes
									
					#inInterpolation :: 0
					#done :: no
									
					<> edit entire string if interpolated
					each [#tokenIndex..<T.tokens.length] as #editIndex
	
						if #done
							break
					
						#editToken: T.tokens[#editIndex]
						
						switch #editToken.type
						
							when 'interpolation start'
								#inInterpolation +: 1
								
							when 'interpolation end'
								#inInterpolation -: 1
								
							when 'string'
							
								if #inInterpolation = 0
				
									#lines: #editToken.value.split("\n")
											
									each #lines as #line[#row]
										#lines[#row] :: #line[#minIndent..]
										
									<> prevent double processing down the line
									#editToken.normalized :: yes
									#editToken.value :: #lines.join("\n")
	
							else
							
								if #inInterpolation = 0
									#done :: yes
					
		<> Add artificial indent for module
	
		#inModule: no
	
		each T.tokens as #token
		
			if #inModule
			
				switch #token.type
				
					when 'newline'
						#token.indent +: 1
						
					when 'string'
						if "\n" in #token.value
							#lines: #token.value.split("\n")
						
							each #lines as #line[#row] when #row > 0
								#lines[#row] :: "\t" + #line
								
							#token.value :: #lines.join("\n")
			
			else
			
				if #token.type = 'keyword' & #token.value = 'module'
					#inModule :: yes


	@addToken: (#token, #index) ->
	
		with #token
			.row ?: @row
			.col ?: @col
		
		if #index?
			T.tokens.splice(#index, 0, #token)
		else
			T.tokens.push(#token)
			
			
	@escaped: (#offset ? 0) ->
	
		#numSlashes: 0

		each [@pos-1+#offset..#offset] as #pos[-]
			if @input[#pos] = "\\"
				#numSlashes +: 1
			else
				break
				
		<- (#numSlashes % 2 = 1)
			

	@findExpressionOrValue: ({ #tokenIndex, #dir, #mode, #trim ? yes }) ->
		
		#tokens: []
		#brackets: { '(': 0, '[': 0, '{': 0 }
		#stop: no
		
		each [#tokenIndex + #dir .. (if #dir = +1 then T.tokens.length-1 else 0)] by #dir as #index

			#token: T.tokens[#index]
			
			if #brackets['('] = #brackets['['] = #brackets['{'] = 0

				switch #mode
				
					when 'expression'
					
						if #token.type in ['assignment', 'declaration', 'comparison', 'newline', 'comma', 'interpolation start', 'interpolation end']
							#stop :: yes
							
						if #token.type = 'operator' & #token.value in ['&', '|']
							#stop :: yes
							
						if #token.type = 'keyword' & #token.value not in ['yes', 'no', 'not', 'undefined', 'none', 'this']
							#stop :: yes
							
					when 'value'
					
						if #token.type in ['keyword', 'assignment', 'declaration', 'comparison', 'newline', 'comma', 'interpolation start', 'interpolation end']
							#stop :: yes
							
						if #token.type = 'operator' & #token.value != '?'
							#stop :: yes
							
			if #stop
				break
							
			if #token.type = 'bracket'

				#bracket: T.openBracket[#token.value]

				#brackets[#bracket] +: #dir * (if #token.side = 'open' then +1 else -1)
				
				<> can happen if we have newlines inside brackets, which we ignore, but NOW we're after a newline and an OUTSIDE CONTEXT bracket closes, which brings the total to < 0.
				if #brackets[#bracket] < 0
					break
				
			switch #dir
				when +1
					#tokens.push(#token)
				when -1
					#tokens.unshift(#token)

		#start: 0
					
		if #trim
						
			<> trim space at end
			each #tokens as #token[-]
				if #token.type = 'space'
					#tokens.pop()
				else
					break
			
			<> trim space at start
			each #tokens as #token
				if #token.type = 'space'
					#start +: 1
				else
					break
		
		<- #tokens[#start..]

