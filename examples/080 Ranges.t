module Ranges

	@numbers: [10, 20, 30, 40, 50, 60, 70, 80, 90]
	
	<> Ranges provide shorthand for array slicing
	@sliceExamples: ->
	
		<> Inclusive range [start..end] - includes both endpoints
		alert(@numbers[2..5]) <> [30, 40, 50, 60]
		
		<> Exclusive range [start..<end] - excludes end
		alert(@numbers[2..<5]) <> [30, 40, 50]
		
		<> From start to end
		alert(@numbers[3..]) <> [40, 50, 60, 70, 80, 90]
		
		<> From beginning to index
		alert(@numbers[..3]) <> [10, 20, 30, 40]
		
		<> From beginning, exclusive
		alert(@numbers[..<3]) <> [10, 20, 30]
		
		<> Negative indices count from end (one-based)
		alert(@numbers[-3..]) <> [70, 80, 90]
		alert(@numbers[..-2]) <> [10, 20, 30, 40, 50, 60, 70, 80]
		alert(@numbers[-5..-2]) <> [50, 60, 70, 80]
	
		<> Explicit `+` at start or end of range allows one-based Natural Indexing from the start
		alert(@numbers[+1..+3]) <> First three: [10, 20, 30]
		alert(@numbers[+3..]) <> From third to end: [30, 40, 50, 60, 70, 80, 90]	

	<> Ranges can also generate sequences in each loops (covered later)
	@countUp: ->
		each [1..5] as #n
			alert(#n) <> 1, 2, 3, 4, 5
	
	do @init: ->
		@sliceExamples()
		@countUp()
		