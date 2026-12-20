# Bad Education · Tiempo, tiza, cámara y arte propio

Diseño de la tercera versión. Parte de [la pizarra](2026-12-20-pizarra-design.md), las [reglas](../../design.md) y el [guion](../../script.md). Pedido del jugador tras probar la V2: «está mucho mejor», pero falta arte propio en cada interacción, la tiza debe parecer tiza, hacen falta dibujos en las preguntas, un límite de dos minutos con música que aumente la desesperación y golpes con más cámara.

## Objetivo y no objetivos

Objetivo: un MVP publicado en TestGame y, después, una versión con presión de tiempo y arte original en cada escena.
No objetivos: preguntas nuevas, multijugador, puntuaciones compartidas del portal, ilustrar con una imagen cada pregunta. Antiobjetivo: perder partidas guardadas o que el tiempo avance durante la historia.

## Enfoques considerados

- A. Todo en un paquete: simple, pero retrasa la publicación y el arte.
- B. Por fases (elegida por el jugador): MVP en TestGame, luego jugabilidad y arte en paralelo.
- C. Arte primero: coherente, pero tarda más en dar algo nuevo que probar.

## Fase 1 · TestGame

Copiar la versión actual a `games/bad-education/` con `index.html`, scripts, `assets/` y las imágenes de `docs/art/reference` que usa el juego. Enlazarlo desde el salón según las convenciones de `games/portal`. Sin errores de consola, jugable en escritorio y móvil, `npm run lint` y `npm test` en verde. Un script de sincronización copia desde el repositorio independiente, que sigue siendo la fuente. Decisión mía: el presupuesto de 300 KB del salón no cambia, porque el juego se carga aparte. `git push` solo con permiso del jugador.

## Fase 2 · Jugabilidad (decisiones mías)

- **Tiempo:** 120 s por partida, solo mientras hay una pregunta visible. No corre en diálogos, correcciones ni pausa. El motor guarda `ms` restantes; la interfaz envía el tiempo consumido en cada respuesta. Al guardar, se repite la misma secuencia de acciones, así que las rutas actuales no cambian. Las partidas v1 y v2 sin reloj siguen sin él.
- **Agotarse:** el profesor gana igual: escena propia «suena la campana», nota de Steiner y el mismo final de derrota. No cuenta como fallo ni cambia las vidas.
- **Indicador:** reloj de arena o barra en el borde de la pizarra; rojo en los últimos 30 s.
- **Música:** más tempo, más disonancia y un latido en el último minuto. Los diálogos la bajan de nuevo. Respetar el interruptor de música.
- **Cámara:** cinco golpes, cada uno con temblor, zoom e impacto distintos. Opción «Movimiento» en Opciones y respeto a la preferencia del sistema.
- **Tiza:** fuente manuscrita con borde irregular, grano y pequeñas imperfecciones, texto real y legible.
- **Figuras:** SVG a tiza en la pizarra para las preguntas que lo admitan (geometría, circuitos, balancín, péndulo, rampa, vasos). Las demás no llevan dibujo.

## Fase 3 · Arte

Generar con IA, usando las hojas del jugador como referencia de estilo. Un plano nuevo por diálogo importante, sin repetir recortes. Se empieza por castigos y humillaciones. Lotes de 8–10 imágenes, revisados con el jugador antes de entrar al juego. Las imágenes que desentonen se rehacen. El juego sigue funcionando con los recortes actuales para toda escena sin arte nuevo.

## Aceptación

- Fase 1: abre desde el salón, sin errores de consola, pasa lint y pruebas.
- Fase 2: tiempo solo en preguntas, pausa lo detiene, recarga lo conserva, el agotamiento lleva a la derrota, las 252 rutas siguen pasando.
- Fase 3: cada lote aprobado por el jugador antes de integrarse.

## Pendiente del implementador

Fuentes de tiza, dibujo de cada figura, curva de música y nombres de las imágenes.
