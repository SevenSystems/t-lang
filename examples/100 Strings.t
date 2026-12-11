<> This is a basic overview of strings in T. More advanced examples in a later chapter.

module Strings

	<> Single-quoted strings are completely raw and do not support escape sequences, interpolation or newlines
	@raw: 'C:\Users\path\to\file.txt' <> Backslashes are literal
	@symbol: 'enum-value' <> Perfect for symbolic strings

	<> Perfect for regular expressions (T has no regex literals)
	@emailPattern: new RegExp('[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}', 'i')
	@phonePattern: new RegExp('^\d{3}-\d{3}-\d{4}$')
	
	<> Double-quoted strings support escape sequences
	@escaped: "Line one\nLine two\tTabbed\nShe said \"hello\""
	
	<> Simple interpolation with << >>
	@greet: (#name) ->
		alert("Hello, <<#name>>!")
	
	<> Expressions inside interpolation
	@calculate: (#a, #b) ->
		alert("<<#a>> + <<#b>> = <<#a + #b>>")
	
	<> Conditional expressions in interpolation
	@status: (#online) ->
		alert("Status: <<if #online then 'Online' else 'Offline'>>")
	
	<> Triple-quoted strings can contain newlines
	@multiline: '''
		This is a raw multi-line string.
		Backslashes are literal: \n \t
	'''
	
	<> Triple-quoted double strings support newlines AND interpolation
	@template: (#title, #count) -> """
		<div class="header">
			<h1><<#title>></h1>
			<span>Items: <<#count>></span>
		</div>
	"""
	
	@format: (#value) -> #value.toUpperCase()
	
	<> Function calls in interpolation
	@display: (#text) -> alert("Formatted: <<@format(#text)>>")
	

	do @init: ->
	
		alert(@raw)
		@greet('World')
		@calculate(2, 3)
		@status(yes)
		alert(@multiline)
		alert(@template('Dashboard', 42))
		@display('hello')
		alert("Email valid: <<@emailPattern.test('user@example.com')>>")
		alert("Phone valid: <<@phonePattern.test('555-123-4567')>>")
		