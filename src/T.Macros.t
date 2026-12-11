module T.Macros

	<> runtime state (modules are sealed, so these need declaring)
	@macros


	@processMacros: ->
	
		@macros :: {}
	
		#macroIndent: none
		#tokenIndex: 0
		
		while #tokenIndex < T.tokens.length
		
			#token: T.tokens[#tokenIndex]

			switch #token.type

				when 'newline'
				
					#macroIndent :: #token.indent <> used to detect macro block end
			
				when 'keyword'

					if #token.value = 'macro' & T.tokens[#tokenIndex+1].type != 'declaration'
						
						#nameToken: T.tokens[#tokenIndex+2]
						
						if #nameToken.type != 'identifier'
							T.error('Invalid macro definition')
							
						#name: T.tokens[#tokenIndex+2].value
						
						if not #name.startsWith('!')
							T.error("Macro name must start with '!'")
							
						#daMacro: { tokens: [] }

						#macroStartTokenIndex: #tokenIndex

						#tokenIndex +: 3
						#state: none
						
						while #tokenIndex < T.tokens.length
						
							#macroToken: T.tokens[#tokenIndex]
							
							if #macroToken.type = 'newline' & #macroToken.indent <= #macroIndent
							
								#nextToken: T.tokens[#tokenIndex+1]
								
								if not #nextToken?
									break
								
								if #nextToken.type not in ['newline', 'comment']
									<> we allow closing brackets on the same indent level as the macro definition, for situations like:
									<>
									<> macro FOO -> (
									<>     1 + 2
									<> )
									if not (#nextToken.type = 'bracket' & #nextToken.side = 'close')
										break
								
							switch #state
							
								when none
								
									switch

										when #macroToken.type = 'bracket' & #macroToken.value = '('
											#state :: 'args'
											
										when #macroToken.type = 'declaration'
											#state :: 'body'
											
										when #macroToken.type in ['space', 'comment']
											none
											
										else
											T.error("Unexpected <<#macroToken.type>> in macro definition")

								when 'args'
								
									switch
								
										when #macroToken.type = 'bracket' & #macroToken.value = ')'
											none
											
										when #macroToken.type = 'declaration'
											#state :: 'body'
											
										when #macroToken.type = 'identifier'
											#daMacro.args ?: []
											#daMacro.args.push(#macroToken.value)
											
										when #macroToken.type in ['space', 'comment', 'comma']
											none
											
										else
											T.error("Unexpected <<#macroToken.type>> in macro arguments")
								
								when 'body'
								
									#daMacro.tokens.push(#macroToken)

							#tokenIndex +: 1
						
						<> trim space / newlines / comments at start and end (the definition runs on through following blank and comment lines, which belong to the code after it)
								
						#first: 0
						
						each #daMacro.tokens as #macroToken[#index]
							if #macroToken.type not in ['space', 'newline', 'comment']
								#first :: #index
								break
							
						#last: #daMacro.tokens.length-1
						
						each #daMacro.tokens as #macroToken[#index-]
							if #macroToken.type not in ['space', 'newline', 'comment']
								#last :: #index
								break
								
						<> normalize indent (only up to #last: the trailing newlines stay in the stream, untouched)
							
						#minIndent: Infinity
						
						each #daMacro.tokens as #macroToken[#index] when #macroToken.type = 'newline' & #index <= #last
							if #daMacro.tokens[#index+1]? & (#daMacro.tokens[#index+1]?.type not in ['newline', 'comment']) & #macroToken.indent? & #macroToken.indent < #minIndent
								#minIndent :: #macroToken.indent
								
						each #daMacro.tokens as #macroToken[#index] when #macroToken.type = 'newline' & #index <= #last
							if #macroToken.indent >= #minIndent
								#macroToken.indent -: #minIndent
								
						<> trailing blank lines and comments belong to the code after the definition: they stay in the token stream
						#trailing: #daMacro.tokens.length - 1 - #last
						#daMacro.tokens :: #daMacro.tokens[#first..#last]

						#numTokens: #tokenIndex - #trailing - #macroStartTokenIndex + 1
						T.tokens.splice(#macroStartTokenIndex, #numTokens)
						#tokenIndex :: #macroStartTokenIndex - 1
							
						<>
						
						@macros[#name] :: #daMacro
							
			#tokenIndex +: 1
			
		<> expand
		
		#tokenIndex :: 2
		#expandIndent: 0
		
		while #tokenIndex < T.tokens.length-1
			#tokenIndex +: 1
		
			#token: T.tokens[#tokenIndex]
			
			if #token.type = 'newline'
				#expandIndent :: #token.indent
			
			if #token.type != 'identifier'
				skip
				
			with T.tokens[#tokenIndex-2]
				if .type = 'keyword' & .value = 'macro'
					skip

			with T.tokens[#tokenIndex-1]
				if .type in ['#', '@', '@@']
					skip
			
			#daMacro: @macros[#token.value]
			
			if not #daMacro?.tokens?
				skip
				
			#state: none
			#argIndex: 0

			#argTokens: {} <> arg:[tokens]
			
			if #daMacro.args?
				each #daMacro.args as #arg
					#argTokens[#arg] :: []

			#brackets: { '(': 1, '[': 0, '{': 0 }
			#insertTokenIndex: #tokenIndex
			
			while #tokenIndex < T.tokens.length-1
				#tokenIndex +: 1
			
				#callToken: T.tokens[#tokenIndex]
				
				switch #state
				
					when none
					
						switch #callToken.type
					
							when 'space', 'comment'
							
								none
						
							when 'bracket'
							
								if #callToken.value = '('
	
									<> macros without args can be used with brackets too! Then they're just considered part of the local code
									if #daMacro.args?
										#state :: 'args'
									else
										#state :: 'expand'
										#tokenIndex -: 1 <> include bracket in expansion
										break
											
								else <> no opening bracket
								
									if #daMacro.args?
										T.error('Macro with arguments called without arguments')
									else
										#state :: 'expand'
										#tokenIndex -: 1
										
							else
							
								#state :: 'expand'
								#tokenIndex -: 1
										
					when 'args'
					
						#pushToken: yes
					
						switch #callToken.type
						
							when 'comma'
							
								if #brackets['('] = 1 & #brackets['['] = 0 & #brackets['{'] = 0

									#argIndex +: 1
									#pushToken :: no
									
									if #argIndex >= #daMacro.args.length
										T.error("Too many arguments to macro '<<#token.value>>'")
							when 'bracket'
							
								#bracket: T.openBracket[#callToken.value]
				
								#brackets[#bracket] +: (if #callToken.side = 'open' then +1 else -1)
								
								if #callToken.value = ')' & #brackets['('] = 0
									#state :: 'expand'
									#pushToken :: no
								
						if #pushToken
							#argTokens[#daMacro.args[#argIndex]].push(#callToken)
								
					when 'expand'
					
						#insertTokens: JSON.parse(JSON.stringify(#daMacro.tokens)) <> deep copy; no SevenApp clone(), the compiler runs standalone
						
						#insertArgsTokenIndex: -1 <> -1: the loop pre-increments, and the body may start with an argument
						
						while #insertArgsTokenIndex < #insertTokens.length-1
							#insertArgsTokenIndex +: 1
						
							#insertToken: #insertTokens[#insertArgsTokenIndex]
						
							switch #insertToken.type

								when 'newline'
									#insertToken.indent +: #expandIndent

								when 'identifier'
								
									if #daMacro.args?
										
										if #insertTokens[#insertArgsTokenIndex-1]?.type not in ['#', '@', '@@']
												
											#argReplaceTokens: #argTokens[#insertToken.value]
		
											if #argReplaceTokens?
												
												if #argReplaceTokens[0]?.type = 'space'
													#argReplaceTokens.shift()
												
												if #argReplaceTokens[-1]?.type = 'space'
													#argReplaceTokens.pop()
													
												<> omitted argument -> undefined
												if #argReplaceTokens.length = 0
													#argReplaceTokens :: [{ type: 'keyword', value: 'undefined', row: #insertToken.row, col: #insertToken.col }]
												
												#insertTokens.splice(#insertArgsTokenIndex, 1, each #argReplaceTokens)
												#insertArgsTokenIndex +: #argReplaceTokens.length - 1
											
						#deleteTokens: #tokenIndex - #insertTokenIndex
						T.tokens.splice(#insertTokenIndex, #deleteTokens, each #insertTokens)
						#tokenIndex +: #insertTokens.length - #deleteTokens
						#state :: 'done'
						
				if #state = 'done'
					break
