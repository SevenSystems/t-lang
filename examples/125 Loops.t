<> For cases that can't be easily handled with the `each` loop, T provides traditional `while` and `loop` constructs for custom iteration.

module Loops


	<> `while`: Runs while condition is true
	@countToThree: ->
	
		#counter: 1
		
		while #counter <= 3
			alert(#counter)
			#counter +: 1

	
	<> `loop`: Infinite loop with explicit break
	@processUntilDone: ->
	
		#items: ['one', 'two', 'three']
		#index: 1
		
		loop

			if #index > #items.length
				break
			
			alert(#items[+#index])
			#index +: 1

	
	<> `loop` with `skip` (skips the rest of the loop, equivalent to JS `continue`)
	@processEvenOnly: ->
	
		#counter: 0
		
		loop

			#counter +: 1
			
			if #counter bit& 1  <> Odd number
				skip

			if #counter > 6
				break
			
			alert("Even: <<#counter>>")

	
	do @init: ->
	
		@countToThree()
		@processUntilDone()
		@processEvenOnly()
		