# Tiempo, tiza, cámara y arte Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar el MVP en TestGame y añadir reloj de 2 minutos, música de tensión, cámara en los golpes, tiza, figuras en preguntas y arte nuevo.

**Architecture:** El motor (`engine.js`) sigue puro y gana un reloj en milisegundos que solo se descuenta al responder o expirar. La interfaz (`game.js`) mide el tiempo con una pregunta visible y lo entrega al motor. Audio, cámara y tiza son capas de presentación que leen `state.left`.

**Tech Stack:** JS clásico sin build, CSS, SVG, Web Audio, Pillow, Playwright y `node --test`.

**Spec:** [Tiempo, tiza, cámara y arte](../specs/2026-12-20-tiempo-arte-design.md)

## Global Constraints

- Repositorio fuente: `C:/Users/falon/Projects/bad-education`. Copia en TestGame: `C:/Users/falon/Projects/TestGame/games/bad-education/`.
- Funciona abriendo `index.html` sin servidor. Sin dependencias de ejecución. Sin errores de consola.
- Escritorio y móvil, 1280×720 y 360×640. Botones de 44 px mínimo. Texto de pregunta mínimo 16 px.
- Reloj: 120 000 ms por partida, solo mientras hay una pregunta visible. No corre en diálogos, corrección ni pausa.
- Partidas guardadas v1 y v2 se reanudan sin reloj. Las partidas nuevas son v3.
- Las 252 rutas del motor siguen pasando. `npm run lint` y `npm test` en verde antes de cada commit.
- Nada de `git push` sin permiso. No generar imágenes sin que el plan lo indique.
- Cada comentario de código y texto del juego en el idioma del archivo existente.

## Review Focus

1. Recargar la página con una pregunta abierta no debe devolver el tiempo gastado en ella (guardar el parcial cada segundo y al ocultar la pestaña).
2. Pestaña oculta o pausa: el reloj no avanza.
3. Responder en el mismo instante en que expira: gana la respuesta si llegó antes que el evento `expire`; nunca se aplican ambas.
4. Cambiar de idioma o abrir Opciones durante la pregunta no reinicia ni pausa el reloj.
5. Con sonido o música desactivados, todo funciona sin errores y la tensión sigue visible en el reloj.

---

### Task 1: Publicar el MVP en TestGame

**Files:**
- Create: `C:/Users/falon/Projects/bad-education/tools/sync-to-testgame.mjs`
- Create: `C:/Users/falon/Projects/TestGame/games/bad-education/` (copia generada)
- Modify: `C:/Users/falon/Projects/TestGame/games/portal/catalog.js` (entrada `bad-education`)
- Modify: `C:/Users/falon/Projects/TestGame/index.html` (enlace en `<noscript>`)
- Modify: tests de TestGame que enumeran los juegos del catálogo (`tests/portal/*.test.mjs`, `tests/portal.spec.mjs`), según lo que falle
- Modify: `C:/Users/falon/Projects/TestGame/eslint.config.mjs` (globales `Story Questions LegacyQuestions Exam Sound` para `games/bad-education/*.js`)

**Interfaces:**
- Produces: `node tools/sync-to-testgame.mjs <ruta-testgame>`; copia solo `index.html`, `style.css`, `*.js` de la raíz, `assets/*.webp` y los `docs/art/reference/*.webp|jpeg` que usa el juego, a `games/bad-education/` con las mismas rutas relativas.
- Produces: entrada de catálogo `{ id: 'bad-education', title: 'Bad Education', category: 'arcade', players: '1', accent: '#b9774a', external: false, path: 'games/bad-education/index.html', immersive: true, tags: ['novela visual', 'examen', 'terror'] }` con `desc` en español.

- [ ] **Step 1: Prueba de que el script copia exactamente la lista y nada más.** `tests/sync.test.mjs`: ejecuta el script contra un directorio temporal y comprueba que existen `index.html`, `story.js`, `assets/full.webp` y `docs/art/reference/title-screen.jpeg`, y que no existen `node_modules`, `tests`, `docs/superpowers` ni `package.json`.
- [ ] **Step 2: Ejecutar `node --test tests/sync.test.mjs`** y ver que falla por falta del script.
- [ ] **Step 3: Implementar `tools/sync-to-testgame.mjs`** con la lista fija de patrones. Verificar que pasa. Commit en el repositorio del juego.
- [ ] **Step 4: Ejecutar el script contra TestGame** y comprobar que `games/bad-education/index.html` abre con `npm start` en `http://localhost:8080/games/bad-education/index.html` sin errores de consola.
- [ ] **Step 5: Añadir la entrada de catálogo, el enlace `<noscript>` y la regla de ESLint.** Ejecutar `npm run lint` y `npm test` en TestGame. Corregir los tests del salón que cuentan máquinas o piden arte de máquina por juego; si falta arte de la máquina, pedirlo al `art-director` y no inventarlo.
- [ ] **Step 6: Ejecutar `npm run test:e2e`** y comprobar que `portal.spec.mjs` abre el nuevo juego. Verificar también en el viewport móvil.
- [ ] **Step 7: Commit en TestGame** (`feat(portal): añade Bad Education`), sin push.

