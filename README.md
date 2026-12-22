# Bad Education

A dark 16-bit pixel art visual novel about Andrin, a locked classroom and an exam that never ends. Written in English and Spanish.

Idea requested by a Swiss kid. Satire: the teacher is a fictional caricature in a fictional story.

## Play / Jugar

Open `index.html` directly in a modern browser. Keep the folders together. No server, account or installation required.
Use Tab and Enter, number keys 1–4, or tap the buttons. Escape pauses the game. Progress is saved in this browser when local storage is available.

Abre `index.html` en un navegador moderno. Conserva las carpetas juntas. Usa Tab y Enter, las teclas 1–4 o los botones táctiles. Escape abre la pausa. Si el navegador permite almacenamiento local, guarda el progreso automáticamente. En pausa, abre Opciones para cambiar de idioma.

## Development

Node 22.13+ and npm: `npm ci`, `npx playwright install chromium`, `npm run lint`, `npm test`.
Run `npm run export` after changing the Markdown tables. `python tools/art.py` rebuilds the scene crops with Pillow.
The images under `docs/art/reference` and `docs/art/v3` are used at runtime. Do not delete them.

The [art overview](docs/art/overview.jpg) shows the 26 distinct source images.

- [Final script / Guion definitivo](docs/script.md): dialogue, sound captions, both endings and interface text in English and Spanish.
- [Exam / Examen](docs/questions-age10.md): 60 bilingual challenges for age 10 in maths, physics, chemistry and natural sciences. Start a new game to use this bank. Older saves finish with the [original questions](docs/questions.md).
- [Design / Diseño](docs/design.md): rules, language selection, scene order and art direction.
- `docs/art/reference-prompts.md`: original reference prompts. For current continuity, follow the design.
- `docs/art/reference/`: source art, including alternate shots.

## Plan

Standalone game with a planned integration into the TestGame arcade.
