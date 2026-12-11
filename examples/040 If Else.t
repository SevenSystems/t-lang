module IfElse


	@checkNumber: (#num) ->
	
		<> T uses `=` for equality, `!=` for inequality
		if #num = 42
			alert('The answer!')
		else if #num > 100
			alert('Big number')
		else if #num < 10
			alert('Small number')
		<> chained comparisons
		else if 15 <= #num <= 18
			alert('Between 15 and 18, inclusive')
		else if #num != 20
			alert('Not 20')
		else
			alert('20!')

			
	@bigOrSmall: (#num) ->
	
		<> `if` expressions can return a single value
		#message: if #num > 100
			'big'
		else
			'small'
			
		alert("Number is <<#message>>!")
		
		
	@bigOrSmaller: (#num) ->
	
		<> `then` can be used when only a single statement, expression or value is required
		#message: if #num > 100 then 'big' else 'smaller'
		alert("Number is <<#message>>!")
		
		
	do @init: ->
	
		@checkNumber(42)
		@bigOrSmall(31337)
		@bigOrSmaller(1)
		
		
	
		
			
