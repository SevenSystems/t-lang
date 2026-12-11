<> The `do` keyword creates three types of blocks: simple scope isolation, immediately-invoked functions, and background tasks.

module Do


	<> Simple `do` block: creates new scope without function overhead
	@organizeLargeFunction: ->
	
		do <> Initialize UI
			#message: 'Initializing UI...'
			alert(#message)
		
		do <> Initialize Audio
			#message: 'Initializing Audio...'
			alert(#message)
		
		<> Both #message variables are isolated from each other


	<> `do ->`: Immediately-invoked function expression (IIFE)
	@complexInitialization: ->
	
		#result: do ->
			#temp: 42
			#calculated: #temp * 2
			<- #calculated
		
		alert("@complexInitialization result: <<#result>>")


	<> `do (#var) ->`: Capture variables in closures
	@captureInLoop: ->
	
		#counter: 0
		
		loop

			if #counter >= 3
				break
			
			#counter +: 1
			
			do (#counter) ->  <> Captures current value!
				setTimeout(->
					alert("Counter was: <<#counter>>")
				, #counter * 1000)


	<> Complex multi-statement blocks in contexts that can only take a single expression
	@complexSwitch: (#type) ->
	
		#result: switch #type

			when 'simple' then 'simple result'
		
			when 'complex'

				do ->

					#string: ''
					
					each [1..3] as #num
						#string +: #num
					
					<- #string
			
			else 'unknown'
		
		alert("@complexSwitch result: <<#result>>")


	<> `do ~>`: Background task (fire-and-forget async)
	@startBackground: ->
	
		do ~> <> Runs in background, doesn't block
			~ @sleep(2)
			alert('Background task completed!')
		
		alert('This runs immediately!')


	do @init: ->

		@organizeLargeFunction()
		@complexInitialization()
		@complexSwitch('complex')
		@captureInLoop()
		@startBackground()


	@sleep: (#seconds) ~>
		setTimeout(->
			<~
		, #seconds * 1000)
		