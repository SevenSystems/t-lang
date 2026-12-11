<> T's interpolation goes far beyond inserting values: an interpolation can contain a whole block of code, making HTML templates possible without any template language.

module AdvancedStrings

	@menu: [
		{ name: 'Tea', price: 3 }
		{ name: 'Cake', price: 4.5 }
		{ name: 'Scone', price: 2.8, soldOut: yes }
	]


	<> Triple-quoted strings can span multiple lines. Indentation is kept exactly as written.
	@card: (#title) -> """
		<div class="card">
			<h1><<#title>></h1>
		</div>
	"""


	<> Interpolations can be nested: strings inside an interpolation can have interpolations of their own
	@priceH: (#item) -> "<span><<if #item.soldOut then "<s><<#item.price>></s>" else #item.price>></span>"


	<> A multi-line interpolation normally MUST include a `<-` so the compiler knows what value is returned, EXCEPT if it's a single expression (here: an `if` used as a value)
	@status: (#open) -> """
		<p>
			<<
				if #open
					'We are open!'
				else
					'Closed, sorry.'
			>>
		</p>
	"""


	<> Here, `<-` explicitly returns the text to insert.
	<> This is the more common pattern: build HTML in a variable, then return it with `<-` at the end.
	@menuH: -> """
		<ul>
			<<
				#h: ''

				each @menu as #item when not #item.soldOut
					#h +: "<li><<#item.name>>: <<@priceH(#item)>></li>"

				<- #h
			>>
		</ul>
	"""


	<> IMPORTANT: once a block contains `<-`, every code path has to return a value. A path without `<-` inserts the text 'undefined'.
	@careful: (#items) -> "Items: <<
		if #items.length = 0
			<- 'none'

		<- #items.join(', ')
	>>"


	<> `<>` inside a double-quoted string interpolates the rest of the line. Handy for one call per line in templates.
	@page: -> """
		<body>
			<> @card('Menu')
			<> @menuH()
			<> @status(yes)
		</body>
	"""


	<> Comments inside strings! An interpolation containing only a comment doesn't insert anything
	@commented: -> """
		<p>Visible</p>
		<< << TODO: add the footer here >> >>
	"""


	<> `\<<` and `\>>` produce literal angle brackets in double-quoted strings. Single-quoted strings don't interpolate anyway.
	@literal: -> "Shift operators: \<< and \>>, also fine: " + '<<raw>>'


	<> `await` works in single-line interpolations of async functions, but not inside multi-line interpolation blocks.
	<> So: await first, then use the result in the block.
	@greeting: ~>

		#name: await @fetchName()
		<~ "Hello <<#name>>, today is <<await @fetchDay()>>"

	@fetchName: ~> <~ 'Ann'
	@fetchDay: ~> <~ 'Tuesday'


	do @init: ~>

		alert(@page())
		alert(@careful([]))
		alert(@careful(['tea', 'cake']))
		alert(@commented())
		alert(@literal())
		alert(await @greeting())
