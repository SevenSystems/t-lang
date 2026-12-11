<> Some elegant, some exemplary, some crazy stuff -- most of it from real code!

module CodeGolf

	<> strings spread into their characters
	@reverse: (#s) -> [each #s].reverse().join('')

	<> a single-line function returning a comparison needs brackets
	@isPalindrome: (#s) -> (#s = @reverse(#s))

	<> root operator: Pythagoras without Math.sqrt or a weird `**(1/2)`, or worse, `**0.5`
	@hypotenuse: (#a, #b) -> (#a**2 + #b**2)//2

	<> Natural Indexing: `-` from the end, `+` from the start
	@ends: (#items) -> [#items[+1], #items[-1]]

	<> chained comparison
	@isDigit: (#c) -> ('0' <= #c <= '9')

	<> `with` + `?:`: adding missing (nested) settings in a few lines
	@withDefaults: (#settings) ->

		with #settings

			.volume ?: 0.8
			.theme ?: 'dark'
			.payment ?: {}

			with .payment
				.paid ?: no

		<- #settings

	<> `setTimeout`, but elegant and with two calling conventions: with a callback it returns a cancelable timer, without it it returns a Promise that can be `await`ed
	@timer: (#seconds, #func) ->

		<- if #func?
			id: setTimeout(#func, #seconds * 1000)
			cancel: -> clearTimeout(this.id)
		else
			async ->
				setTimeout(->
					async <-
				, #seconds * 1000)

	<> async `sleep` in one line: `~>` is an async function, `-><~` a callback that resolves it 🏌️
	@sleep: (#seconds) ~> setTimeout(-><~, #seconds * 1000)

	<> country code to flag emoji: each letter moves to its "regional indicator" symbol, 127397 code points up. With fallback! 😃
	@flag: (#code) -> "<<if #code? then #code.replace(new RegExp('.', 'g'), (#c) -> String.fromCodePoint(#c.charCodeAt(0) + 127397)) else '🤡'>>"

	<> photo tags from a file name like `IMG_1234_#beach_#sunset.jpg`
	@tags: (#name) -> #name.split('#')[1..].map((#token) -> #token.split('.')[0].replaceAll('_', '')).filter((#tag) -> (#tag not in ['bad', 'evil', ''])).join(', ')

	<> write a value at a dotted path like `audio.output.volume`, converted by type
	<> `[..< -1]` are the parents, `[-1]` is the key, the `switch` result is the value
	@set: (#object, #path, #type, #value) ->

		#keys: #path.split('.')

		each #keys[..< -1] as #key
			#object :: #object[#key]

		#object[#keys[-1]] :: switch #type
			when 'bool' then (#value >= 0.5)
			when 'percent' then #value / 100
			else #value

	<> check membership in two lists at once
	@before: ['√', 'sin', 'cos']
	@after: ['²', '³', '!']
	@isFunction: (#key) -> (#key in [each @before, each @after])

	<> the function name itself is interpolated
	@confirmDeleteShop: (#id) -> "Delete shop <<#id>>?"
	@confirmDeleteProduct: (#id) -> "Delete product <<#id>>?"
	@confirmDelete: (#mode, #id) -> @["confirmDelete<<if #mode = 'shops' then 'Shop' else 'Product'>>"](#id)

	<> from the T compiler itself: `+` or `-` doubled into `i++` or `i--`, with a comment inside the interpolation
	@step: (#dir) -> "i<< #dir.repeat(2) <<🏌️>> >>"


	<> `each` spreads an array into function arguments
	@max: (#numbers) -> Math.max(each #numbers)

	<> ...or into a new array: deduplicate via Set
	@unique: (#items) -> [each new Set(#items)]


	do @init: ~>

		alert(@isPalindrome('racecar')) <> true
		alert(@hypotenuse(3, 4)) <> 5
		alert(@ends(['first', 'middle', 'last'])) <> first,last
		alert(@isDigit('7')) <> true
		alert(JSON.stringify(@withDefaults({ volume: 0.5 }))) <> {"volume":0.5,"theme":"dark","payment":{"paid":false}}

		#testTimer: @timer(0.5, -> alert('callback'))
		#testTimer.cancel()

		~ @timer(0.5)
		alert('half a second later')

		~ @sleep(0.5)
		alert('and another half second')

		#button: new EventTarget()
		@timer(0.5, -> #button.dispatchEvent(new Event('click')))

		<> wait for a one-time event in place: a Promise that the event handler resolves
		await do -> async ->
			#button.addEventListener('click', ->
				async <-
			)

		alert('clicked')

		alert(@flag('IE') + @flag('PT') + @flag()) <> 🇮🇪🇵🇹🤡
		alert(@tags('IMG_1234_#beach_#sunset_#bad_#evil.jpg')) <> beach, sunset

		#settings: { audio: { output: { volume: 1 } } }
		@set(#settings, 'audio.output.volume', 'percent', 80)
		alert(JSON.stringify(#settings)) <> {"audio":{"output":{"volume":0.8}}}

		alert(@isFunction('sin')) <> true
		alert(@confirmDelete('shops', 7)) <> delete shop 7?
		alert(@step('+')) <> i++

		alert(@max([3, 9, 2])) <> 9
		alert(@unique([1, 1, 2, 3, 3])) <> 1,2,3
