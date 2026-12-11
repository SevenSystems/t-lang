<> The `with` statement creates a block where an object's (or expression's) properties can be easily accessed using the `.` shorthand.

module With

	@config:

		theme: 'dark'
		fontSize: 14

		nested:
			enabled: yes
			level: 3

	
	<> with blocks provide shorthand for property access
	@updateConfig: ->
	
		with @config

			.theme :: 'light'
			.fontSize :: 16

			alert("Theme is now <<.theme>>")

	
	<> with does NOT create a new block scope. This enables easy declaration of #variables depending on object property values.
	@checkScope: ->
	
		with @config
			#fontSize: .fontSize
			.theme :: 'blue'
		
		alert("Font size is: <<#fontSize>>") <> Works!

	
	<> Nested with blocks
	@updateNested: ->
	
		with @config

			.theme :: 'dark'
			
			with .nested
				.enabled :: no
				.level :: 5

	
	<> with works with expressions
	@safeUpdate: ->
	
		with (@config ? {})
			.theme :: 'blue'

	
	<> Use in conditions
	@checkConfig: ->
	
		with @config
			if .theme = 'blue' & .fontSize > 15
				alert('Blue theme with large font')

	
	do @init: ->

		@updateConfig()
		@checkScope()
		@updateNested()
		@safeUpdate()
		@checkConfig()
		