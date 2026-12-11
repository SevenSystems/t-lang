<> T rigorously separates assignment from declaration.

module Assignment

	@count: 1

	do @example: ->

		#name: 'Alice' <> Declares `#name` with initial value
		
		<> The `::` operator assigns a new value to an existing variable or property.
		#name :: 'Bob' <> Changes `#name` to 'Bob'
		@count :: 5 <> Changes module variable `@count` to 5
		
		<> Compound assignment operators use a single `:`.
		@count +: 1 <> Adds 1 to `@count`
		@count -: 2 <> Subtracts 2
		@count *: 3 <> Multiplies by 3
		
		#message: 'Hello'
		#message +: ' World' <> Concatenates strings (now 'Hello World')
		
		<> The `?:` operator only assigns if the variable is currently `none` (equivalent to JavaScript's `null`) or `undefined`.
		#optional: none
		#optional ?: 'default' <> Assigns 'default'
		#optional ?: 'ignored' <> Does nothing, `#optional` is already set
		
		alert("Count: <<@count>>, Message: <<#message>>, Optional: <<#optional>>")
		
		