module T

	<> runtime state (modules are sealed, so these need declaring); @Debug is set by the debug runner, @Tests by its eval of Tests.t, @tokens by the Tokenizer
	@tokens, @files, @path, @Debug, @Tests, @Tokenizer, @startTime, @globals, @warnings, @needStaticVars, @needRefVar, @Macros, @Parser, @js


	@config:
		normalizeMultilineStrings: no
		pureObjects: yes
		wrapper: yes

	@settings:
		warningUnknownGlobals: yes


	@openBracket:

		'(': '('
		'{': '{'
		'[': '['
		'<<': '<<'

		')': '('
		'}': '{'
		']': '['
		'>>': '<<'
		

	<> locals
	@withVarName: 'with'
	@resolveVarName: 'resolve'
	@switchVarName: 'switch'
	@eachVarName: 'each'

	<> globals
	@staticVarsName: '_static'
	@refVarName: '_ref'

	@input: none
	@output: none
	
	
	<> @files: Loom's App.project.files, for imports
	<> @path: full path of the file that's being compiled, for relative path resolvement in @files
	@compile: (#input, { #files, #path ? '' }) ->

		@files :: #files
		@path :: #path
	
		if @Debug?
			randomSeed?(0) <> for always getting the same random numbers, for diffing (tests)
		
		@Tokenizer.input :: #input
	
		if @Debug?
			log('T.compile')
			@startTime :: performance.now()
			
		if not @globals?
			@setGlobals(Object.getOwnPropertyNames(globalThis))
			
		@warnings :: []
		@needStaticVars :: @needRefVar :: no
			
		@output :: []

		if @config.wrapper
			@output.push(
				token: none
				text: "'use strict';\n\t\t\t\n(function() {"
				indentChange: +1
			)
		
		try

			@Tokenizer.tokenize()
			
			if @needStaticVars
				@output.push(
					token: none
					text: "\n<<if @config.wrapper then "\t" else ''>>let <<@staticVarsName>> = {};"
				)

			@Macros.processMacros()
			@Tokenizer.preprocessTokens()

			if @needRefVar
				@output.push(
					token: none
					text: "\n\tlet <<@refVarName>> = undefined;"
				)
				
			if @needStaticVars | @needRefVar
				@output.push({ token: none, text: "\n" })
				
			@Parser.parse()
				
		catch #err
		
			if @Debug?
				console.error(#err)
			else
				<- #err
				
		if @config.wrapper
			@output.push({
				token: none
				text: "\n})();"
				indentChange: -1
			})
		
		if @Debug?
			log("T.compile  done in <<round(performance.now() - @startTime)>> ms")
		
		#h: ''
		@js :: ''

		#sourceMap: []
		#lineMap: []
		#mapLastRow: #mapLastCol: 0 <> backup when token isn't available

		#indent: 0
		#protectedLines: {} <> output lines that start inside a string or block comment

		#movableLines: {} <> comment lines that belong behind the closing brackets that follow them

		each @output as { #token, #text, #indentChange, #endsStatement, #standaloneComment, #movableComment }[#index]
		
			try
			
				if #indentChange < 0
					#indent +: #indentChange
	
				<> we need the NEXT token already because we might be on the newline token that has the indent for the line that reduces the indent! 🥴
				#nextToken: @output[#index+1]
				#nextIndentChange: #nextToken?.indentChange
				
				<> the "!= '\n'" part is impossible to explain, but it works, is necessary, and my gut knows why 😃
				#incomingIndentChange: if #nextIndentChange < 0 & #nextToken.text[0] != "\n"
					#nextIndentChange
				else
					0
					
				#lineIndent: #indent + #incomingIndentChange
				
				if #lineIndent < 0
					console.warn("T.compile  lineIndent < 0  row <<#token?.row>>  col <<#token?.col>>")
					#lineIndent :: 0
	
				if (#token? &
					(#token.type != 'string'<< | token.multiline>>) &
					(#token.type != 'comment'<< | not token.inline>>)
				)
					#text :: #text.replace(new RegExp('\n', 'g'), "\n" + "\t".repeat(#lineIndent))

				<> `},// comment` -> `},` and the comment on its own line
				if #standaloneComment & @js.slice(@js.lastIndexOf("\n") + 1).trim() != ''
					#text :: "\n" + "\t".repeat(#lineIndent) + #text
	
				@js +: #text

				if #indentChange > 0
					#indent +: #indentChange
					
				each #text as #char
	
					if #char = "\n"
	
						#sourceMap.push(#lineMap)
						#lineMap :: []

						if #token?.type = 'string' | (#token?.type = 'comment' & not #token.inline)
							#protectedLines[#sourceMap.length] :: yes
	
					else
					
						#row: #mapLastRow
						#col: #mapLastCol
						
						if #token?.row?
							#row :: #mapLastRow :: #token.row - 1
	
						if #token?.col?
							#col :: #mapLastCol :: #token.col - 1
							
						#lineMap.push([#row, #col])

				if #movableComment
					#movableLines[#sourceMap.length] :: yes
	
				if @Debug?
					#h +: @Debug.outputTokenH({ #text, #token, #endsStatement })
					
			catch #err
			
				console.log('Internal compiler error')
				console.log(#err)
				console.log(@output[#index])
				
		@js :: @blankLinesAfterClosers(@js, #sourceMap, #protectedLines, #movableLines)

		if @Debug?
			@Debug.debugOutput({ #h, @js })
			
		<- { @js, @warnings, #sourceMap }
		
					
	<> cosmetics: blank lines (and comment lines marked movable) in front of a line of closing brackets move behind it
	<> (they separate the block from the next statement in the T source, but the block only closes when that statement arrives),
	<> moved comments take the indent of the line they end up in front of, blank lines lose their indentation, at most 2 follow each other
	<> #sourceMap (one entry per line, the last line has none) is reordered with the lines
	@blankLinesAfterClosers: (#js, #sourceMap, #protectedLines, #movableLines) ->

		#closerRegExp: new RegExp('^\s*([}\])]+[,;]?\s*)+$') <> raw string: single backslashes
		#lines: #js.split("\n")
		#maps: [each #sourceMap, []]
		#outLines: []
		#outMaps: []
		#pending: [] <> { line, map, blank }
		#blanks: 0

		#flush: (#indent) ->
			each #pending as #p
				#outLines.push(if #p.blank then '' else #indent + #p.line.trimStart())
				#outMaps.push(#p.map)
			#pending :: []
			#blanks :: 0

		each #lines as #line[#row]

			switch

				when #protectedLines[#row]
					#flush(#line.match(new RegExp('^\s*'))[0])
					#outLines.push(#line)
					#outMaps.push(#maps[#row])

				when #line.trim() = ''
					if #blanks < 2
						#pending.push({ #line, map: #maps[#row], blank: yes })
					#blanks +: 1

				when #movableLines[#row]
					#pending.push({ #line, map: #maps[#row], blank: no })
					#blanks :: 0

				when #closerRegExp.test(#line)
					#outLines.push(#line)
					#outMaps.push(#maps[#row])

				else
					#flush(#line.match(new RegExp('^\s*'))[0])
					#outLines.push(#line)
					#outMaps.push(#maps[#row])

		#flush('')
		#outMaps.pop()

		#sourceMap.length :: 0
		#sourceMap.push(each #outMaps)

		<- #outLines.join("\n")


	@warning: (#message, { #row, #col }) ->
	
		#warning: @error(#message, { #row, #col, warning: yes })
		@warnings.push(#warning)
			
			
	@error: (#message, { #row, #col, #warning ? no }) ->

		#type: (if #warning then 'warning' else 'error')
	
		#row ?: (@Parser.token?.row ? @Tokenizer.row)
		#col ?: (@Parser.token?.col ? @Tokenizer.col)

		#errorContext: { type: 'file' }
		
		if @Parser.context?
			each @Parser.context as #context
				if #context.type not in ['bracket']
					#errorContext :: #context
					break

		#text: "In <<#errorContext.type>>: <<#message>>"
		#err: { "<<#type>>": { message: #text, row: (#row-1), col: (#col-1) } }
		
		if #warning

			if @Debug?
				log(#err[#type])
			
			<- #err

		else

			if @Debug? & @Parser.context?

				log('--- context ---')
				log(@Parser.context)

				if @Parser.leftContext?
					log('--- leftContext ---')
					log(@Parser.leftContext)
		
			throw (if @Debug? then #err[#type] else #err)
			
			
	@setGlobals: (#globals) ->
	
		@globals :: [each #globals, @refVarName]
	
	
