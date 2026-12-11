<> T treats asynchronous operations as first-class language features with dedicated syntax for Promises and async/await patterns. This makes async code as clean as synchronous code.

module Async


	<> Declare async functions with `-> async ->`. These automatically return a Promise.
	@sleep: (#seconds) -> async ->
		setTimeout(->
			<> `async <-` resolves the nearest Promise, in this case the one returned by `@sleep`.
			async <-
		, #seconds * 1000)

	
	<> functions that contain `await` HAVE to be declared `-> async ->`
	@delayedGreeting: (#name, #delay) -> async ->
		await @sleep(#delay) <> The `await` keyword works like JavaScript's await
		async <- "Hello, <<#name>>!"
	

	@checkValue: (#value) -> async ->

		if #value < 0
			<> `async <-` resolves AND exits early!
			async <- 'Invalid'
		
		await @sleep(#value)
		async <- 'Valid'

	
	<> Early return without resolving
	@conditionalAsync: (#shouldProcess) -> async ->

		if not #shouldProcess
			<- <> Returns without resolving Promise!
		
		await @sleep(1)
		async <- 'Done'

	
	<><><> Shorthands <><><>
		
	<> `~>` for `-> async ->`
	@shorthandAsync: (#n) ~>
		<> `~` for `await`
		~ @sleep(#n)
		<> `<~` for `async <-`
		<~ "Waited <<#n>> seconds"
	

	do @init: ~>

		#greeting: await @delayedGreeting('World', 1)
		alert(#greeting)
		
		alert('The following check will take 2 seconds...')
		
		#result: await @checkValue(2)
		alert(#result)

		alert('The following check will take a second...')
		
		#short: await @shorthandAsync(1)
		alert(#short)
		
		