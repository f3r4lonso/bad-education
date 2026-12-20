# Bad Education · Pizarra y escenas de respuesta

Diseño de segunda versión para revisar. Siguen vigentes [las reglas](../../design.md) y [los diálogos](../../script.md) salvo los cambios siguientes. Conservar las partidas de la primera versión con su banco y rotación originales hasta que terminen.

## Examen para 10 años

[Banco propuesto de 60 preguntas](../../questions-age10.md). Cada partida nueva sortea una materia inicial y rota por Matemáticas, Física, Química y Ciencias Naturales, sin repetir preguntas. Presentar cada materia al aparecer por primera vez. Para Naturales, Steiner dice «Natural Sciences. Observe before you answer.» / «Ciencias Naturales. Observa antes de responder». Los tres niveles durante las rondas 1–2, 3–4 y 5–9 corresponden a aplicar, relacionar y razonar, todos para 10 años. La corrección explica el método. Mostrar las opciones verbales en un solo idioma y conservar el índice al traducir.

## Decisión visual

El jugador eligió B, con Steiner a la derecha, visible mientras se piensa la respuesta. A, pizarra a todo el ancho, daba más espacio al texto pero hacía desaparecer al profesor. Con B se ve su reacción en el mismo encuadre en el que hizo la pregunta.

```text
 Andrin ♥♥♥♥♥         Pregunta 7         ♥♥♥♥♥ Steiner
 ┌─────────────────────────────────┐
 │ Física                          │     Steiner
 │ Un reloj se mueve a 0,8c...     │     con regla
 └─────────────────────────────────┘
 [ A   1,8 s           ] [ B   3 s             ]
 [ C   4 s             ] [ D   5 s             ]
```

Propuesta: pizarra verde con marco de madera a la izquierda (68 % del plano), tiza amarilla para la materia y marfil para el texto. Mantener pausa accesible. En vertical, permitir que crezca la pizarra y mostrar a Steiner de busto al costado del encabezado, dejando todo el ancho para leer debajo. Texto real, mínimo 16 px, símbolos matemáticos con fuente de respaldo, botones de al menos 44 px. Validar las 60 preguntas en ambos idiomas a 360 × 640 y 1280 × 720.

Steiner empieza sereno; tras dos aciertos frunce el ceño y tras cuatro pierde la compostura. Su actitud depende de los aciertos acumulados. Al corregir un fallo, mantener la pregunta y marcar la elección con una cruz y la correcta con una marca de verificación; mostrar también solución y explicación en el idioma activo.

## Dirección de escenas

Cada fallo tiene tres planos fijos asociados a las líneas existentes. Preparación, consecuencia y reacción. El efecto se oye al revelar el segundo plano; el corazón perdido se destaca una sola vez. No agregar clics, variar la puntuación ni descontar otra vida. Los subtítulos opcionales solo controlan el texto sonoro. Si se oculta una línea FX, conservar el plano y el sonido al entrar en la siguiente intervención, incluso al final de una viñeta. Una pausa o recarga no repite el efecto.

| Fallo | Preparación | Consecuencia | Reacción | Sonido |
|---|---|---|---|---|
| F1 | Manos en el pupitre | Regla y lápiz desplazado | Andrin retira la mano | Chasquido de madera y lápiz rodando |
| F2 | Andrin reconoce su letra en el libro abierto | El libro se cierra, saltan las hojas | Andrin cuenta sus vidas | Páginas, golpe grave y papel |
| F3 | Steiner quieto | Su sombra levanta la regla mientras él la mantiene baja | Mirada de Andrin hacia la pared | Zumbido, crujido y golpe fuera de campo |
| F4 | Steiner a contraluz | La lámpara se apaga | Último corazón en la oscuridad | Impacto seco, corte eléctrico, silencio |
| F5 | Bombilla y regla | Negro al sonar la campana | Nota sobre el pupitre tras la última explicación | Golpe y campanada larga |

En F2 el reconocimiento de la letra ocurre durante F2.02, antes del cierre; la reacción posterior es el gesto de Andrin contando las vidas. En F3 la sombra se revela en F3.06, el golpe se oye en F3.09. Mantener el tono sugerido de las ilustraciones existentes.

## Arte y sonido propuestos

Preparar **28 composiciones**: 3 actitudes de pizarra, 5 de introducción (cuaderno, puerta, llave, aparición y reglas), 10 de castigo (dos planos complementarios por fallo), 5 de preparación de los aciertos (mano, silla, esfera, gafas, lápiz rojo), 3 reacciones de Andrin y 2 cierres (nota y reloj). Contar como composición un encuadre con capas y foco propios. Usar las hojas entregadas y las viñetas existentes. Registrar las carencias reales antes de pedir ilustraciones externas. No gastar créditos ni publicar. Reservar el aula vacía para la entrada y volver a ella solo cuando la historia lo justifique.

Conservar la música actual y bajar su volumen durante los efectos. Diferenciar puerta, cerradura, tiza, silla, péndulo, laboratorio, campana y los cinco golpes. Los interruptores de música, efectos y subtítulos funcionan por separado. Sin descargas de terceros en ejecución.

## Criterios de aceptación

- En pregunta y corrección se ve la pizarra; ningún personaje tapa texto u opciones. En las conversaciones se ve quién habla o el objeto al que se refiere.
- La consecuencia se entiende con sonido desactivado; ocultar subtítulos conserva los planos importantes. Comprobar especialmente F3.09 y F5.04 antes de la corrección.
- Verificar ambos finales, las 252 rutas del motor, cambio de idioma, pausa y reanudación. Conservar funcionamiento sin servidor.
- Decisiones abiertas al implementador: recortes, mezcla, fuentes locales y extracción de capas. Fuera de alcance: nuevas preguntas, combate en tiempo real, cambios del portal.
