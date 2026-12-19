# Bad Education Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jugar una partida completa en inglés o español, desde la portada hasta cualquiera de los dos finales.

**Architecture:** Aplicación estática independiente. El motor calcula la siguiente escena a partir de la partida; la interfaz representa ese estado y elige los textos por ID. Los datos se exportan una vez desde Markdown y se incluyen con el juego.

**Tech Stack:** HTML, CSS, JavaScript sin framework, Web Audio, localStorage, Node test y Playwright.

**Spec:** [Reglas](../../design.md), [guion](../../script.md), [preguntas](../../questions.md).

## Global Constraints

- Conservar los 26 originales. Usar ilustraciones fijas y sonido; no generar arte nuevo.
- 5 corazones enteros por lado; 4 opciones; 45 preguntas; de 5 a 9 turnos por partida.
- Inglés y español, con cambio de idioma sin reiniciar. Escritorio y móvil, teclado y toque.
- Primera entrega independiente en `bad-education`; sin publicar, sin tocar el portal.

## Review Focus

- Un doble toque no descuenta dos vidas.
- Cambiar idioma durante la corrección mantiene la respuesta y la puntuación.
- El quinto fallo conserva la explicación antes del desenlace.
- Una partida guardada inválida no impide abrir el menú.
- El enunciado más largo en español y las cuatro opciones caben en móvil con desplazamiento si hace falta.

---

### Task 1: Datos y motor

**Files:** `tests/engine.test.mjs`, `tools/export.mjs`, `story.js`, `questions.js`, `engine.js`.

**Interfaces:** `newGame(random)` crea la partida; `step(state, action)` devuelve el nuevo estado. Guardar fase, línea, IDs de preguntas, índice, respuesta, aciertos, fallos y racha. `score(state)` devuelve 100 por acierto, 25 por corazón restante en victoria y 10 por cada acierto consecutivo después del primero.

- [ ] Escribir pruebas de 175 filas, 45 preguntas, claves válidas, rotación y niveles 1–2, 3–4 y 5–9.
- [ ] Probar las 252 rutas, un segundo envío durante la viñeta y la corrección del último fallo.
- [ ] Ejecutar `node --test` y comprobar que falta el motor.
- [ ] Exportar datos bilingües por ID y programar las transiciones del guion, incluidos interludios y reinicio.
- [ ] Repetir `node --test` hasta que pasen todas las rutas. Revisar el cambio local.

### Task 2: Escenas y controles

**Files:** `index.html`, `style.css`, `game.js`, `assets/`, `tests/game.spec.mjs`.

**Interfaces:** `render(state, preferences)` muestra el plano y texto activos. Las acciones de juego pasan por `step`; las preferencias no modifican el turno.

- [ ] Escribir pruebas de navegador para una victoria en inglés, una derrota en español y cambio de idioma al corregir. Confirmar que fallan sin interfaz.
- [ ] Recortar retratos y corazones, componer manos, libro y nota con los originales. Ajustar puños y recuadro de la F.
- [ ] Integrar portada, selector, diálogos, cuatro respuestas, pausa, opciones, créditos y resultados. Usar la portada sin tapar la cara de Andrin. Escena 16:9 arriba y diálogo abajo en vertical.
- [ ] Probar el enunciado más largo a 360 × 640 y navegación por teclado a 1280 × 720. Revisar capturas, legibilidad y errores de consola.

### Task 3: Persistencia, sonido y validación

**Files:** `game.js`, `audio.js`, `tests/game.spec.mjs`, `package.json`, `README.md`.

**Interfaces:** `loadGame()` valida la versión y los IDs o devuelve `null`. `playCue(id)` usa Web Audio a partir del primer gesto.

- [ ] Añadir pruebas de recarga durante una viñeta, almacenamiento inválido y silencio. Confirmar el fallo antes de implementar.
- [ ] Guardar preferencias y progreso por separado. Reanudar sin volver a evaluar respuestas. Incorporar ambiente, campana, golpes, pestillo y subtítulos de sonido.
- [ ] Documentar cómo abrir el juego. Ejecutar `npm run lint`, `npm test` y pruebas de escritorio y móvil. Revisar ambos finales y registrar limitaciones.
