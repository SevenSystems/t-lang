module Objects

	<> Object literals use curly braces with key-value pairs
	@person: { name: 'Alice', age: 25, country: 'Ireland' }
	
	<> Multi-line objects don't need commas between properties and can omit the curly braces
	@user:
		name: 'Bob'
		email: 'bob@example.com'
		active: yes <> `yes` is `true` in T
		banned: no <> `no` is `false` in T

	
	<> Accessing properties with dot notation or brackets
	@getName: -> @user.name

	@getProperty: (#key) -> @user[#key]

	
	@createPerson: (#name, #age) ->

		#country: 'Unknown'

		<> Shorthand for { name: #name, age: #age, country: #country }
		<- { #name, #age, #country }
	
	<> Nested objects
	@company:

		name: 'Acme Corp'

		address:
			street: '123 Main St'
			city: 'Dublin'

		employees: 50
	
	<> The `each` spread operator merges objects
	@defaults: { theme: 'dark', language: 'en' }
	@userPrefs: { language: 'de', fontSize: 14 }
	
	@mergePrefs: -> {
		each @defaults
		each @userPrefs <> Later properties override earlier ones
	}
	
	do @init: ->

		alert("User name: <<@getName()>>")
		alert("User email: <<@getProperty('email')>>")
		
		#newPerson: @createPerson('Charlie', 30)
		alert("Created: <<#newPerson.name>>, age <<#newPerson.age>>")
		
		#merged: @mergePrefs()
		alert("Merged language: <<#merged.language>>") <> 'de' (userPrefs wins)
		
		<> object literals can have dynamic key names using string interpolation
		#dynamicKey: 'foo'

		#objectWithDynamicKey:
			"<<#dynamicKey>>": 'bar'
			
		alert("Property '<<#dynamicKey>>' is: <<#objectWithDynamicKey.foo>>")
		
		<> T objects are pure dictionaries; no prototype pollution footguns!
		alert("Look, .toString is <<#objectWithDynamicKey.toString>>!")
		
		
		