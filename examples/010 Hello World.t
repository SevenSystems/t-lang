<> The `module` keyword declares a global, sealed object. It can be used as a namespace to contain all the functions, data, and state of each module of an application.

module HelloWorld

<> Everything below the `module` line belongs to the `HelloWorld` module, without extra indentation. One module per file.

<> The following declares the module variable `hello` and assigns a function to it.
<> T uses `:` consistently for all types of declarations (variables, object properties, macros, etc.).

@hello: -> <> Functions are created with the `->` symbol.

	alert('Hello World!') <> Indentation starts a new block, here the function body. Statements don't need to be terminated with semicolons.

<> Module functions prefixed by the `do` keyword will be called automatically on module load.
do @init: ->

	@hello()
	
