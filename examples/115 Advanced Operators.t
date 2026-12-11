<> Membership tests, the `?` family for optional values, chained comparisons.

module AdvancedOperators

	@user:
		name: 'Ann'
		address: none
		roles: ['admin', 'dev']
		greet: -> 'Hi!'


	<> `in` and `not in` test membership in arrays, substrings in strings
	@membership: ->

		if 'admin' in @user.roles
			alert('Ann is an admin')

		if 'root' not in @user.roles
			alert('...but not root')

		if 'nn' in @user.name
			alert("'nn' is part of 'Ann'")

		<> To check whether an object has a value for a key, use the existential operator instead (see below)
		if @user.roles?
			alert('Ann has roles')


	<> The existential operator `?` (directly after a value, no space) tests for "not `none` and not `undefined`"
	@existence: ->

		alert(@user.name?) <> true
		alert(@user.address?) <> false (it's `none`)
		alert(@user.phone?) <> false (it doesn't exist)


	<> `?.`, `?(` and `?[` stop and return `undefined` when the left side is missing
	@optionalChaining: ->

		alert(@user.address?.city) <> undefined instead of an error
		alert(@user.greet?()) <> 'Hi!' (call only if it exists)
		alert(@user.farewell?()) <> undefined
		alert(@user.roles?[0]) <> 'admin'


	<> With spaces around it, ` ? ` is the fallback operator (JavaScript's `??`): the right side is used only if the left side is `none` or `undefined`
	@fallback: ->

		alert(@user.address?.city ? 'nowhere') <> 'nowhere'

		<> Unlike `|`, falsy values like 0 and '' are kept!
		alert(0 ? 5) <> 0
		alert(0 | 5) <> 5

		<> The same symbol provides default values for function arguments, see chapter 050
		<> The assigning version `?:` was covered in the "Assignment" chapter


	<> Comparisons can be chained; each value in the middle is evaluated only once
	@chained: (#n) ->

		if 1 <= #n <= 10
			alert("<<#n>> is between 1 and 10")

		#a: #b: #c: 3

		<> Works with any comparison operator, including `=`
		if #a = #b = #c
			alert('All three are equal')

		alert([1 < #n < 10, #n > 100]) <> 'true,false' for #n = 5


	<> `typeof`, `instanceof`, `new` and `delete` work just like in JavaScript
	@javaScriptOperators: ->

		#roles: @user.roles

		alert(typeof @user.name) <> 'string'
		alert(#roles instanceof Array) <> true

		#copy: { each @user }
		delete #copy.address
		alert(#copy.address?) <> false

		#today: new Date()
		alert(#today.getFullYear())


	do @init: ->

		@membership()
		@existence()
		@optionalChaining()
		@fallback()
		@chained(5)
		@javaScriptOperators()
