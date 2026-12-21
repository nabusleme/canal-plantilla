# Lecciones de las revisiones de Gemini

Cada falla que encuentra `revisor_gemini.py` se arregla en el código y, además, se anota aquí como una
regla corta. Claude lee este archivo cada vez que escribe un guion o arma las tomas 3D, también en los
videos automáticos de GitHub, así que una falla no se repite.

Formato: una línea por lección, con la fecha y el video donde apareció. Solo reglas concretas y
verificables; nada copiado tal cual del informe de Gemini.

## Tomas 3D

- (2026-12-13, Torre Eiffel 6/10) Nunca ilustrar un dato con OTRA construcción "parecida": hablando de la Torre Eiffel no va el puente Golden Gate ni el Big Ben. Si el guion no nombra una estructura del catálogo, usar otra escena (laboratorio, mesa, pueblo con letrero). Ahora también lo corrige el código (`ajustar_estructuras`).
- (2026-12-13, Torre Eiffel 6/10) En la despedida, el letrero del personaje ya dice "¡SÍGUEME!": no repetir ese texto en otro lado. El subtítulo se apaga solo en esa toma.

- (2026-12-13, Torre Eiffel v2 9/10) Dos tomas seguidas en la misma escena con el personaje en otra pose se ven como un salto brusco de edición. En especial, la toma antes de la despedida no va en el pueblo; el código la pasa al laboratorio (`evitar_salto_final`).
- (2026-12-13, Torre Eiffel v4 9/10) En la despedida el personaje salta: la cámara no puede acercarse tanto que el pompón se corte por arriba. Corregido en la cámara de `despide`.
- (2026-12-13, Torre Eiffel v5 8/10) Los objetos de la mesa van apoyados (acostados o sobre su base), nunca parados sobre una punta o un mango: se ven flotando. Corregida la lupa.
- (2026-12-13, Torre Eiffel v6) Lo mismo a mitad del video: NUNCA dos tomas seguidas en el pueblo. El código ahora lo corrige en todo el video (`evitar_salto_final`).
- (2026-12-13, Torre Eiffel v7 8/10) Contador + segundo rótulo amarillo: el rótulo bajaba hasta el gorro del personaje. Ahora va pegado al contador; si una toma ya tiene contador, que el texto2 sea corto.
- (2026-12-13, Torre Eiffel v8 7/10) Arreglado en el código, sin cambio para Claude: los contadores dicen "1 AÑO" (no "1 AÑOS") al pasar por 1, y los cambios de toma son cortes directos con zoom (el fundido mostraba a el personaje duplicado).
- (2026-12-13, revisión de encuadre con skills) Arreglado en el código: en la mesa la cámara mira más arriba (el contador ya no cae sobre el gorro) y el personaje no queda cortado en el borde; en las estructuras la cámara va más baja para que su cara no quede en la franja del subtítulo; en el laboratorio, la superficie y las estructuras el subtítulo se corre al lado contrario del personaje (`CARA_ABAJO`). Para Claude: en la mesa, máximo 3 objetos.
- (2026-12-13, Eiffel y trivia Marte con skills, 7/10) Arreglado en el código: las palabras de los rótulos entran sin agrandarse de más (se encimaban), el contador llega a su valor ~1 s antes del corte (quedaba en 19 con la voz diciendo "veinte") y el cartel TRIVIA sale antes del rótulo siguiente. Para Claude: en una toma con contador, que dure al menos 2,5 s.
- (2026-12-13, trivia Marte con skills 6/10) Arreglado en el código: los rótulos se arman en ~0,25 s (más lento, un cuadro a medio armar parecía texto cortado) y el número de la cuenta regresiva se ve completo en su tic.
- (2026-12-13, trivia Marte 8/10) Arreglado en el código: el letrero del pueblo brota del suelo más lento (se veía aparecer de golpe).
- (2026-12-13, Eiffel con skills 6/10) Arreglado en el código: el rótulo muestra todas sus palabras desde el primer cuadro (solo se escalona cómo se asientan); con palabras escalonadas Gemini lo veía "cortado" en 4 rótulos.
- (2026-12-13, trivia Marte 5/10, se repitió: ahora también lo corrige `ajustar_otro_planeta`) Marte NO va en "paisaje" con desierto (las pirámides son de la Tierra) ni en el pueblo: para Marte usar "superficie", "espacio" u "orbita".
- (2026-12-13, Eiffel con skills 8/10, se repitió pese al arreglo) Arreglado en el código: el letrero del pueblo ya está parado cuando empieza la toma; no aparece después.
- (2026-12-13, trivia Marte v2 8/10) Arreglado en el código: el cartel TRIVIA se va antes del corte a la primera toma de la explicación (quedaba encima de su rótulo).
- (2026-12-13, trivia Marte v2 8/10) Arreglado en el código: "¡PIENSA!" muestra todas sus letras desde el inicio, y en la despedida el letrero va más a la derecha (la mano del personaje tapaba el "¡S").

