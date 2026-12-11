module Functions


	<> Functions are declared with the `->` symbol
	@greet: (#name) ->

		alert("Hello, <<#name>>!")

	
	<> Default arguments use the `?` operator
	@greetWithDefault: (#name ? 'World') ->

		alert("Hello, <<#name>>!")

	
	<> Multiple arguments, some with defaults
	@introduce: (#firstName, #lastName ? 'Smith') ->

		alert("I'm <<#firstName>> <<#lastName>>")

	
	<> Single-line functions have implicit returns
	@add: (#a, #b) -> #a + #b

	
	<> Multi-line functions do NOT have implicit returns
	@addVerbose: (#a, #b) ->

		#result: #a + #b
		<- #result <> Explicit return with `<-`

	
	<> Named arguments (implemented as destructured objects)
	@createUser: ({ #name, #age ? 18, #country ? 'Unknown' }) ->

		alert("User: <<#name>>, <<#age>> years old, from <<#country>>")

	
	@createUserFromVariables: ->
	
		#name: 'Alice'
		#age: 25
		#country: 'Ireland'

		@createUser({ #name, #age, #country })
		@createUser({ #name }) <> Uses defaults for age and country
	
	do @init: ->

		@greet('T')
		@greetWithDefault()
		@introduce('Jane')
		alert("2 + 3 = <<@add(2, 3)>>")
		#sum: @addVerbose(5, 7)
		alert("5 + 7 = <<#sum>>")
		@createUserFromVariables()
		