### Task 2: Reloj en el motor

**Files:**
- Modify: `engine.js`
- Modify: `tests/engine.test.mjs`

**Interfaces:**
- Produces: `Exam.CLOCK = 120000`.
- Produces: `Exam.newGame(random)` devuelve `version: 3` y `left: 120000`.
- Produces: `Exam.step(state, action, elapsedMs = 0)`: en fase `question`, resta `elapsedMs` de `left`. Si `action` es un número y `left - elapsedMs > 0`, evalúa la respuesta como hasta ahora. Si `action === "expire"` o `left - elapsedMs <= 0`, el resultado tiene `left: 0`, `timedOut: true` y cola `["TO.01", …, "result"]` sin tocar `a`, `f` ni vidas. En v1 y v2 `left` es `null` y `elapsedMs` se ignora.
- Produces: `Exam.score(state)` no cambia por tiempo.

- [ ] **Step 1: Pruebas que fallan.** `rapid answer keeps left`, `elapsed over the clock expires with no life lost`, `expire on question ends in defeat`, `story, correction and pause never subtract` (llama a `step` con `next` y ms grandes; `left` no cambia), `v1 and v2 ignore elapsed`, `252 routes still pass`.
- [ ] **Step 2: Ejecutarlas y ver el fallo.**
- [ ] **Step 3: Implementar.** Añadir al guion (`docs/script.md`, tabla de textos) las líneas `TO.01`…`TO.06` y exportar con `npm run export`. Texto en inglés y español: suena la campana antes de la última respuesta, Steiner declara que el tiempo es suyo, Andrin cuenta los segundos, nota de «después de clase» (reutilizar `D.01`…). Después de `TO.*` enlazar con las escenas `D`.
- [ ] **Step 4: `npm test`, `npm run lint`.** Commit.

### Task 3: Reloj en la interfaz y guardado v3

**Files:**
- Modify: `game.js`, `style.css`
- Modify: `tests/game.spec.mjs`

**Interfaces:**
- Consumes: `Exam.step(state, action, elapsedMs)`, `state.left`.
- Produces: `moves` guarda pares `[action, elapsedMs]` en v3; el guardado añade `partial` con los ms gastados en la pregunta abierta, actualizado cada 1000 ms y en `visibilitychange`. Al cargar, un guardado v3 válido repite los pares y devuelve el parcial al reloj.
- Produces: `main[data-left]` con los segundos restantes y un elemento `.clock` en el borde de la pizarra con `role="timer"` y `aria-label` traducido; clase `.low` por debajo de 30 s.

- [ ] **Step 1: Pruebas Playwright.**
  - `clock only runs on a visible question`: con `page.clock`, avanzar 10 s en un diálogo y comprobar que `data-left` no cambia; en pregunta baja 10 s.
  - `pause and hidden tab stop the clock`.
  - `reload keeps spent time` (Review Focus 1): gastar 20 s, recargar, reanudar, `data-left <= 100`.
  - `expiry reaches defeat without losing a heart`.
  - `language and options do not reset the clock`.
- [ ] **Step 2: Verlas fallar.**
- [ ] **Step 3: Implementar.** Un solo intervalo de 250 ms basado en `performance.now()`, activo solo con `screen === "play"` y fase `question`. `act` entrega el tiempo gastado a `Exam.step`. Mostrar `.clock` y colorear con `.low`. Rechazar guardados v3 con `partial` fuera de `[0, left]`.
- [ ] **Step 4: Responder y expirar en la misma ventana** (Review Focus 3): prueba que una respuesta con `elapsed >= left` expira y que `expire` posterior se ignora.
- [ ] **Step 5: `npm test`, lint, capturas a 1280×720 y 360×640.** Commit.

### Task 4: Música de tensión

**Files:**
- Modify: `audio.js`, `game.js`
- Modify: `tests/game.spec.mjs`

**Interfaces:**
- Consumes: `state.left`.
- Produces: `Sound.setTension(t: number)` con `t` en `[0, 1]` (`t = 1 - left / Exam.CLOCK`). Con `t = 0` el compás es el actual. Con `t = 1` el tempo es 1,8 veces mayor y hay latido de graves desde `t >= 0.5`. En cualquier diálogo `setTension(0)` baja a la música base.
- [ ] **Step 1: Prueba** `tension is clamped, muted and off in dialogue`: sin `AudioContext`, `Sound.setTension(2)` y `Sound.setTension(-1)` no lanzan; con música desactivada no se crean osciladores nuevos.
- [ ] **Step 2: Implementar** modificando el intervalo del compás y añadiendo un oscilador de latido filtrado. Verificar `npm test` y lint. Commit.

