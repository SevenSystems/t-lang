<> Macros are replaced at compile-time, replacing the macro name and substituting the arguments.
<> Macro names must start with `!`, which also serves as a warning to the reader that a macro can modify its arguments and the surrounding code.
<> Macros are file-scoped and can be defined anywhere.
<> To share macros between files, put them in their own file and include it with `import 'Macros`.

<> A single-line macro without arguments
macro !now: Date.now()

<> Arguments are replaced with whatever is passed by the caller.
macro !square(x): ((x) * (x))

<> Brackets matter!
macro !badSquare(x): x * x

<> Macros can be multiline. This one modifies the variable passed as `v` (which a function couldn't do).
macro !clamp(v, min, max):

	if v < min
		v :: min
	else if v > max
		v :: max


module Macros

	@limits: ->

		#volume: 1.7

		!clamp(#volume, 0, 1) <> expands to the whole `if` block, assigning to #volume directly
		alert("Volume: <<#volume>>") <> 1

		#count: -3

		<> Omitted arguments become `undefined`. Here, there's no maximum (`#count > undefined` is always false).
		!clamp(#count, 0)
		alert("Count: <<#count>>") <> 0


	@brackets: ->

		alert(!square(1 + 2)) <> 9: ((1 + 2) * (1 + 2))
		alert(!badSquare(1 + 2)) <> 5: 1 + 2 * 1 + 2
		alert(10 / !square(5)) <> 0.4, thanks to the outer brackets in the definition


	<> Macros inherit whatever scope exists at the call site. This can be very handy for small, repetitive helpers.
	@readBytes: (#bytes) ->

		#pos: 0

		<> uses #pos from @readBytes, returns the current byte and advances
		macro !nextByte: #bytes[(#pos +: 1) - 1]

		#a: !nextByte
		#b: !nextByte

		alert("<<#a>>, <<#b>>, now at <<#pos>>") <> '10, 20, now at 2'


	@timing: ->

		#start: !now
		alert("Took <<!now - #start>> ms")


	do @init: ->

		@limits()
		@brackets()
		@readBytes([10, 20, 30])
		@timing()
