module Arrays

	<> Array literals use square brackets
	@numbers: [1, 2, 3, 4, 5]
	
	<> Multi-line arrays don't need commas between elements
	@fruits: [
		'apple'
		'banana'
		'cherry'
	]
	
	<> Arrays can contain mixed types
	@mixed: [
		42
		'hello'
		none
		[1, 2, 3]
	]
	
	<> Accessing elements - zero-indexed by default
	@first: -> @fruits[0] <> 'apple'
	@second: -> @fruits[1] <> 'banana'
	
	<> Explicit `-` at start of index indexes from the end (one-based)
	@last: -> @fruits[-1] <> 'cherry'
	@secondLast: -> @fruits[-2] <> 'banana'
	
	<> The `-` character itself determines direction, not the computed sign of the value!
	@fromEnd: (#i) -> @fruits[-#i] <> Unexpected result when `#i` is negative!
	
	<> Explicit `+` at start of index allows one-based Natural Indexing from the start
	@firstOneBased: -> @fruits[+1] <> 'apple' (compiles to @fruits[1-1])
	@secondOneBased: -> @fruits[+2] <> 'banana' (compiles to @fruits[2-1])
	
	do @init: ->

		<> The `each` spread operator combines arrays
		#combined: [
			each @numbers
			each @fruits
			'extra'
		]

		alert("First fruit: <<@first()>>")
		alert("Last fruit: <<@last()>>")
		alert("First (1-based): <<@firstOneBased()>>")
		alert("Combined length: <<#combined.length>>")
		