### Task 5: Cámara en los golpes

**Files:**
- Modify: `game.js`, `style.css`
- Modify: `tests/game.spec.mjs`

**Interfaces:**
- Produces: clases `.shake-f1` … `.shake-f5` en `main` al entrar en `F1.02`, `F2.03`, `F3.09`, `F4.04`, `F5.04`; animación CSS de `#scene` con temblor, zoom y rotación distintos por golpe (F1 seco y corto, F2 salto de páginas, F3 en la oscuridad con vibración baja, F4 con parpadeo, F5 más largo con campana).
- Produces: opción `motion` en Opciones (por defecto activada, desactivada si `prefers-reduced-motion: reduce`). Con `motion` desactivada no se añade ninguna clase `.shake-*`.
- [ ] **Step 1: Pruebas.** Con movimiento activo aparece la clase correcta en cada línea; con `reducedMotion: "reduce"` o `motion` apagada no aparece nunca.
- [ ] **Step 2: Implementar.** Quitar la clase al terminar la animación, no al cambiar de línea. Verificar en móvil. Commit.

### Task 6: Tiza y figuras en la pizarra

**Files:**
- Create: `figures.js` con `Figures.for(questionId) -> string | null` (SVG a tiza)
- Modify: `index.html`, `game.js`, `style.css`, `tools/art.py` (textura de tiza si hace falta)
- Modify: `tests/game.spec.mjs`

**Interfaces:**
- Produces: `Figures.for(id)` devuelve `<svg viewBox="0 0 240 140" role="img" aria-label="…">` en un `.figure` para al menos estas preguntas del banco v2: `M1-3`, `M3-3` (rectángulos), `M1-4` (reloj), `M3-1` (campanadas), `M2-4` (cinta), `P2-3` (circuito), `P2-4` (péndulos), `P3-2` (balancín), `P1-4` (rampa), `P3-1` (eco), `C1-4` (filtro), `C3-3` (moléculas), `N3-3` (laderas). Las demás devuelven `null`.
- Produces: `.board` con `text-shadow` irregular, filtro SVG `feTurbulence` para bordes con polvo y grano; texto real, contraste mínimo 4,5:1.
- [ ] **Step 1: Pruebas.** Cada ID listado devuelve SVG con `aria-label`; las demás `null`; la figura nunca solapa texto ni botones en las 60 preguntas, ambos idiomas y ambos viewports (ampliar la prueba existente `all questions and explanations fit…`).
- [ ] **Step 2: Implementar.** Figuras con trazo blanco y amarillo, sin texto dentro (usar `aria-label` traducido). A 360 px la figura queda bajo el enunciado, a 1280 px a la izquierda del texto.
- [ ] **Step 3: Capturas de las 13 figuras en español a 360 y 1280.** Revisar con el jugador. Commit.

### Task 7: Arte nuevo en lotes

**Files:**
- Create: `docs/art/scenes.md` (lista de escenas, descripción y estado)
- Create: `docs/art/v3/*.webp` (imágenes aprobadas)
- Modify: `game.js` (tabla `shots` apunta a las imágenes aprobadas)
- Modify: `tools/art.py` solo si hace falta recortar o ajustar

**Interfaces:**
- Produces: `docs/art/scenes.md` con una fila por escena: `ID de línea | descripción | archivo | estado (pendiente, generada, aprobada)`.
- Consumes: hojas de referencia en `docs/art/reference/`.

- [ ] **Step 1: Escribir `scenes.md`** con una escena por diálogo importante de `F1`–`F5`, `A1`–`A5`, `01`, `02`, `D`, `V` y `TO`, priorizando castigos y humillaciones. Organizar en lotes de 8–10. Marcar el estilo común: pixel art oscuro, personajes y paleta de las hojas.
- [ ] **Step 2: Lote 1, castigos F1–F5.** Generar con la herramienta de imagen, pasando como referencia la hoja de Andrin, la de Steiner y el aula. Guardar en `docs/art/v3/`. Mostrar el lote al jugador y esperar su aprobación; rehacer las rechazadas.
- [ ] **Step 3: Integrar el lote** en `shots`, mantener el recorte antiguo como alternativa si falta el archivo, y ejecutar `npm test` y lint. Resincronizar con TestGame (Task 1, script) y commit.
- [ ] **Step 4: Repetir Steps 2–3** con el lote 2 (humillaciones A1–A5), lote 3 (introducción, `TO` y derrota) y lote 4 (victoria, nota final y transiciones).

### Task 8: Cierre

- [ ] Ejecutar en ambos repositorios `npm run lint` y `npm test`; en TestGame también `npm run test:e2e`.
- [ ] Resincronizar y comprobar el juego en `http://localhost:8080/games/bad-education/index.html`.
- [ ] Revisión final independiente de toda la rama, con foco en el Review Focus.
- [ ] Informe al jugador: lo verificado, lo pendiente y el estado de git. Pedir permiso antes de cualquier push.