- (2026-12-14, "¿Qué pasa si la Luna desaparece?" 9/10) Un contador aparecía 5 s antes de que la voz dijera el número ("23 grados"). Ahora el número llega cuando la voz lo dice (si lo dice con cifras), y un símbolo (°, %) va pegado al número.

- (2026-12-14, "ciudad sin humanos" 6/10) La "superficie" (suelo de Venus con OESTE/ESTE) salió para "avenidas vacías" y "ciudad bosque", y el puente para "las pisadas del Apolo". La superficie va SOLO si se habla de otro planeta; una estructura solo si su frase la nombra (o si es la protagonista del guion). Ahora lo revisa el código frase por frase.

## Fondos realistas
- (2026-12-14, ciudad sin humanos, estilo mixto 9/10) La voz dijo "zorros, ciervos y aves" y la imagen solo tenía un zorro y un ciervo: si la frase nombra varias cosas, la imagen las muestra todas.
- (2026-12-14, túnel que atraviesa la Tierra, 8/10) La caída era por un pozo VERTICAL y dos imágenes mostraban un túnel horizontal, como una alcantarilla. Mantén la física del escenario en todas las imágenes: si se cae hacia abajo, se ve mirando hacia abajo o en corte vertical. Y los objetos reales con su tamaño real (el pozo de Kola mide 23 cm de ancho, no es un túnel).
- (2026-12-20, vikingo en tu cocina) La voz dijo que los vikingos no usaban cascos con cuernos y dos imágenes los mostraron con cuernos: un prompt decía "horned-less helmet" y otro ilustraba el mito. La IA de imágenes dibuja todo lo que se nombra, aunque sea con "no" o "sin": describe solo lo que se ve, en positivo ("a rounded iron helmet"), y nunca muestres lo que la frase desmiente. Además, la IA agrega el estereotipo sola (4 vikingos más salieron con cuernos sin que el prompt los nombrara): cada imagen con ese personaje describe la versión correcta ("a bareheaded Viking with braided hair").
- (2026-12-20, estadísticas de 29 Shorts) Con una imagen por frase cada fondo duraba 4 a 5 s y la mitad del público deslizaba; los canales virales cambian de imagen cada 1 a 2 s. Cada frase lleva 2 o 3 imágenes distintas (planos diferentes de lo que dice), y la primera del video muestra lo más impactante del escenario, ya ocurriendo.

## Guion

- ~~(2026-12-13) Ninguna falla de guion todavía.~~
- (2026-12-13, trivia Marte 8/10 y v2) El texto en pantalla usa la MISMA palabra que dice la voz: si la voz dice "naranja", el rótulo no puede decir "NARANJO".
- (2026-12-13, estadísticas de 15 Shorts) Solo el 43–44 % de quienes ven el inicio se queda: más de la mitad desliza en el primer segundo y todos los videos se estancan en ~1.000 vistas. El titular de los primeros segundos (campo "titular") dice la MISMA idea y palabras de la primera frase de la voz, nunca una adivinanza ni el final adelantado (Torre Eiffel: la voz decía "debía desarmarse" y la pantalla "LA SALVÓ LA RADIO").
- (2026-12-20, estadísticas de 29 Shorts) Los dos videos que más retuvieron hablan de ti y de tu vida ("si dejaras de dormir", "tu ciudad sin humanos"; esta sumó 10 de los 50 suscriptores) y el más corto (mosquitos, 43 s) fue el que más se vio completo (66 %). Los temas de libro de ciencias (anillos en la Tierra, túnel por el planeta) se quedaron en 270-740 vistas. Preferir escenarios que te tocan, que pasan en un país latino o que son absurdos, y cerrar con una pregunta de dos opciones.
