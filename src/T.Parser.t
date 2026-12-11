module T.Parser

	<> runtime state (modules are sealed, so these need declaring)
	@context, @id, @outputTokensBuffer, @outputTokensBufferCopy, @leftContext, @token, @tokenIndex


	@blockTypes: ['global', 'function', 'then', 'interpolation', 'else', 'while', 'catch', 'loop', 'try', 'each', 'do']

	@blockVarPrefix: '$'

	@keywordsExpression: ['if','then','else','when','yes','no','switch','not','new','undefined','try','none','await','typeof','instanceof','this','bit','require','delete','async','do']


	@parse: ->
	
		@context :: []
		@id :: 0

		#token: #lastToken: #nextToken: #lastRealToken: #nextRealToken: none
		#tokenIndex: 0

		<> forward declarations (used by closures defined before them)
		#isDeclaration, #finalizeReturn
		
		<>//// functions ///////
	
		<> output indent changes by indentChange
		<> > 0: FROM NEXT LINE, < 0: ON SAME LINE ALREADY
		#output: (#text, #indentChange ? none, #endsStatement ? no) ->
		
			#outputToken: { #token, #text, #indentChange, #endsStatement }

			if @outputTokensBuffer?

				@outputTokensBuffer.push(#outputToken)
				
				if not @outputTokensBufferCopy
					<-
			
			if T.Debug?
				#outputToken.contextH :: @tokenContextH(@context)

			T.output.push(#outputToken)

		#endStatement: ->
			#output(';', none, yes)

		<> call after creating a new block scope with output and after pushing that context
		#beginBlock: ->
			T.output.push({ beginsBlock: yes, text: '' })

		#endBlock: ->
			T.output.push({ endsBlock: yes, text: '' })
				
		#beginInterpolation: ->
			T.output.push({ beginsInterpolation: yes, text: '' })
				
		#endInterpolation: ->
			T.output.push({ endsInterpolation: yes, text: '' })

		#peek: ({ #dir, #func }) ->

			each [#tokenIndex+#dir..(if #dir = -1 then 0 else T.tokens.length-1)] by #dir as #peekTokenIndex
			
				#peekToken: T.tokens[#peekTokenIndex]
				
				if #func(#peekToken, #peekTokenIndex)
					<-

		<> return yes when done!
		#peekAhead: (#func) -> #peek({ dir: +1, #func })
		#peekBehind: (#func) -> #peek({ dir: -1, #func })

		#leftGlobal: ->
		
			#identifier: none
			#isGlobal: no
		
			#peekBehind((#peekToken) ->
				switch #peekToken.type
					when 'space', 'comment', 'newline'
						if #identifier?
							#isGlobal :: yes
							<- yes
					when 'identifier'
						#identifier :: #peekToken.value
					else
						if #identifier?
							<- yes
			)
			
			<- if #isGlobal
				#identifier
			else
				none
		
		#leftIsObjectAccess: ->
		
			#isObjectAccess: no
			#gotIdentifier: #gotClosingBracket: #gotOpeningBracket: no
		
			#peekBehind((#peekToken) ->
				switch #peekToken.type
					when 'space', 'comment'
						none
					when 'identifier'
						if #gotIdentifier
							if #gotClosingBracket & #gotOpeningBracket
								#isObjectAccess :: yes
								<- yes
						else
							#gotIdentifier :: yes
					when '@'
						if #gotIdentifier | (#gotOpeningBracket & #gotClosingBracket)
							#isObjectAccess :: yes
							<- yes
					when 'bracket'
						switch #peekToken.value
							when ']'
								#gotClosingBracket :: yes
							when '['
								#gotOpeningBracket :: yes
					when 'dot'
						if #gotIdentifier
							#isObjectAccess :: yes
						<- yes
					else
						<- yes
			)
			
			<- #isObjectAccess
			
		#leftVariableType: ->
		
			#identifier: none
			#type: none
		
			#peekBehind((#peekToken) ->
				switch #peekToken.type
					when 'space', 'comment', 'newline'
						if #identifier?
							<- yes
					when 'identifier'
						#identifier :: #peekToken.value
					else
						if #identifier?
							if #peekToken.type in ['#', '@', '@@']
								#type :: #peekToken.type
							<- yes
			)
			
			<- #type
		
		#lineEnds: (#lineEndIndex) ->
		
			#lineEndIndex ?: #tokenIndex
		
			each [#lineEndIndex+1..<T.tokens.length] as #index
				switch T.tokens[#index].type
					when 'space', 'comment'
						none
					when 'newline'
						<- yes
					else
						<- no

		#isFunctionAutoclose: (#peekTokenIndex) ->
		
			#peekTokenIndex ?: #tokenIndex
		
			if #lineEnds(#peekTokenIndex)
				<- yes
				
			<> check for async next, that's also autoclose then
			each [#peekTokenIndex+1..<T.tokens.length] as #index
				with T.tokens[#index]
					switch .type
						when 'space', 'comment'
							none
						when 'keyword'
							if .value = 'async'
								<- yes
						else
							<- no
			
		#currentStringIndent: (#stringToken) ->

			<> fallback; for when multiple interpolation blocks on the same string line: use the last known indent
			@@lastKnownIndent: 0
		
			#indent: 0
			#foundNewline: no
			
			each #stringToken.value as #char[-] when not #foundNewline
				switch #char
					when "\t"
						#indent +: 1
					when "\n"
						#foundNewline :: yes
					else
						#indent :: 0
						
			if #foundNewline
				@@lastKnownIndent :: #indent
			else
				#indent :: @@lastKnownIndent
				
			<- #indent
			
						
		#enterContext: (#context) ->
		
			with #context
				.tokenIndex :: #tokenIndex
				.empty :: yes
				.numExpressions :: 0
				
			if not #context.inputIndent?

				#context.inputIndent :: 0
				
				<> crazy exception: When we encounter an interpolation start in a multiline string, we need to find the current indent INSIDE THE STRING -- otherwise block end detection inside the interpolated block gets thrown off because it'll find some random indentation of a previous code token

				if #context.type = 'interpolation' & #lastToken.multiline

					#context.inputIndent :: #currentStringIndent(#lastToken)
					
				else
					
					#peekBehind((#peekToken, #peekTokenIndex) ->
					
						switch #peekToken.type

							when 'interpolation start'
							
								#stringToken: T.tokens[#peekTokenIndex-1]
								
								if #stringToken.multiline
									#context.inputIndent :: #currentStringIndent(#stringToken)
									<- yes
					
							when 'newline'
	
								#context.inputIndent :: #peekToken.indent
								<- yes
	
					)

			@context.unshift(#context)

		<> handles all autoclose context cleanup
		#leaveContext: ->
		
			<>log('<---')
			<>log(@context[0])
		
			<>if @context[0].type == 'function' & @context[0].isAsync & not (@context[0].hasAsyncReturn | @context[1].type == 'do')
			<>	T.warning("async function missing async <-", T.tokens[@context[0].tokenIndex])
			if @context[0].empty & @context[0].type not in ['return', 'interpolation']
				T.error("Empty '<<@context[0].type>>'")
				
			if @context[0].vars? & @context[0].type not in ['function arguments', 'each when', 'catch subject']
			
				each @context[0].vars as #name:#info when not #info.used
					T.warning("Unused variable '<<#name>>'", #info.token)
						
			if @context[0].expression & @context[0].numExpressions > 1 & @context[0].type in ['then', 'else']
				T.error("<<if @context[1].type = 'switch' then "'switch' case" else "'<<@context[0].type>>' block">> used in expression can only have single value", #lastRealToken)

			#isDo: no
		
			if @context[0].autoclose
			
				switch @context[0].type

					when 'module', 'function', 'object', 'then', 'else'
					
						switch
						
							when @context[1].type = 'switch'
	
								if @context[1].expression
									if @context[0].type != 'else'
										#output("\n:", -1)
								else
									#output("\n}", -1)
									#output("\nbreak;")
									
							when @context[0].expression
	
								#ends: no
							
								<> fallback for ternary without else
								if @context[0].type = 'then' & not (#nextRealToken? & #nextRealToken.type = 'keyword' & #nextRealToken.value = 'else')
									#output('', -1)
									#output(':', +1)
									#output("\n")
									#output('undefined')
									#output("\n")
									#ends :: yes
							
								if #ends | (@context[0].type in ['else'])
								
									#output(')', -1)
									
									if not (@context[1].expression | (@context[1].type in ['object', 'array']))
										#endStatement()
										
							when @context[0].type = 'function' & (@context[1].type = 'do' & @context[1].iife)
							
								#isDo :: yes

								if @context[0].isAsync
									<> close "virtual" promise function first, then Promise(, then actual function
									#output('})', -1)
									#output(' })')
								else
									#output("\n})", -1)

								if @context[0].argumentsOutputTokens?
									T.output.push(each @context[0].argumentsOutputTokens)
								else
									#output('()')
									
								<> this is so one can use 'do' to get a single value from multiple statements in an expression context
								<>
								<> console.log(switch #a
								<> when 1
								<> 	do ->
								<> 		#h: ''
								<>
								<> 		each [1..3]
								<> 			#h +: '1'
								<>
								<> 		<- #h
								<> )
								if not @inExpression() <> ADDED
									#endStatement()

							when @context[0].type = 'function' & @context[0].isAsync
							
								<> close "virtual" promise function first, then Promise(, then actual function
								#output("\n}) }", -1)
								
								if @context[1].type in @blockTypes
									#endBlock()

							when @context[0].type = 'function' & @context[0].promiseOnly
							
								<> close "virtual" promise function first, then Promise(
								#output("\n})", -1)
								
								if @context[1].type in @blockTypes
									#endBlock()

							else

								#output("\n}" + (if @context[0].type = 'module' then ')' else ''), -1)
								
								switch @context[0].type
									
									when 'then'
										
										#hasElse: no
									
										#peekAhead((#peekToken) ->
											switch #peekToken.type
												when 'space', 'comment', 'newline'
													none
												when 'keyword'
													if #peekToken.type = 'keyword' & #peekToken.value = 'else'
														#hasElse :: yes
													<- yes
												else
													<- yes
										)
										
										if not #hasElse
											#endStatement()
										
									when 'function'
									
										if @context[1].type in @blockTypes
											#endBlock()
											
									when 'module'
									
										<> doesn't make much sense, as module stuff will often exclusively be used by other modules
										<<
										each @context[0].keys as name:info
											if not info.used
												T.warning("Unused module key '@#{name}'")
										>>
									
										each @context[0].keys as #name:#info
											if #info.used & not #info.declared
												T.error("Module key '@<<#name>>' not declared", #info.useToken)

										if @context[0].doName?
											#output("\n")
											#output(@context[0].name)
											#output('.')
											#output(@context[0].doName)
											#output('()')
											#endStatement()
											
					when 'while', 'loop', 'try', 'catch', 'each', 'do'
					
						#output("\n}", -1)
						
						if @context[0].type = 'try' <> check if we need to put a dummy 'catch'
						
							#gotCatch: no
						
							#peekAhead((#peekToken) ->
								switch #peekToken.type
									when 'keyword'
										if #peekToken.value = 'catch'
											#gotCatch :: yes
										<- yes
									when 'space', 'comment', 'newline'
										none
									else
										<- yes
							)
							
							if not #gotCatch
								#output(' catch {}')
								#endBlock()
								
						else <> not try
						
							#endBlock()
						
								
					when 'return'
					
						#finalizeReturn()
						
					when 'switch'
					
						if not @context[0].hasWhen
							T.error("'switch' without any 'when' clauses")
					
						if @context[0].expression & not @context[0].hasElse <> no 'else'? Fallthrough is 'undefined' (':' is already there)
							#output("\n" + 'undefined')

						<> close switch or ternary
						#output("\n", -1)
						
						if @context[0].expression

							#output(')')
							
							if not (@context[1].expression | (@context[1].type in ['object', 'array']))
								#endStatement()

						else

							#output('}')
							#endBlock()

			@leftContext :: @context.shift()
			
			<> leave enclosing 'do' context in do (...) =>
			if #isDo
				#leaveContext()

		<> leave all autoclose contexts in order that have indent or larger inputIndent
		#leaveAutocloseContexts: (#indent) ->
		
			while @context.length > 0
		
				#context: @context[0]

				if #context.inputIndent >= #indent & #context.autoclose

					#leaveContext()

				else <> if we encounter a non-autoclose context, it must be a bracket, which will be closed separately when encountered on the next token
					<> or a return, special handling for stuff like:
					<>
					<> <- if yes
					<> 	1
					<> else
					<> 	2
					
					if #context.type = 'return' & not (#nextRealToken.type = 'keyword' & #nextRealToken.value = 'else') <>elseOnOwnLine

						#output("\n")
						#finalizeReturn()
						#leaveContext()

					else

						break

		<> checks if the following tokens are being used as an expression
		#isExpression: ->
		
			<> straightforward cases
			
			<> if we're already in a context being used as expression, then nested must be too
			if @context[0].expression
				<- yes
			
			if @context[0].type in ['bracket', 'array', 'index']
				<- yes
				
			#expression: yes
			
			#peekBehind((#peekToken) ->
				switch #peekToken.type
					when 'space', 'comment'
						none
					when 'assignment', 'declaration', 'operator', 'comparison', 'object', 'return'
						<- yes
					when 'newline'
						#expression :: no
						<- yes
			)
		
			<- #expression

		<> checks if the current opening bracket opens a destructured declaration or assignment, and returns yes if so
		<> also inserts a 'let ' for declarations, or a '(' for assignments
		#checkDestructuredLeft: ->

			if #lastRealToken.type != 'newline'
				<- no
				
			if #nextRealToken.type = 'bracket' & #nextRealToken.side = 'close'
				<- no

			if @context[0].type not in [each @blockTypes, 'with']
				<- no
				
			if @context[0].expression
				<- no
		
			if #isDeclaration()
				#output('let ')
			else
				<> ; -- prevent JS from misinterpreting this as a function call from the previous line
				#output(';(')
				
			<- yes
			
		#isDeclaration :: ->
		
			if @context[0].type = 'catch subject' | @findContext('function arguments')?
				<- yes
		
			#declaration: no
			#gotClosingBracket: no
		
			#peekAhead((#peekToken) ->
				switch #peekToken.type
					when 'declaration'
						<> man, this is some shit logic to determine if this is a destructured declaration, but not to confuse it with mixed implicit/explicit object keys inside object literals etc... needs cleanup!
						if #gotClosingBracket | (@context[0].type not in ['object', 'array'])
							#declaration :: yes
						<- yes
					when 'space', 'comment', 'comma', '#', '@', '@@'
						none
					when 'identifier'
						if #gotClosingBracket
							<- yes
					when 'bracket'
						if #peekToken.value in ['}', ']']
							#gotClosingBracket :: yes
						else
							<- yes
					else
						<- yes
			)
			
			<- #declaration
			
		#skip: (#skip) ->
			#tokenIndex +: #skip
			
		#processEach: ({ #noAs ? no }) ->

			if @context[0].type not in ['each subject', 'each by']
				T.error("Unexpected 'as'")
				
			#eachOutputTokens: #byOutputTokens: none

			switch @context[0].type
				when 'each subject'
					#eachOutputTokens :: @collectedOutputTokens()
				when 'each by'
					#eachOutputTokens :: @context[0].eachOutputTokens
					#byOutputTokens :: @trimOutputTokens(@collectedOutputTokens())
					
			#leaveContext()

			#eachContext:
				type: 'each'
				autoclose: yes
				mode: 'array'
				id: @getId()
				vars: {}
				natural: no

			if not #noAs
			
				do
						
					#state: none
					#lastPeekToken: none
					#varName: none
					#skipTokens: 0
						
					#peekAhead((#peekToken) ->
					
						switch #peekToken.type
		
							when 'space', 'comment', '#', 'comma'
		
								none
								
							when 'keyword', 'newline'
							
								if #eachContext.mode = 'object'
									if #varName
										#eachContext.valueVarName :: @blockVarPrefix + #varName
										
								if #peekToken.type = 'keyword'

									if #peekToken.value != 'when'
										T.error("Unexpected '<<#peekToken.value>>'")
										
									#eachContext.whenTokens :: []
										
								<- yes
		
							when 'operator'
							
								if #peekToken.value not in ['+', '-']
									T.error("Unexpected '<<#peekToken.value>>")
									
								if #peekToken.value = '+' & not #eachContext.indexVarName?
									#eachContext.natural :: yes
									
								if #state = 'indexVar'
									#eachContext.dir :: #peekToken.value
								else
									T.error("Unexpected '<<#peekToken.value>>'")
								
							when 'identifier'
		
								if #lastPeekToken?.type = '#'
		
									#varName :: #peekToken.value
									#eachContext.vars['#' + #varName] :: { token: #lastPeekToken }
									
									switch #state
										when none
											#eachContext.elementVarName :: @blockVarPrefix + #varName
										when 'indexVar'
											#eachContext.indexVarName :: @blockVarPrefix + #varName
										when 'keyVars'
											#eachContext.keyVarNames.push(@blockVarPrefix + #varName)
		
								else
		
									T.error("Missing '#' for loop variable")
									
							when 'declaration'
							
								#eachContext.mode :: 'object'
								delete #eachContext.elementVarName
								#state :: 'valueVarName'
								
								if #varName?
									#eachContext.keyVarName :: @blockVarPrefix + #varName
									#varName :: none
									
							when 'bracket'
							
								switch #peekToken.value
									when '['
										#state :: 'indexVar'
									when '{'
										if #state = none
											#state :: 'keyVars'
											#eachContext.keyVarNames :: []
										else
											T.error("Unexpected '{'")
									when '}'
										if #state != 'keyVars'
											T.error("Unexpected '}'")
									
						#lastPeekToken :: #peekToken
						#skipTokens +: 1
		
					)

					#skip(#skipTokens)

			do <> range?
				
				#state: none
				
				each #eachOutputTokens as #outputToken
					with #outputToken.token

						if (not #outputToken.token?) | (.type in ['space', 'comment'])
							skip

						switch #state
							
							when none

								<> only a subject that IS a range loops over numbers; a slice like #path[..-2] is an array
								if .rangeStarts
									#eachContext.mode :: 'range'
									#eachContext.fromTokens :: []
									#state :: 'from'
								else
									#state :: 'done'
						
							when 'from'
							
								if .type = 'range'
									#eachContext.toTokens :: []
									#eachContext.exclusive :: .exclusive
									#state :: 'to'
								else
									#eachContext.fromTokens.push(#outputToken)
									
							when 'to'

								if .rangeEnds
									#state :: 'done'
								else
									#eachContext.toTokens.push(#outputToken)
								
					if #state = 'done'
						break
									
			<>

			#subjectVar: none
			
			if #eachContext.mode != 'range'
			
				#subjectVar :: T.eachVarName + #eachContext.id
				
				#output("const <<#subjectVar>> =")
				T.output.push(each #eachOutputTokens)
				
				if T.output[-1].token.type = 'space'
					T.output.pop()
				
				#endStatement()
				#output("\n")
				
			switch #eachContext.mode
				
				when 'range'

					#eachContext.dir ?: '+'
					#eachContext.elementVarName ?: 'index'

					#indexVar: #eachContext.elementVarName
					
					#output("for (let <<#indexVar>> = (")
					
					T.output.push(each #eachContext.fromTokens)
					
					#output(')')
					
					if #byOutputTokens?
						#output(', step = (' + #byOutputTokens.map((#outputToken) -> #outputToken.text).join('') + ')')
						#output(', to = ')
						#output('(')
						T.output.push(each #eachContext.toTokens)
						#output(')')
					
					#output('; ')
					
					if #byOutputTokens?

						#output("(step > 0 ? <<#indexVar>> <<if #eachContext.exclusive then '<' else '<='>> to : <<#indexVar>> <<if #eachContext.exclusive then '>' else '>='>> to")
					
					else
						
						#output("<<#indexVar>> <<if #eachContext.dir = '+' then '<' else '>'>><<if #eachContext.exclusive then '' else '='>>")
						
						#output(' (')
						T.output.push(each #eachContext.toTokens)

					#output('); ')
					#output("<<#indexVar>><<if #byOutputTokens? then ' += step' else #eachContext.dir.repeat(2) <<🏌️>>>>) {", +1)

				when 'array'

					#eachContext.dir ?: '+'
					#eachContext.indexVarName ?: 'index'

					#indexVar: #eachContext.indexVarName
					
					#iter: switch #eachContext.dir
						when '+'
							"let <<#indexVar>> = <<if #eachContext.natural then 1 else 0>>; <<#indexVar>> <<if #eachContext.natural then '<=' else '<'>> <<#subjectVar>>.length; <<#indexVar>>++"
						when '-'
							"let <<#indexVar>> = <<#subjectVar>>.length<<if #eachContext.natural then '' else '-1'>>; <<#indexVar>> <<if #eachContext.natural then '>' else '>='>> 0; <<#indexVar>>--"
							
					#assign: none
							
					if #eachContext.keyVarNames?

						#assign :: 'let ' + #eachContext.keyVarNames.join(', ') + ";\n\t" +
						'({ '
					
						each #eachContext.keyVarNames as #name[#index]
							
							if #index > 0
								#assign +: ', '
								
							#assign +: #name[1..] + ':' + #name
					
						#assign +: " } = <<#subjectVar>>[<<#indexVar>>])"

					else

						#assign :: "let <<#eachContext.elementVarName>> = <<#subjectVar>>[<<#indexVar>><<if #eachContext.natural then ' - 1' else ''>>]"
					
					#output("for (<<#iter>>) {\n\t" + #assign, +1)
					
					if #assign != ''
						#endStatement()
						
				when 'object'

					#eachContext.keyVarName ?: 'key'

					#iter: "let <<#eachContext.keyVarName>> in <<#subjectVar>>"
					
					#output(
						"for (<<#iter>>) {\n" + (
							if #eachContext.valueVarName?
								"\tlet <<#eachContext.valueVarName>> = <<#subjectVar>>[<<#eachContext.keyVarName>>]"
							else
								''
						)
					, +1)
					
					if #eachContext.valueVarName?
						#endStatement()


			if #eachContext.whenTokens?

				#enterContext(
					type: 'each when'
					eachContext: #eachContext
					vars: #eachContext.vars
				)

				@collectOutputTokens()
				
			else

				#enterContext(#eachContext)
				#beginBlock()

		<> handles all non-autoclose context cleanup
		#checkEnd: ->
		
			<> end of statement heuristic
			<> semicolon insertion
			<> "If it looks like a statement, smells like a statement, walks like a statement, and we're in a place where statements can exist... IT'S A STATEMENT, SLAP A SEMICOLON ON IT!
			if (
				(not T.output[-1]?.beginsBlock) &
				(not (#lastRealToken.type = 'bracket' & #lastRealToken.value = '{')) &
				(T.output[-1]?.text[-1] not in ['{', ';', "\n"]) &
				<> statements can only appear in "blocks"
				(@context[0].type in [each @blockTypes, 'multipleDeclaration', 'with']) &
				<> cannot appear in single-line functions
				(not (@context[0].type = 'function' & not @context[0].autoclose)) &
				<> cannot appear in single-line interpolations
				(not (@context[0].type = 'interpolation' & not @context[0].multiline)) &
				<> cannot appear in ternaries (applied when result of something is used in expression)
				(not @context[0].expression) & (
					(#lastRealToken.type in ['identifier', 'number', 'string', '@']) |
					(#lastRealToken.type = 'bracket' & #lastRealToken.side = 'close') |
					(#lastRealToken.type = 'keyword' & #lastRealToken.value in ['none', 'break', 'undefined', 'yes', 'no', 'this', 'skip'])
				)
			)
				#endStatement()
				
			if (not @context[0].autoclose) & @context[0].type in ['then', 'else', 'function', 'return', 'try', 'destructured']
			
				if @context[0].type = 'function'
					<> close return ()
					#output(' )')
					
				switch

					when @context[0].type = 'destructured'
						<> close destructured ()
						#output(')')
						#endStatement()

					when @context[0].type = 'return'
					
						#finalizeReturn()
						#endStatement()

					when @context[1].type = 'switch'
			
						<> leaving 'else' context in 'switch'? switch is finished!
						if @context[0].type = 'else'
			
							#leaveContext() <> leave else; switch will be left on newline
						
						else
			
							if @context[1].expression
								#output(' :') <> ternary next condition
							else <> not used as an expression
								#output(' break;')

					when @context[0].expression
			
						<> fallback value (required in JS ternary) when there's no explicit 'else'
						if @context[0].type = 'then'
							#output(' : undefined')
					
						#output(')')

					when @context[0].type in ['if condition', 'then', 'else', 'function', 'try']

						#output(' }')
						
						if @context[0].type = 'try'

							#output(' catch {}')

						else

							if yes<>@context[1].type in @blockTypes // prevents ';,' when functions are defined in objects or arrays etc.
								#endBlock()
			
					else
			
						T.error('Unexpected newline')

				#leaveContext()

				<> 'if x then <- y': the single-line return sits inside a single-line 'then'/'else', which must end on this line too
				<> '-> if x then y else z': same for the single-line function around a single-line 'then'/'else'
				if (
					(@leftContext.type = 'return' & (not @context[0].autoclose) & @context[0].type in ['then', 'else']) |
					(@leftContext.type in ['then', 'else'] & (not @context[0].autoclose) & @context[0].type = 'function')
				)
					#checkEnd()

			<>// leave autoclose contexts?
			
			if #token.type = 'newline'
				
				<> only on non-empty lines!
				<> empty lines are considered lines that contain only space or comments, or nothing at all
				if not #lineEnds()
					#leaveAutocloseContexts(#token.indent)
					
			else
			
				#leaveAutocloseContexts(#token.indent)
			

		#handleNewline: ->

			<> Mad hack: If we encounter a newline AFTER an inline comment, we have to make sure that whatever we generate here is NOT "disabled" by the comment! So, remove the comment and pop it back in after!
			<<var afterInlineComment = null
			var afterInlineCommentWasOnOwnLine = no
		
			if T.output[-1]?.token?.type == 'comment' & T.output[-1].token.inline

				// just for cosmetics -- when popping comment back in later, put it on its own line if it already was (but only if the PREVIOUS thing wasn't ALSO an inline comment, because then it's a "block of inline comments")
				afterInlineCommentWasOnOwnLine = (T.output[-2]?.token?.type == 'newline' & not (T.output[-3]?.token?.type == 'comment' & T.output[-3].token.inline))

				afterInlineComment = T.output.pop()
			>>
				
			<>
		
			#checkEnd()
			
			<> leave 'each subject'? (for 'each' loops without 'as')
			
			if @context[0].type = 'each subject'
			
				#processEach({ noAs: yes })
				
			<> leave 'each when'?
			
			if @context[0].type = 'each when'

				#whenTokens: @collectedOutputTokens()
			
				#leaveContext()
				#enterContext(@leftContext.eachContext)
				
				#output("\nif (!(")
				T.output.push(each #whenTokens)
				#output(")) continue;\n")
				
			<> leave 'switch subject'?
			
			if @context[0].type = 'switch subject'
				
				#leaveContext()
				
				if @leftContext.expression
				
					<> find start of statement to insert switch subject variable

					each [T.output.length-1..0] as #index[-]
					
						if T.output[#index].endsStatement | T.output[#index].endsBlock | T.output[#index].beginsBlock
						
							#insertOutputTokens: [
								{ text: "\nconst <<T.switchVarName>><<@leftContext.id>> = ", #token }
								each @trimOutputTokens(@collectedOutputTokens())
								{ text: ';', endsStatement: yes }
							]
							
							T.output.splice(#index+1, 0, each #insertOutputTokens)

							break
							
					#output('(', +1)

				else

					#output(') {', +1)

				#enterContext(
					type: 'switch'
					autoclose: yes
					expression: @leftContext.expression <> result is being used as an expression
					hasElse: no
					hasSubject: yes
					hasWhen: no
					id: @leftContext.id
				)
				
			<> leave 'with subject'?
			
			if @context[0].type = 'with subject'
				
				#endStatement()
				#output("\n")
				#leaveContext()

				#enterContext(
					type: 'with'
					autoclose: yes
					id: @leftContext.id
				)
				
			if @context[0].type = 'multipleDeclaration'
			
				#output(' let ')
				
				each @context[0].names as #name[#index]

					if #index > 0
						#output(', ')

					#output("<<@blockVarPrefix>><<#name>> = <<@blockVarPrefix>><<@context[0].name>>")
					
				#endStatement()

				#leaveContext()
				
			if @context[0].type in ['object', 'module']
			
				switch @context[0].side
				
					when 'key'

						<> key without value in module? An undefined member! tokenIndex stuff is to ensure we don't misinterpret the first newline after a 'module' statement
						if @context[0].type = 'module' & #lastToken.type in ['string', 'identifier'] & #tokenIndex > @context[0].tokenIndex + 1

							@addObjectKey(#lastRealToken.value)
							#output(": undefined,\n")
							
					when 'value'

						<> 'declaration' would mean this is the start of a nested object!
						if #lastToken.type != 'declaration'
						
							<> the `& not (...)` stuff fixes:
							<>
							<> #styles ::
							<>	background: if #slider?.line
							<>		'transparent'
							<>	else
							<>		'currentColor'
							<>
							<> (`else` being misinterpreted as being at 'object' context again and inserting comma!). We really need a proper separate `if` context.
							if #lastToken.type != 'comma' & not (
								<>elseOnOwnLine
								(#nextRealToken.type = 'keyword' & #nextRealToken.value = 'else')
							)
								#output(',')
								@context[0].side :: 'key'

			<> add commas to multiline arrays
			
			if @context[0].type = 'array' & @context[0].multiline
				<> lastRealToken: empty and comment-only lines must not add a comma (would create holes: [1, , 2])
				if #lastToken.type != 'comma' & #lastToken.value != '[' & #lastRealToken.type not in ['newline', 'comma'] & #lastRealToken.value != '['
					#output(',')
				
			<>// enter 'then' block (if)?
			
			if @context[0].type = 'if condition'
			
				if @context[0].expression
					#output(') ?', +1)
				else
					#output(') {', (if @context[0].elseIf then none else +1))

				#leaveContext()
				
				#enterContext(
					type: 'then'
					autoclose: yes
					expression: @leftContext.expression
					hasElse: no
				)
				
				if not @leftContext.expression
					#beginBlock()
				
			<>// enter 'then' block (switch)?
			
			if @context[0].type = 'when' & @context[1].type = 'switch'
			
				#isBlock: not @context[1].expression
			
				#output((if #isBlock then ': {' else ' ?'), +1)

				#leaveContext() <> leave 'when' context

				#enterContext(
					type: 'then'
					autoclose: yes
					expression: @context[0].expression
				)
				
				if #isBlock
					#beginBlock()
				
			<>// enter 'while' body?
			
			if @context[0].type = 'while subject'
			
				#output(') {', +1)

				#leaveContext() <> leave 'while subject' context

				#enterContext(
					type: 'while'
					autoclose: yes
				)
				#beginBlock()
				
			<>// enter 'catch' body?
			
			if @context[0].type = 'catch subject'
			
				#output(') {', +1)

				#leaveContext() <> leave 'catch subject' context

				#enterContext(
					type: 'catch'
					autoclose: yes
					vars: @leftContext.vars
				)
				#beginBlock()
				
			<>// enter implicit object?

			<> find next code token
			#nextIndent: #token.indent
			#foundCode: #isObject: no
			#interpolationLevel: 0
			
			#peekAhead((#peekToken, #peekTokenIndex) ->
			
				if #foundCode
				
					<> reference for if we're one indent deeper; the special exceptions enable the following construct:
					<>
					<> @foo:: if yes
					<> 	a: 1
					<> 	aa: 2
					<> else
					<> 	a: 3
					<> 	aa: 4
					
					
					#parentIndent: if @context[0].type in ['then', 'else', 'bracket', 'return', 'array']
						@context[0].inputIndent
					else
						@context[0].inputIndent + 1

					<> this is to not confuse the algorithm with the following code:
					<>
					<> if yes
					<> 	@variation::
					<> 		oppForce: random(0.95, 1.05)
					<> 		oppAttackSpeed: random(0.95, 1.05)
					<> 		oppMoveSpeed: random(0.95, 1.05)
					
					if #nextIndent - #parentIndent >= 2
						#parentIndent +: (#nextIndent - #parentIndent) - 1
					
					if #nextIndent != #parentIndent + 1
						<- yes
				
					switch #peekToken.type

						when 'interpolation start'
						
							#interpolationLevel +: 1
					
						when 'interpolation end'
						
							#interpolationLevel -: 1
							
						when 'declaration'

							if #interpolationLevel = 0

								#isObject :: yes
								
								<> we tentatively close a 'return' context on newline when there's no args; however, there's an exception for returning multiline implicit object literals (we detect this too late, i.e. here); so we re-open the 'return' context now (as autoclose!)
								if @leftContext?.type = 'return'

									#enterContext({ type: 'return', autoclose: yes, isAsync: @leftContext.isAsync })
									
									<> we might have already emitted the ;
									if T.output[-1].endsStatement
										T.output.pop()

									if @leftContext.isAsync
										<> we already emitted the closing ')' for the resolve call and the other enchilada; ditch 'em
										<> see also FINALIZE_RETURN_NUM_TOKENS_ASYNC
										each [1..4]
											T.output.pop()
									else
										#output(' ')

								<- yes

						when 'space', 'comment', 'identifier', 'comma', 'string'

							none
							
						when 'newline'

							<> significant (non-essentially-empty) line? Set new "reference indent"
							if #interpolationLevel = 0
								if T.tokens[#peekTokenIndex+1]?.type not in ['newline', 'comment']
									#nextIndent :: #peekToken.indent

						else

							if #interpolationLevel = 0
								<- yes
				
				else <> not foundCode
				
					switch #peekToken.type

						when 'newline'

							#nextIndent :: #peekToken.indent

						when 'space', 'comment'

							none
							
						else

							#foundCode :: yes
							
							if #peekToken.type not in ['identifier', 'string']
								<- yes
								
			)
			
			if #isObject

				#enterContext(
					type: 'object'
					side: 'key'
					autoclose: yes
					keys: {}
				)
			
				#output((if #lastToken.type = 'bracket' | @context[1].type = 'return' then '' else ' ') + '{', +1)

				if T.config.pureObjects
					#output("\n__proto__: null,")
					
			else <> not implicit object
			
				if (
					(#lastRealToken.type in ['assignment', 'declaration']) & @leftContext?.type != 'each subject'
				)
					T.error("Incomplete <<#lastRealToken.type>>")

			<<
			if afterInlineComment?

				if afterInlineCommentWasOnOwnLine
					output('\n')

				T.output.push(afterInlineComment)
			>>

		#finalizeReturn :: ->
		
			<> close brackets of resolve call
			if @context[0].isAsync
				
				<> convert ugly `resolve(\n)` to `resolve()`
				if #lastToken.type = 'newline' & @leftContext.type != 'object'
					T.output.pop()
				
				<> see also FINALIZE_RETURN_NUM_TOKENS_ASYNC
				#output(')')
				#endStatement()
				#output("\n")
				#output('return')
				

		#leaveThenElse: ->
				
			if @context[0].expression
			
				<> fallback value (required in JS ternary) when there's no explicit 'else'
				if @context[0].type = 'then'
					#output(' : undefined')

				#output(')')

			else

				#output(' }')
				#endBlock()

			#leaveContext()

		<> single-line function used as a value ends at a comma or at its enclosing ']' / '}': [1, (#o) -> 2, 3]
		#leaveSingleLineFunction: ->
			<> `)` closes generated return(...), `}` closes function
			#output(') }')
			#leaveContext()

		<> a return, or a block function, that started on this very line inside brackets ends at the brackets' comma or `)`: setTimeout(-><~, 1000)
		<> (only on its starting line: a multi-line function body never ends at a comma)
		#leaveInlineBlock: ->

			#startedOnThisLine: (#context) -> (T.tokens[#context.tokenIndex]?.row = #token.row)

			switch

				when @context[0].type = 'return' & (not @context[0].autoclose) & @context[1]?.type = 'function' & #startedOnThisLine(@context[1])
					#finalizeReturn()
					#endStatement()
					#leaveContext()
					<- yes

				when @context[0].type = 'function' & @context[0].autoclose & @context[1]?.type in ['bracket', 'array', 'object'] & #startedOnThisLine(@context[0])
					#leaveContext()
					<- yes

			<- no

		#reprocessToken: ->
		
			#token.reprocessed ?: 0
			#token.reprocessed +: 1
			
			if #token.reprocessed > 3
				T.error('Internal compiler error: Token reprocessed too many times')
		
			#tokenIndex -: 1

		<>///// end functions ///////

		#enterContext({ type: 'global', autoclose: yes, inputIndent: -1 })

		<> when we encounter an inline comment, we need to defer its output until AFTER we handled the newline that follows it, because that handling can emit stuff that would otherwise be commented out by it!
		#deferredInlineCommentToken: none
		
		loop
		
			#lastToken :: T.tokens[#tokenIndex-1] ? { type: 'newline', indent: 0 }
			#token :: @token :: T.tokens[#tokenIndex]
			@tokenIndex :: #tokenIndex
			#nextToken :: T.tokens[#tokenIndex+1] ? { type: 'newline', indent: 0 }

			#peekBehind((#peekToken) ->
				if #peekToken.type not in ['space', 'comment']
					#lastRealToken :: #peekToken
					<- yes
			)
			#lastRealToken ?: { type: 'newline', indent: 0 }
			
			#peekAhead((#peekToken) ->
				if #peekToken.type not in ['space', 'comment']
					#nextRealToken :: #peekToken
					<- yes
			)
			#nextRealToken ?: { type: 'newline', indent: 0 }
			
			
			if T.Debug?
				#token.contextH :: @tokenContextH(@context)
			
			<> fallback: We sometimes default to being in an expression (like in string interpolation). The following tokens always mean we can't be in an expression, so "neutralize"
			if (#token.type in ['declaration']) | (
				#token.type = 'keyword' & (#token.value not in @keywordsExpression)
			)
				@context[0].expression :: no

			if #token.type not in ['space', 'comment', 'newline', 'interpolation start', 'interpolation end']
				each @context as #context
					if #context.empty
						delete #context.empty
						
			if #lineEnds() & #token.type in ['comparison', 'range', 'dot']
				T.error("Incomplete <<#token.type>> ('<<#token.value>>')")

			switch #token.type

				when 'space'
				
					#output(#token.value)
					
				when 'operator'
				
					switch #token.value

						when '&'
							#output('&&')

						when '|'
							#output('||')

						when '?'

							switch
							
								when #lastToken.type = 'space' <> alternate
	
									if @findContext('function arguments')?
										#output('=')
									else
										#output('??')
										
								when #nextToken.type = 'bracket' & #nextToken.value in ['(', '['] <> optional calling / index
								
									#output('?.')
	
								else <> existential
	
									#output('!=null')
									
						when '+'
						
							if not (
								(#lastRealToken.type = 'bracket' & #lastRealToken.value = '[' & @context[0].type in ['index', 'range']) |
								(#lastRealToken.type = 'range' & @context[0].type = 'range')
							)
								#output(#token.value)
								
						else

							#output(#token.value)
			
				when 'comparison'
				
					switch #token.value

						when '='

							#isStatement: yes

							#peekBehind((#peekToken) ->

								switch #peekToken.type
									when 'keyword'
										if #peekToken.value in @keywordsExpression
											#isStatement :: no
										<- yes
									when 'bracket'
										if #peekToken.value = '('
											#isStatement :: no
									when 'function'
										<- yes
									when 'operator'
										#isStatement :: no
										<- yes
							)
							
							if #isStatement
								if #lastToken.type = 'operator'
									T.error("Invalid operator, '<<#lastToken.value>>:' intended?")
								else
									T.error("Useless comparison with '=', declaration with ':' intended?")
						
							#output('===')
							
						when '!='
						
							#output('!==')

						else

							#output(#token.value)

				when '#'

					#declaration: #isDeclaration()

					if #nextToken.type != 'identifier'
						T.error('Invalid variable' + (if #declaration then ' declaration' else ''))

					#nameToken: #nextToken
					#name: '#' + #nameToken.value

					<> happens sometimes when converting Tea2 to T manually (😂)
					if #lastRealToken.type in ['dot']
						T.error("Unexpected variable '<<#name>>'")
					
					#scope: @findContext('function arguments')
					
					if not #scope?
					
						each @context as #context
							<> function arguments also count as local variables for the function block; these get extracted later from leftContext when the function starts
							<> terrible hack: 'each when' is not really a block type, but it needs to have scope anyway because it contains the 'as' variables from its 'each' block
							<> also, 'catch subject' captures the error variable for the following 'catch' context
							if #context.type in [each @blockTypes, 'each when', 'catch subject']
								#scope :: #context
								break
								
					if not #scope?
						T.error('Unexpected variable' + (if #isDeclaration then ' declaration' else ''))
						
					<> check for undef declaration (not handled in isDeclaration)
					
					#skipLet: no
						
					if (@context[0].type in @blockTypes) & not @context[0].expression <> if we're being used as an expression, it can't be a declaration
						
						#peekAhead((#peekToken, #peekTokenIndex) ->
						
							if #peekTokenIndex = #tokenIndex+1
								<-
	
							switch #peekToken.type
	
								when 'space', 'comment'
	
									none
									
								when 'comma', 'newline'
									
									#peekBehind((#peekToken) ->
										switch #peekToken.type
											when 'space', 'comment'
												none
											when 'comma', 'newline'
												<> undefined declaration; will just emit empty `let #var;` <- works!
	
												#declaration :: yes
												
												if #peekToken.type = 'comma'
													#skipLet :: yes

												<- yes
	
											else
	
												<- yes
									)
								
									<- yes
	
								else
									<- yes
						)
	
					if #declaration
					
						#scope.vars ?: {} <> identifier:used[yes/no]
						
						if #scope.vars[#name]?
							T.error("'<<#name>>' already declared")
						else
							#scope.vars[#name] :: { #token }
							
						if @context[0].type != 'multipleDeclaration'
						
							<> 'with' contexts create no block scope
							#nonWithContext: @findContext('with', yes)

							if #nonWithContext.type in @blockTypes
	
								#isMultipleDeclaration: no
								#originalName: none
							
								#peekBehind((#peekToken) ->
									switch #peekToken.type
										when 'space', 'comment'
											none
										when 'declaration'
											#isMultipleDeclaration :: yes
										when 'identifier'
											if #isMultipleDeclaration
												#originalName :: #peekToken.value
												<- yes
										else
											<- yes
								)
								
								if #isMultipleDeclaration
	
									#enterContext(
										type: 'multipleDeclaration'
										name: #originalName
										names: []
									)
								
								else
	
									each @context as #context when #context != #nonWithContext
										if #context.type in @blockTypes
											if #context.vars?[#name]?
												T.warning("'<<#name>>' overrides variable in higher scope")
								
									#output((if #skipLet then '' else 'let ') + @blockVarPrefix)
	
							else <> function argument
							
								if @context[0].type = 'object'
									#output(#nameToken.value + ':' + @blockVarPrefix)
								else
									#output(@blockVarPrefix)
								
					else <> not a declaration
					
						<> variable not in this scope; search higher scopes
						if not #scope.vars?[#name]?

							#found: no
						
							each @context as #context
								<> function arguments also count as local variables for the function block; these get extracted later from leftContext when the function starts
								<> 'each when' / 'catch subject' hold the loop / error variables, e.g. for a function inside a 'when' clause
								if #context.type in [each @blockTypes, 'each when', 'catch subject']
									if #context.vars?[#name]?
										#scope :: #context
										#found :: yes
										break
										
							if not #found
								T.error("'<<#name>>' not declared")
						
						if @context[0].type = 'object' & @context[0].side = 'key'
						
							@context[0].side :: 'value'

							<> spread?
							if #lastRealToken.type = 'keyword' & #lastRealToken.value = 'each'
								#output(@blockVarPrefix)
							else
								#output(#nameToken.value + ':' + @blockVarPrefix)

							#scope.vars[#name].used :: yes

						else

							#output(@blockVarPrefix)
							
							#used: no
							
							if not (@context[0].type = 'array' & @context[0].destructuredLeft)
							
								#used :: yes
								
								#peekAhead((#peekToken) ->
									switch #peekToken.type
										when 'space', 'comment', 'identifier'
											none
										when 'assignment'
											#used :: no
											<- yes
										else
											<- yes
								)
							
							if #used <> just a use

								#scope.vars[#name].used :: yes

							else <> modified
							
								each @context as #context when #context.type = 'each'
									if (@blockVarPrefix + #name[1..]) in [#context.elementVarName, #context.indexVarName, #context.valueVarName, #context.keyVarName]
										T.warning("'each' variable '<<#name>>' modified")
							
				when 'await'
				
					#output('await')
					
					if #nextToken.type != 'space'
						#output(' ')
								
				when 'keyword'

					if @context[0].type = 'object' & @context[0].side = 'key' & #token.value != 'BREAK' & (not @findContext('function arguments')?)
					
						if @context[0].side = 'key' & #token.value = 'each' & #nextRealToken.type != 'declaration'
							#output('...')
						else
							#output(#token.value)
					
					else <> not object key
					
						if #token.value in ['each','in','macro','while','when','not','delete','new','by','as','with','async','await','throw','typeof','instanceof','require','import','module','bit']
							if #lineEnds()
								T.error("'<<#token.value>>' requires argument")
	
						if #token.value in ['break','loop','skip']
							if not #lineEnds()
								T.error("'<<#token.value>>' does not take arguments")

						switch #token.value
						
							when 'not'
							
								#output('!')
						
							when 'none'
							
								#output('null')
						
							when 'if'
							
								#elseIf: no
	
								#peekBehind((#peekToken) ->
									switch #peekToken.type
										when 'space', 'comment'
											none
										when 'keyword'
											if #peekToken.value = 'else'
												#elseIf :: yes
												<- yes
										else
											<- yes
								)
							
								#expression: if #elseIf
									@leftContext.expression
								else
									#isExpression()
	
								#multiline: yes
								#brackets: { '(': 0, '[': 0, '{': 0 }
							
								#peekAhead((#peekToken) ->
	
									switch #peekToken.type
	
										when 'bracket'
							
											#bracket: T.openBracket[#peekToken.value]
							
											#brackets[#bracket] -: (if #peekToken.side = 'open' then +1 else -1)
	
										when 'keyword'
	
											if #peekToken.value = 'then'
												#multiline :: no
												<- yes
	
										when 'newline'
	
											if #brackets['('] = #brackets['['] = #brackets['{'] = 0
												<- yes
								)
									
								#enterContext(
									type: 'if condition'
									expression: #expression
									multiline: #multiline
									elseIf: #elseIf
								)
	
								if #expression
									<> one for encapsulating ternary, one for condition
									if #elseIf
										#output('(')
									else
										#output('((')
								else
									#output('if (')
									
								<> skip trailing space, we already have it above
								if #nextToken.type = 'space'
									#skip(1)
									
							when 'then' <> for now, 'then' always has to be single-line (no code I ever wrote uses multiline 'then') (but it works anyway!)
							
								if #lineEnds()
									T.error("Incomplete 'then'")
							
								switch @context[0].type
								
									when 'if condition'
							
										<> skip any already output leading space, we don't need it
										if #lastToken.type = 'space'
											T.output.pop()
									
										#output(')')
										#leaveContext() <> leave 'if' context'
		
										#enterContext(
											type: 'then'
											expression: @leftContext.expression
											hasElse: no
										)
										
										if @leftContext.expression
											#output(' ?')
										else
											#output(' {')
	
									when 'when'
									
										if @context[1].expression
											#output('?')
										else <> not used as an expression
											
											if T.output[-1].token.type = 'space'
												T.output.pop()
											
											#output(':')
	
										#leaveContext() <> leave 'when' context
	
										#enterContext(
											type: 'then'
											expression: @context[0].expression
										)
	
									else
		
										T.error("Unexpected 'then'")
								
							when 'else'
							
								#elseIf: (#nextRealToken?.type = 'keyword' & #nextRealToken.value = 'if')

								<> 'if x then <- y else ...': end the single-line return first, then handle 'else' as usual
								if @context[0].type = 'return' & (not @context[0].autoclose) & @context[1].type = 'then' & not @context[1].autoclose
									<> the branch below pops the output of the space before 'else' -- pop it now (before async's ')'), and give it a stand-in to pop
									if #lastToken.type = 'space'
										T.output.pop()
									#finalizeReturn()
									if #lastToken.type = 'space'
										#output(' ')
									#leaveContext()

								switch
								
									when @context[0].type = 'then' & not @context[0].autoclose <> single-line 'then'
									
										if @context[0].expression
	
											#output(':')
	
										else
	
											if #lastToken.type = 'space'
												T.output.pop()
	
											#endStatement()
											#output(' }')
		
										#leaveContext()
	
										#autoclose: #lineEnds() <> it IS possible to enter 'else' BLOCKS after an inline 'then' in contrived cases
										
										if not #elseIf <> for 'else if', we just use the following 'if' context
	
											#enterContext(
												type: 'else'
												expression: @leftContext.expression
												autoclose: #autoclose
											)
											
										if @leftContext.expression
											if #autoclose
												#output('', +1)
										else
											#output(' else' + (if #elseIf then '' else ' {'))
										
									when @leftContext?.type = 'then' & @context[0].type != 'switch' & @leftContext.autoclose <> 'then' block just left
	
										if not #elseIf <> for elseIf, we just use the following 'if' context
											#enterContext(
												type: 'else'
												expression: @leftContext.expression
												autoclose: yes
											)
										
										if @leftContext.expression
	
											#output(':', -1)
	
											<> slightly weird: We need to DEDENT for the ':', but immediately INDENT again for the next thing!
											if not #elseIf
												#output('', +1)
	
										else
	
											#output('else' + (if #elseIf then '' else ' {'), +1)
											
											if not #elseIf
												#beginBlock()
									
									when @context[0].type = 'switch'
									
										@context[0].hasElse :: yes
										#autoclose: #lineEnds()
	
										#enterContext(
											type: 'else'
											autoclose: #autoclose
											expression: @context[0].expression
										)
										
										if @context[1].expression
									
											if #nextToken.type = 'space'
												#skip(1)
												
										else <> not used as an expression
										
											#output('default:')
											
											if #autoclose
												#output(' {', +1)
										
									else
									
										if @context[0].type = 'object'
											T.error("'else' has to be quoted when used as object key")
										else
											T.error("Unexpected 'else'")
									
							when 'break'
						
								#ok: no
								
								if @context[0].type = 'object'
	
									#ok :: yes
	
								else
								
									each @context as #context
										if #context.type in ['each', 'loop', 'while', 'switch']
											#ok :: yes
											break
								
								if #ok
									#output('break')
								else
									T.error("'break' outside loop or switch")
								
							when 'skip'
						
								#ok: no

								each @context as #context
									if #context.type in ['each', 'loop', 'while']
										#ok :: yes
										break

								if #ok
									#output('continue')
								else
									T.error("'skip' outside loop")
								
							when 'while'
							
								#enterContext(
									type: 'while subject'
								)
	
								if #nextToken.type = 'space'
									#skip(1)
	
								#output('while (')
								
							when 'catch'
							
								if #lineEnds()
								
									#enterContext(
										type: 'catch'
										autoclose: yes
									)
									
									#output('catch {', +1)
								
								else
								
									#enterContext(
										type: 'catch subject'
									)
		
									if #nextToken.type = 'space'
										#skip(1)
		
									#output('catch (')
								
							when 'loop'
							
								#enterContext(
									type: 'loop'
									autoclose: yes
								)
	
								#output('while (true) {', +1)
								#beginBlock()
								
							when 'try'
							
								#autoclose: #lineEnds()
							
								#enterContext(
									type: 'try'
									autoclose: #autoclose
								)
								
								#output('try {', (if #autoclose then +1 else none))
								#beginBlock()
								
							when 'each'
							
								switch
								
									when @context[0].type in ['array', 'bracket', 'function arguments']
		
										#output('...')
								
									when @context[0].type in [each @blockTypes, 'with']
									
										#enterContext(
											type: 'each subject'
										)
										
										@collectOutputTokens()
										
									else
									
										T.error("Unexpected 'each'")
								
							when 'by'
	
								if @context[0].type != 'each subject'
									T.error("Unexpected 'by'")
					
								#leaveContext()
	
								#enterContext(
									type: 'each by'
									eachOutputTokens: @collectedOutputTokens()
								)
							
								@collectOutputTokens()
								
							when 'as'
							
								if not (
									(#nextRealToken.type in ['#', 'declaration']) | (
										#nextRealToken.type = 'bracket' &
										#nextRealToken.value = '{'
									)
								)
									T.error("Invalid 'as' clause")
							
								#processEach()
	
							when 'switch'
	
								#expression: #isExpression()
								#hasSubject: not #lineEnds()
	
								if #hasSubject
								
									#enterContext(
										type: 'switch subject'
										expression: #expression <> result is being used as an expression
										id: (if #expression then @getId() else none)
									)
									
									if #expression
										<> for inserting switch subject variable in case of expression = yes after parsing switch subject
										@collectOutputTokens()
									
								else <> no switch subject
	
									#enterContext(
										type: 'switch'
										autoclose: yes
										expression: #expression <> result is being used as an expression
										hasElse: no
										hasSubject: no
									)
	
								if #expression
	
									if not #hasSubject
										#output('(', +1)
	
								else
	
									<> skip a single whitespace after 'when'
									if #nextToken.type = 'space'
										#skip(1)
	
									if #hasSubject
										#output('switch (')
									else
										#output('switch (true) {', +1)
								
							when 'do'
	
								#block: #lineEnds()
							
								if #block
	
									#enterContext({ type: 'do', autoclose: yes })
									#output("{\n", +1)
									#beginBlock()
	
								else <> function
								
									if @context[0].type = 'module'
									
										#skip(1) <> handled in '@' code
									
									else
									
										#enterContext({ type: 'do', iife: yes })
										#output('(')
									
										if #nextToken.type = 'space'
											#skip(1)
										
							when 'async'
							
								#type: #nextRealToken.type
								
								if #type not in ['function', 'return']
									T.error("Unexpected 'async'")
								
								switch #type
								
									when 'function'

										<> `-> async ->`: the current function becomes the async one
										<> a standalone `async ->` (`<- async ->`, `#p: async ->`, an `else` branch) gets its own promiseOnly function context instead: marking @context[0] here flagged whatever surrounded it (the return, the else, or worse, the enclosing function, which then closed like a Promise)
										if #lastRealToken.type = 'function'
											@context[0].isAsync :: yes
											#output('return ')
										
										#output("new Promise(async function(<<T.resolveVarName>>) {")
										
									when 'return'
									
										#foundAsync: no
									
										each @context as #context
											if #context.type = 'function' & (#context.isAsync | #context.promiseOnly)
												#context.hasAsyncReturn :: #foundAsync :: yes
												break
												
										if not #foundAsync
											T.error("'async <-' but no async function")
										
							when 'await'
							
								#scope: @findContext('function')
								
								if not #scope?
									T.error("'await' outside function")
									
								if not (#scope.isAsync | #scope.promiseOnly)
									T.error("'await' in non-async function")
									
								do <> we don't support await directly inside complex string interpolation, but it's fine if it's in a nested function!
								
									#ok: no
									
									each @context as #context when not #ok
	
										switch
										
											when #context.type = 'interpolation' & #context.multiline
												T.error("'await' not supported inside complex string interpolation")
												
											when #context.type = 'function'
												#ok :: yes
												
								<>
											
								#output('await')
										
							when 'with'
	
								#enterContext(
									type: 'with subject'
									id: @getId()
								)
									
								#output("const <<T.withVarName>><<@context[0].id>> =")
	
							when 'when'
							
								if @context[0].type not in ['switch', 'each when']
									T.error("Unexpected 'when'")
									
								if @context[0].type = 'switch'
	
									@context[0].hasWhen :: yes
										
									#enterContext(
										type: 'when'
									)
									
									if @context[1].expression
										
										<> skip a single whitespace after 'when'
										if #nextToken.type = 'space'
											#skip(1)
											
										if @context[1].hasSubject
											#output("<<T.switchVarName>><<@context[1].id>> === ")
											
									else <> not used as an expression
									
										#output('case')
										
							when 'yes'
							
								#output('true')
								
							when 'no'
							
								#output('false')
								
							when 'module'
							
								#context:
									type: 'module'
									side: 'key'
									autoclose: yes
									name: ''
									keys: {}
									
								#peekAhead((#peekToken, #peekTokenIndex) ->
									switch #peekToken.type
										when 'space', 'comment'
											none
										when 'identifier', 'dot'
											#context.name +: #peekToken.value
										when '@' <> can be skipped, we're already global
											none
										when 'newline'
											<> skip module name, we're done
											#tokenIndex :: #peekTokenIndex-1
											<- yes
										else
											T.error("Unexpected <<#peekToken.type>> in module name")
								)
	
								#enterContext(#context)
								#output("globalThis.<<#context.name>> = Object.seal({", +1)
								
							when 'bit'
							
								switch #nextToken.value
									when '&', '|', '^' then #output(#nextToken.value)
									when '<' then #output('<<')
									when '>' then #output('>>')
									else T.error("Unknown 'bit' operation")
									
								#skip(1)
								
							when 'BREAK'
							
								if T.Debug?
									log({ #token, #tokenIndex })
									T.error('BREAK')
									
							else <> passthrough all other keywords
								
								#output(#token.value)
						
				when 'comma'

					<> an inline 'then'/'else' used as a value ends at a comma: [if #a then 1 else 2, 3]
					if @context[0].type in ['then', 'else'] & (not @context[0].autoclose) & @context[0].expression
					
						#leaveThenElse()
						#reprocessToken()
						
					else if @context[0].type = 'function' & not @context[0].autoclose

						#leaveSingleLineFunction()
						#reprocessToken()

					else if #leaveInlineBlock()

						#reprocessToken()

					else

						if @context[0].type in ['object', 'module']

							if @context[0].side = 'value'
								@context[0].side :: 'key'
							<> key without value in module? An undefined member!
							else if @context[0].type = 'module'
								@addObjectKey(#lastRealToken.value)
								#output(': undefined')
				
						switch @context[0].type
							
							when 'when'
						
								if @context[1].expression
									#output(" || <<T.switchVarName>><<@context[1].id>> ===")
								else
									#output(': case')
								
							when 'array'
						
								<> there are situations where we separate implicit multiline objects in arrays with a lonely comma on a line of its own, but there, the comma has already been auto-added because of multiline array!
								if not (@context[0].multiline & #lastRealToken.type = #nextRealToken.type = 'newline')
									#output(',')
						
							else
								
								#output(',')

				when 'function'
				
					if #nextRealToken.type not in ['newline', 'string', 'number', 'bracket', 'keyword', 'identifier', '@', '#', '@@']
						T.error('Invalid function start')
				
					#isVirtualAsyncFunction: no
					#promiseOnly: yes
					
					#peekBehind((#peekToken) ->
						switch #peekToken.type
							when 'space', 'comment'
								none
							when 'keyword'
								if #peekToken.value = 'async'
									#isVirtualAsyncFunction :: yes
							when 'function'
								#promiseOnly :: no
								<- yes
							else
								<- yes
					)
					
					if not #isVirtualAsyncFunction
						#promiseOnly :: no
					
					if #isVirtualAsyncFunction & not #promiseOnly
						break
				
					#autoclose: #isFunctionAutoclose()

					#enterContext(
						type: 'function'
						autoclose: #autoclose
						promiseOnly: #promiseOnly
					)
					
					if #promiseOnly
						#output("\n", +1)
					else
						#output('function() {', (if #autoclose then +1 else none))
						
					if #autoclose
						#beginBlock()
					else
						#output(' return(')

				when 'string'
				
					#quote: if #token.multiline | #nextToken.type = 'interpolation start' | #lastToken.type = 'interpolation end'
						'`'
					else
						#token.quote
						
					#bracketQuote: (@context[0].type = 'object' & @context[0].side = 'key' & @context[1].type != 'function arguments' & #quote = '`')
				
					if #lastToken.type != 'interpolation end'
						#output((if #bracketQuote then '[' else '') + #quote, (if #token.multiline then +1 else none))

					#s: if #token.quote = "'"
						#token.value.replace(new RegExp("\\\\", 'g'), "\\\\")
					else
						#token.value.replace(new RegExp(#quote, 'g'), "\\<<#quote>>")
					
					#output(#s)
					
					if #nextToken.type != 'interpolation start'
						#output(#quote + (if #bracketQuote then ']' else ''), (if #token.multiline then -1 else none))
					
				when 'interpolation start'
				
					#multiline: no

					if not #token.inline <> inline interpolation cannot be multiline
						
						<> check if interpolation contains newlines. If so, we might need an IIFE!
						#peekAhead((#peekToken) ->
							switch #peekToken.type
								when 'newline'
									#multiline :: yes
									<- yes
								when 'interpolation end'
									<- yes
						)
						
					<> a multiline interpolation with its own '<-' is a code block, not an expression (otherwise a leading 'if' or 'switch' becomes a ternary around statements)
					#isCodeBlock: no
					
					if #multiline
					
						#level: 0
						#lineIndent: 0
						#functionIndent: none <> inside the body of a nested function, whose '<-' don't count
						
						#peekAhead((#peekToken, #peekTokenIndex) ->
							switch #peekToken.type
								when 'interpolation start'
									#level +: 1
								when 'interpolation end'
									if #level = 0
										<- yes
									#level -: 1
								when 'newline'
									if T.tokens[#peekTokenIndex+1]?.type not in ['newline', 'space', 'comment']
										#lineIndent :: #peekToken.indent
										if #functionIndent? & #lineIndent <= #functionIndent
											#functionIndent :: none
								when 'function'
									if #level = 0 & not #functionIndent?
										#functionIndent :: #lineIndent
								when 'return'
									if #level = 0 & not #functionIndent?
										#isCodeBlock :: yes
										<- yes
						)
					
					#enterContext(
						type: 'interpolation'
						multiline: #multiline
						inline: #token.inline
						hasOwnReturn: no <> will be set to yes if the context or any non-function child contexts have an explicit <-
						expression: not #isCodeBlock
					)

					#output('${')

					if #multiline
						#output('(function() {', +1)
						#beginBlock()

					#beginInterpolation()
					
				when 'interpolation end'
				
					#interpolationContext: @findContext('interpolation')

					if #interpolationContext.multiline
						
						<> if this is a multiline interpolation that does NOT have its "own" return, then it is useless -- developer must mean to return the first "thing". INSERT
						if not #interpolationContext.hasOwnReturn
						
							#level: 1
							#found: no
						
							each T.output as #outputToken[#index-]
							
								switch
									when #outputToken.endsInterpolation
										#level +: 1
									when #outputToken.beginsInterpolation
										#level -: 1
										
								if #level = 0
								
									T.output.splice(#index, 0, {
										token: { type: 'return' }
										text: ' return('
									})
									
									#output(')')
									#found :: yes

									break
									
							if not #found
								T.error('Internal compiler error: Could not find start for inserting return')

						#checkEnd()
						#output('})()', -1)
						
					else

						#checkEnd()
						
					if @context[0].inline
						#output(' ')
						
					<> allow empty interpolation (for example, for adding comments inside HTML strings etc.) -- JS chokes on `${ /* ... */ }`, so just insert empty string
					if @context[0].empty
						#output("'' ")

					#endInterpolation()
						
					#output('}')
					
					#leaveContext()

				when 'comment'

					if #token.inline
						#deferredInlineCommentToken :: #token
						#token.standalone :: (#lastRealToken.type = 'newline') <> the comment is the whole line
						#token.indent :: #lastRealToken.indent
					else
						#output("/*\n<<#token.value>>\n*/")

				when 'dot'

					if #token.value = '?.' <> optional chaining
					
						#output('?')
						
					else
					
						#withContext: @findContext('with')
					
						if (
							#withContext? &
							#nextToken.type = 'identifier' & (
								(#lastToken.type in ['newline', 'declaration', 'comma', 'space', 'interpolation start']) | (
									#lastToken.type = 'bracket' &
									#lastToken.side = 'open'
								)
							)
						)
							#output(T.withVarName + #withContext.id)
							
					#output('.')
						
				when 'declaration'

					if @context[0].type in ['object', 'module']

						#output(':')
						@addObjectKey(#lastRealToken.value)
						@context[0].side :: 'value'

					else

						if not (
							(#lastRealToken.type in ['identifier', 'bracket']) |
							(@context[0].type = 'object' & #lastRealToken.type = 'keyword')
						)
							T.error("Cannot declare <<#lastRealToken.type>>")

						if @context[0].type != 'multipleDeclaration'

							#global: #leftGlobal()

							if #global?
					
								T.error("Declaration of global '<<#global>>', missing '#'?")
					
							else if #leftIsObjectAccess()
							
								T.error("Object keys must be assigned with '::', not ':'")
							
							else
					
								#operator: if #leftVariableType() = '@@'
									'??=' <> @@ always only initialized once
								else
									'='
							
								#output((if #lastToken.type = 'space' then '' else ' ') + #operator)
						
				when '@'
				
					if @context[0].type = 'module' & @context[0].side = 'key'
					
						if #lastRealToken.type = 'keyword' & #lastRealToken.value = 'do'
							@context[0].doName :: #nextToken.value

					else <> not module function
					
						#moduleScope: @findContext('module')
						
						if not #moduleScope?
							T.error("'@' used outside module")
						
						if #nextToken.type = 'identifier'

							if #moduleScope.keys[#nextToken.value]?
								#moduleScope.keys[#nextToken.value].used :: yes
							else
								#moduleScope.keys[#nextToken.value] :: { used: yes }
								#moduleScope.keys[#nextToken.value].useToken :: #token
								
						if @context[0].type = 'object' & @context[0].side = 'key'
						
							@context[0].side :: 'value'
						
							if #nextToken.type != 'identifier'
								T.error('Invalid @variable in destructuring')
						
							if not @findContext('function arguments')?
								<> spread?
								if #lastRealToken.type = 'keyword' & #lastRealToken.value = 'each'
									none
								else
									#output(#nextToken.value + ':')
					
						#output(#moduleScope.name + (if #nextToken.type = 'identifier' then '.' else ''))
					
				when '@@'
				
					#scope: @context[0]
					#useScope: none
					#declaration: #isDeclaration()
					
					if #declaration & #scope.type not in ['function', 'array']
						T.error('@@variables can only be defined in function scope')
				
					if #nextToken.type != 'identifier'
						T.error('Invalid @@variable' + (if #declaration then ' declaration' else ''))
						
					#nameToken: #nextToken
					#name: '@@' + #nameToken.value
					
					if #declaration
						
						if not #scope.id?
							#scope.id :: @getId()
							#output("let $$<<#scope.id>> = <<T.staticVarsName>>['<<#scope.id>>'] ??= {}")
							#endStatement()
							#output("\n")
					
						#scope.vars ?: {}
						
						if #scope.vars[#name]?

							T.error("'<<#name>>' already declared")

						else

							each @context as #context
								if #context.type = 'function' & #context.vars?[#name]?
									T.warning("'<<#name>>' overrides variable in higher function")

							#scope.vars[#name] :: { #token }
							
					else <> not a declaration
					
						each @context as #context
							if #context.type = 'function' & #context.vars?[#name]?
								#useScope :: #context
								break
						
						#used: no
						
						if not (@context[0].type = 'array' & @context[0].destructuredLeft)
						
							#used :: yes
							
							#peekAhead((#peekToken) ->
								switch #peekToken.type
									when 'space', 'comment', 'identifier'
										none
									when 'assignment'
										#used :: no
										<- yes
									else
										<- yes
							)
						
						if #used
						
							if not #useScope?.vars?[#name]?
								T.error("'<<#name>>' not declared")
						
							#useScope.vars[#name].used :: yes
							
					if @context[0].type = 'object' & @context[0].side = 'key'
					
						@context[0].side :: 'value'

						if #nextToken.type != 'identifier'
							T.error('Invalid @@variable in destructuring')
					
						<> spread?
						if #lastRealToken.type = 'keyword' & #lastRealToken.value = 'each'
							none
						else
							#output(#nextToken.value + ':')
							
					#output("$$<<(#useScope ? #scope).id>>.")
					
				when 'return'
				
					each @context as #context
						
						if #context.type = 'function'
							break
							
						if #context.type = 'interpolation'
							#context.hasOwnReturn :: yes
							break
				
					#isAsync: no
					
					#peekBehind((#peekToken) ->
						switch #peekToken.type
							when 'space', 'comment'
								none
							when 'keyword'
								if #peekToken.value = 'async'
									#isAsync :: yes
									<- yes
							else
								<- yes
					)
							
					if #isAsync

						if #lastToken.type = 'space'
							T.output.pop()

						#output(T.resolveVarName + '(')

						if #nextToken.type = 'space'
							#skip(1)

					else

						#output('return' + (if #nextToken.type not in ['space', 'newline'] then ' ' else ''))
						
					#enterContext(
						type: 'return'
						isAsync: #isAsync
					)

				when 'range'
				
					if @context[0].type != 'range'
						T.error("Unexpected '..'")
				
					<> we've already converted the whole thing to .slice()
					
					<> no start? Default to 0
					if #lastRealToken.type = 'bracket' & #lastRealToken.value = '['
						#output('0')
					
					<> no end? Omit second argument to slice
					if not (#nextRealToken.type = 'bracket' & #nextRealToken.value = ']')
					
						if @context[0].naturalStart
							#output(' - 1')
					
						#output(', ')
						
					if #nextRealToken.type = 'operator' & #nextRealToken.value = '+'
						@context[0].naturalEnd :: yes
					
				when 'bracket'
				
					switch
					
						when #token.value = '{'
						
							#multiline: #lineEnds()
							#destructuredLeft: #checkDestructuredLeft()

							if #destructuredLeft & not #isDeclaration()
								#enterContext(
									type: 'destructured'
								)

							#enterContext(
								type: 'object'
								side: 'key'
								multiline: #multiline
								destructuredLeft: #destructuredLeft
								keys: {}
							)
							
							#output('{', (if #multiline then +1 else none))

							if T.config.pureObjects & not (#destructuredLeft | @context[1].type = 'function arguments')

								#output((if #multiline then "\n" else ' ') + '__proto__: null')
								
								if #nextRealToken.type = 'bracket' & #nextRealToken.value = '}' <> empty? Skip comma
									#output(' ')
								else
									#output(',')
								
						
						when #token.value = '}'
						
							switch @context[0].type

								when 'object'

									#output('}', (if @context[0].multiline then -1 else none))
									#leaveContext()

									if @context[0].type = 'function arguments'
									
										<> prevent JS from choking on missing object argument
										#output(' = {}')
							
								when 'then', 'else'

									#leaveThenElse()
									#reprocessToken()

								when 'function'

									if @context[0].autoclose
										T.error("Unexpected '}'")

									#leaveSingleLineFunction()
									#reprocessToken()
								
								else
	
									T.error("Unexpected '}'")

						when #token.value = '['
						
							#rangeToken: none
						
							#peekAhead((#peekToken) ->
								switch
									when #peekToken.type = 'newline' | #peekToken.value = ']'
										<- yes
									when #peekToken.type = 'range'
										#rangeToken :: #peekToken
										<- yes
							)
							
							if #rangeToken?
							
								#token.rangeStarts :: yes <> for each loop ranges
								#naturalStart: (#nextRealToken.type = 'operator' & #nextRealToken.value = '+')

								#enterContext({ type: 'range', exclusive: #rangeToken.exclusive, #naturalStart, naturalEnd: no })
						
								#output('.slice(')
								
							else <> not a range
							
								#isIndex: (
									(#lastRealToken.type in ['identifier', 'string', '@', '@@']) |
									(#lastRealToken.type = 'bracket' & #lastRealToken.side = 'close')
								)
								
								#multiline: no
								
								if not #isIndex
									if #lineEnds()
										#multiline :: yes
		
								if #isIndex

									#fromEnd: (#nextRealToken.type = 'operator' & #nextRealToken.value = '-')
									#natural: (#nextRealToken.type = 'operator' & #nextRealToken.value = '+')

									#enterContext({ type: 'index', #fromEnd, #natural })

									if #fromEnd
										#output('.at(')
									else
										#output('[')
										
								else <> not an index

									#destructuredLeft: #checkDestructuredLeft()
									
									if #destructuredLeft & not #isDeclaration()
										#enterContext(
											type: 'destructured'
										)

									#enterContext(
										type: 'array'
										multiline: #multiline
										destructuredLeft: #destructuredLeft
									)
									#output('[', (if #multiline then +1 else none))
									
						when #token.value = ']'
						
							switch @context[0].type

								when 'index', 'array'
									
									if @context[0].fromEnd

										#output(')')

									else

										if @context[0].natural
											#output(' - 1')
									
										#output(']', (if @context[0].multiline then -1 else none))

									#leaveContext()

								when 'range'

									#token.rangeEnds :: yes <> for each loop ranges

									#offset: 0
									
									if @context[0].naturalEnd | (#lastRealToken.type = 'range' & @context[0].naturalStart)
										#offset -: 1
										
									if not (@context[0].exclusive | #lastRealToken.type = 'range')
										#offset +: 1
									
									switch #offset
										when +1
											#output(' + 1')
										when -1
											#output(' - 1')
										
									#output(')')

									#leaveContext()
									
								when 'then', 'else' <> [if yes then 'yes' else 'no']
								
									#leaveThenElse()
									#reprocessToken()

								when 'function'

									if @context[0].autoclose
										T.error("Unexpected ']'")

									#leaveSingleLineFunction()
									#reprocessToken()

								else
								
									T.error("Unexpected ']'")

						when #token.value = '('
						
							#functionToken: none
							#brackets: 1
							
							#peekAhead((#peekToken, #peekTokenIndex) ->

								switch #peekToken.value
									when '('
										#brackets +: 1
									when ')'
										#brackets -: 1

								<> arriving at closing bracket? Let's see if next token is a 'function'
								if #brackets = 0
									
									#peekAhead((#peekFunctionToken, #peekFunctionTokenIndex) ->
									
										if #peekFunctionTokenIndex > #peekTokenIndex
											switch #peekFunctionToken.type
												when 'function'
													#functionToken :: #peekFunctionToken
													<- yes
												when 'space', 'comment'
													none
												else
													<- yes
									)
									
									<- yes
							)
							
							#multiline: no
									
							if #functionToken?

								#output('function')

								<> for collecting arguments for later inserting into IIFE at end
								if @context[0].type = 'do' & @context[0].iife
									@collectOutputTokens({ copy: yes })

								#enterContext(
									type: 'function arguments'
								)

							else
							
								#multiline :: #lineEnds()
							
								#enterContext(
									type: 'bracket'
									multiline: #multiline
									expression: yes <> if something is in brackets, it's always an expression
								)
						
							#output('(', (if #multiline then +1 else none))

						when #token.value = ')'
						
							switch
							
								when @context[0].type = 'bracket'
								
									#output(')', (if @context[0].multiline then -1 else none))
									#leaveContext()
									
								when @context[0].type = 'function arguments'
								
									#output(')')
									#leaveContext()
									
									#peekAhead((#peekToken, #peekTokenIndex) ->

										if #peekToken.type = 'function'

											#autoclose: #isFunctionAutoclose(#peekTokenIndex)
											
											#context:
												type: 'function'
												autoclose: #autoclose
												
											<> collected arguments tokens, for later use in IIFE call for 'do'
											if @context[0].type = 'do' & @context[0].iife
												#context.argumentsOutputTokens :: @collectedOutputTokens()

											#enterContext(#context)

											if @leftContext?.type = 'function arguments'
												@context[0].vars :: @leftContext.vars
											
											#output(' {', (if #autoclose then +1 else none))
											
											if #autoclose
												#beginBlock()
												
											if not #autoclose
												#output(' return(')

											#tokenIndex :: #peekTokenIndex
											<- yes
									)

								<> inline then/else
								when @context[0].type in ['then', 'else']
								
									#leaveThenElse()
									#reprocessToken()

								when @context[0].type = 'function' & not @context[0].autoclose

									<> `)`: closes generated return(...)
									<> `}`: closes function
									<> `)`: the actual `)` that was encountered
									#output(') })')
									#leaveContext() <> leave function context
									#leaveContext() <> leave bracket context

								when #leaveInlineBlock()

									#reprocessToken()

								else

									T.error("Unexpected ')'")
						
						else
						
							#output(#token.value)
						
				when 'newline'

					#handleNewline()
					
					if #deferredInlineCommentToken?
						#output("//<<#deferredInlineCommentToken.value.replace(new RegExp('<>', 'g'), '//')>>")
						<> a comment line that ends a block comes out after the block's closing (#handleNewline above): T.compile puts it back on its own line
						T.output[-1].standaloneComment :: #deferredInlineCommentToken.standalone

						<> a comment line followed by a blank line comes out INSIDE the block that only closes at the next code line; if that line is
						<> at the comment's indent or less, the comment belongs to it: T.compile moves it behind the block's closing
						if #deferredInlineCommentToken.standalone & @context[0].autoclose & #deferredInlineCommentToken.indent <= @context[0].inputIndent
							#nextCodeIndent: none
							#peekAhead((#peekToken) ->
								switch #peekToken.type
									when 'newline'
										#nextCodeIndent :: #peekToken.indent
									when 'space', 'comment'
										none
									else
										<- yes
							)
							T.output[-1].movableComment :: (#nextCodeIndent? & #deferredInlineCommentToken.indent <= #nextCodeIndent)

						#deferredInlineCommentToken :: none
					
					#output("\n")
					
				when 'assignment'
				
					if #lastRealToken.type not in ['identifier', 'bracket']
						T.error("Cannot assign to <<#lastRealToken.type>>")

					if #lastToken.type != 'space'
						#output(' ')
				
					if #token.operator = '?'
						#output('??=')
					else
						#output((#token.operator ? '') + '=')
						
					#token.destructured :: @leftContext?.destructuredLeft
					
				when 'identifier'
				
					if @context[0].type = 'module' & @context[0].side = 'key' & #lastToken.type != '@'
						T.error("Module keys must be prefixed with '@'")
				
					if @context[0].type = 'multipleDeclaration' & #lastToken.type = '#'

						@context[0].names.push(#token.value)

					else
					
						if @findContext('function arguments')? & not ((#lastToken.type in ['#', '@', 'dot']) | (#lastRealToken.type = 'operator' & #lastRealToken.value = '?'))
							T.error("Missing '#' for '<<#token.value>>'")

						<> is this being used as a global?
						if T.settings.warningUnknownGlobals & not T.Debug?
							if not (@context[0].type = 'object' & @context[0].side = 'key')
								if #lastRealToken.type not in ['#', '@', '@@', 'dot']
									if #token.value not in T.globals
											T.error("Unknown identifier '<<#token.value>>'")
								
						#output(#token.value)

				else
				
					if #token.value? <> fallback: just output value
				
						#output(#token.value)
						
					else
					
						none<><- T.error("Unexpected #{token.type}")

			<> count "things" (for our use case: expressions) in current context (and current context ONLY! NOT children)
						
			if (
				#token.type = 'newline' &
				#nextToken? &
				(#nextToken.type not in ['newline', 'space', 'comment']) &
				(not (#nextToken.type = 'keyword' & #nextToken.value = 'else')) &<>elseOnOwnLine
				@context[0].type != 'bracket' &
				#token.indent <= @context[0].inputIndent+1
			)
				@context[0].numExpressions +: 1

			<>
						
			#tokenIndex +: 1
			
			if #tokenIndex >= T.tokens.length
				break
				
		#leaveAutocloseContexts(0)
		

	@tokenContextH: (#context) ->

		#contextH: ''
		
		if #context?
		
			each #context as #c
				#contextH +: "<div class=\"<<#c.type.replace(new RegExp(' ', 'g'), '-')>>\">\n"
				#contextH +: "\t<b><<#c.type>></b>\n"
				#contextH +: "\tindent <<#c.inputIndent>>\n"
				#contextH +: "\t<<if #c.autoclose then ' [ac] ' else ''>>\n"
				#contextH +: "\t<<if #c.multiline then ' [m] ' else ''>>\n"
				#contextH +: "\t<<if #c.name? then "[<<#c.name>>]" else ''>>\n"
				#contextH +: "\t<<if #c.side? then "[<<#c.side>>]" else ''>>\n"
				#contextH +: "\t<<if #c.vars? then " [ <<keys(#c.vars).join(' ')>> ] " else ''>>\n"
				#contextH +: "\t<<if #c.arguments?.length > 0 then " ( <<#c.arguments.join(' ')>> ) " else ''>>\n"
				#contextH +: "</div>"
		
		<- #contextH


	<> invert: find closest context that is NOT of type
	@findContext: (#type, #invert ? no) ->
	
		each @context as #context
			if (
				((not #invert) & #context.type = #type) |
				((#invert) & #context.type != #type)
			)
				<- #context
				
		<- none
	

	@collectOutputTokens: ({ #copy ? no }) ->
	
		@outputTokensBuffer :: []
		@outputTokensBufferCopy :: #copy
		
		
	@collectedOutputTokens: ->
	
		#outputTokens: @outputTokensBuffer
		@outputTokensBuffer :: none
		<- #outputTokens


	@getId: ->
	
		@id +: 1

		<- @id

	
	<> trims space tokens at beginning and end of output token array
	@trimOutputTokens: (#outputTokens) ->
	
		<> trim space at end
		each #outputTokens as #outputToken[-]
			if #outputToken.token.type = 'space'
				#outputTokens.pop()
			else
				break
		
		<> trim space at start
		#start: 0
		
		each #outputTokens as #outputToken
			if #outputToken.token.type = 'space'
				#start +: 1
			else
				break
				
		<- #outputTokens[#start..]
		

	@inExpression: (#level ? 0) ->
	
		each @context as #context[#index] when #index >= #level
			if #context.expression
				<- yes
				
		<- no
		
		
	@addObjectKey: (#key) ->
	
		if @context[0].keys[#key]?.declared
			T.error("Key '<<#key>>' already declared")
		
		if @context[0].keys[#key]?
			@context[0].keys[#key].declared :: yes
		else
			@context[0].keys[#key] :: { declared: yes, used: no }
	