<> T has an extremely flexible and powerful `each` loop that covers almost all real-world use cases with a single construct.

module EachLoops

	@numbers: [10, 20, 30, 40, 50]
	@fruits: ['apple', 'banana', 'cherry']
	
	<> Basic array iteration
	@basicLoop: ->

		each @fruits as #fruit
			alert(#fruit) <> 'apple', 'banana', 'cherry'
	
	<> Track index with [#variable]
	@withIndex: ->

		each @numbers as #num[#index]
			alert("<<#index>>: <<#num>>") <> '0: 10', '1: 20', etc.
	
	<> Reverse iteration with [-] or [#variable-]
	@reverseLoop: ->

		each @fruits as #fruit[-]
			alert(#fruit) <> 'cherry', 'banana', 'apple'
		
		each @numbers as #num[#index-]
			alert("<<#index>>: <<#num>>") <> Counts down: 4, 3, 2, 1, 0
	
	<> Destructure array elements
	@people: [
		{ name: 'Alice', age: 25 }
		{ name: 'Bob', age: 30 }
	]
	
	@destructureLoop: ->

		each @people as { #name, #age }[#index]
			alert("<<#index>>: <<#name>> is <<#age>>")
	
	<> Filter with `when` clause
	@filterLoop: ->

		each @numbers as #num when #num > 25
			alert(#num) <> Only 30, 40, 50
	
	<> Object iteration - key and value
	@config: { theme: 'dark', fontSize: 14, language: 'en' }
	
	@objectLoop: ->

		each @config as #key:#value
			alert("<<#key>> = <<#value>>")
	
	<> Object iteration - just keys or just values
	@keysOnly: ->
		each @config as #key:
			alert("Key: <<#key>>")
	
	@valuesOnly: ->
		each @config as :#value
			alert("Value: <<#value>>")
	
	<> Iterate over ranges
	@rangeLoop: ->

		each [1..3] as #n
			alert(#n) <> 1, 2, 3
		
		each [3..1] as #n[-]
			alert(#n) <> 3, 2, 1

	<> Explicit `+` before index variable allows one-based Natural Indexing
	@withNaturalIndex: ->

		each @numbers as #num[+#index]
			alert("#<<#index>>: <<#num>>") <> '#1: 10', '#2: 20', etc.

	<> Step through ranges with `by`
	@stepLoop: ->

		each [0..10] by 2 as #even
			alert(#even) <> 0, 2, 4, 6, 8, 10
	
	do @init: ->
		@basicLoop()
		@withIndex()
		@reverseLoop()
		@destructureLoop()
		@filterLoop()
		@objectLoop()
		@keysOnly()
		@valuesOnly()
		@rangeLoop()
		@withNaturalIndex()
		@stepLoop()
		