# Bad Education · Dirección y reglas

[Guion definitivo EN / ES](script.md) · [45 preguntas EN / ES](questions.md) · [Arte](art/overview.jpg)

Novela visual satírica de terror en pixel art 2D para escritorio y móvil. Andrin vuelve por
su cuaderno antes del último autobús y encuentra una advertencia escrita por él mismo.
El profesor Rudolf Steiner es una caricatura de ficción. Los diálogos son inventados.
Las escenas se cuentan con ilustraciones fijas, sonido y texto, sin combate en tiempo real.

## Idiomas

Ofrecer **English** y **Español** antes del menú. Recordar la selección. Se puede cambiar
en Opciones, incluso en pausa. Conservar el ID de la línea, los contadores, la pregunta,
el orden y la selección de respuestas. Si se está mostrando una corrección, traducirla
sin volver a evaluar la respuesta. Traducir subtítulos, notas, preguntas y resultados.
Los nombres, el título BAD EDUCATION y la F de la ilustración se mantienen. En español,
Andrin trata a Steiner de usted incluso cuando lo llama Rudolf; Steiner tutea a Andrin.

## Flujo

1. Idioma → aviso → título → menú → pasillo (01) → aula (02) → reglas (03).
2. Inicializar cinco corazones por personaje, cero aciertos y cero fallos. Cada pregunta
   tiene cuatro opciones. Una sola respuesta por turno, sin temporizador.
3. Sortear la materia inicial en cada partida y rotar Matemáticas → Física → Química → Matemáticas.
   Así las tres materias pueden aparecer en cualquiera de los niveles. Elegir sin repetir del nivel 1 en las preguntas
   1–2, nivel 2 en 3–4 y nivel 3 en 5–9. Los IDs de materia son M, P y C en ambos idiomas.
4. Acierto: restar un corazón a Steiner, incrementar aciertos y racha, emitir `Q.OK`
   y reproducir `A{aciertos}`. Fallo: restar un corazón a Andrin, incrementar fallos,
   poner la racha actual a cero, emitir `Q.NO`, reproducir `F{fallos}` y mostrar la
   respuesta correcta con explicación. La explicación del quinto fallo precede a la derrota.
5. Si ambos conservan vida, volver al aula. Los interludios ya están en A2, A4, F2 y F4.
   Las viñetas son independientes de la materia. Mientras nadie haya llegado a cinco,
   conservar los dos contadores aunque cambie la racha. Aclarar con la luz del aula que
   termina cada viñeta; volver al retrato base antes de la siguiente pregunta.
6. A5 → V → resultados; F5 → D → resultados. Nunca reproducir ambos finales. Entre 5 y 9
   preguntas por partida. La derrota vuelve al inicio solo en la ficción. Al volver a jugar,
   reiniciar contadores y preguntas; conservar idioma y preferencias.

Puntuación prevista: 100 puntos por acierto más bonos de vida y racha pendientes de balance.
`Scores` para la futura integración en el salón. Juego individual sin cuentas ni multijugador.

## Arte y montaje

26 fuentes en `art/reference/`. Los nombres de plano del guion omiten la extensión.
Conservar los originales. Preparar fondos a 320 × 180 y retratos a 96 × 96; probar una
paleta común de 16–24 colores antes de reducir en lote. Verificar los textos en móvil.

- Inicio: `title-screen`, menú a la derecha. Pasillo de noche `bg-corridor`, aula
  `bg-classroom` y amanecer `end-win`. El cuaderno visible en ambos pasillos es intencional.
- A1–A5: peluca, silla, péndulo, química, examen con F. Reservar los planos `-wide` de los
  dos primeros para encuadres alternativos. Ampliar la F al leer la nota.
- F1 y F2: montar las manos sobre el pupitre, libro de `props-ref` y papeles de la silla.
  F3–F5: sombra autónoma, Steiner a contraluz y apagón. Tras F4 la lámpara vuelve a encenderse
  al mostrar la explicación. Derrota: reutilizar el pupitre y el cuaderno con texto editable.
- Cambiar los puños azules de peluca, silla y apagón por los de `andrin-hands`.
  Andrin lleva sudadera blanca de tigres y vaqueros. Steiner lleva pajarita y bigote.
  Separar seis retratos por personaje; usar `steiner-expressions-alt` para sonrisa e ira.
- Extraer los dibujos de `classroom-ref` como decoración, comprobar las fórmulas visibles.
  Recortar `ui-kit` para marco, botones, iconos, cursor y flecha; `ui-hearts` para las vidas
  de 0 a 5, siempre enteras. No incrustar diálogos ni preguntas en imágenes.

## Implementación posterior

Repositorio independiente: `index.html`, `game.js`, `story.js`, `questions.js` y `assets/`.
No cargar arte del juego con el portal. Probar las dos rutas, cambiar de idioma a mitad
del turno y comprobar que la pausa y la reanudación no repitan una viñeta ni cobren otra vida.
