module Operators

	<> Logical operators - IMPORTANT: Different from most languages!
	@checkAccess: (#isAdmin, #isActive) ->

		<> Use & for AND, | for OR
		if #isAdmin & #isActive
			alert('Full access')
		else if #isAdmin | #isActive
			alert('Partial access')
		else if not #isActive
			alert('Account disabled')
	
	<> Mathematical operators
	@calculate: ->

		alert("Addition: <<5 + 3>>")
		alert("Subtraction: <<10 - 4>>")
		alert("Multiplication: <<6 * 7>>")
		alert("Division: <<20 / 4>>")
		alert("Modulo: <<17 % 5>>")
		
		<> Power and root operators provide symmetrical exponential operations
		alert("5 cubed: <<5**3>>") <> 125
		alert("Cube root of 27: <<27//3>>") <> 3
		
		<>
		
		#powerCurve: #rootCurve: ''

		each [0.. <1] by 0.2 as #x
			#powerCurve +: "<<(#x**2.2).toFixed(2)[1..]>> "
			#rootCurve +: "<<(#x//2.2).toFixed(2)[1..]>> "

		alert("Power curve (accelerating): <<#powerCurve>>")
		alert("Root curve (decelerating): <<#rootCurve>>")

	<> Bitwise operators use 'bit' prefix
	@bitwiseOps: ->

		#flags: 0b1010
		
		alert("Bitwise AND: <<#flags bit& 0b0011>>")
		alert("Bitwise OR: <<#flags bit| 0b0101>>")
		alert("Bitwise XOR: <<#flags bit^ 0b1111>>")
		alert("Left shift: <<#flags bit< 2>>")
		alert("Right shift: <<#flags bit> 1>>")
	
	do @init: ->

		@checkAccess(yes, yes)
		@calculate()
		@bitwiseOps()
		