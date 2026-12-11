<> T's `switch` can be used both for flow control and getting a value based on conditions. It does not have "auto-fallthrough" like JavaScript's `switch` statement, so there are no `break` statements required.

module Switch

	@color: 'red'
	@score: 8

	
	<> Basic switch on a value
	@checkColor: ->

		switch @color
			when 'red' then alert('Stop!')
			when 'yellow' then alert('Slow down')
			when 'green' then alert('Go!')
			else alert('Unknown color')

	
	<> Multiple values in one case
	@checkScore: ->

		switch @score
			when 0, 1, 2 then alert('Very low')
			when 3, 4, 5 then alert('Low')
			else alert('High')

	
	<> Switch can return values
	@getGrade: (#score) ->

		#grade: switch #score
			<> when returning values, each `then` clause (or multi-line block) can only contain a single expression
			when 10, 9, 8 then 'A'
			when  7, 6, 5 then 'B'
			when  4, 3, 2 then 'C'
			else 'F'
		
		alert("Grade: <<#grade>>")

	
	<> Multi-line cases
	@processStatus: (#status) ->

		switch #status

			when 'pending'
				alert('Processing...')
				<- 'wait'
			
			when 'complete'
				alert('Done!')
				<- 'success'
			
			else
				alert('Unknown status')
				<- 'error'

	
	<> Bare switch with explicit conditions
	@checkConditions: (#temperature, #humidity) ->

		#weather: switch
			when #temperature > 30 & #humidity > 70 then 'Hot and humid'
			when #temperature > 30 then 'Hot and dry'
			when #temperature < 10 then 'Cold'
			else 'Moderate'
		
		alert(#weather)

	
	<> Complex switch expression
	@calculate: (#operation, #a, #b) ->

		#result: switch #operation

			when 'add' then #a + #b
			when 'subtract' then #a - #b
			when 'multiply' then #a * #b

			when 'divide'
				if #b = 0
					none
				else
					#a / #b

			else none
		
		alert("Result: <<#result>>")

	
	do @init: ->

		@checkColor()
		@checkScore()
		@getGrade(8)

		#status: @processStatus('complete')
		alert("Status returned: <<#status>>")

		@checkConditions(32, 75)
		@calculate('add', 5, 3)
		
		
		
		