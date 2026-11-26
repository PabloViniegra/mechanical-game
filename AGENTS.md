# Apocalipsis QWERTY — reglas del proyecto

Juego de mecanografía en pixel art. JavaScript vanilla con módulos ES; actualmente
sin build. Se permiten dependencias justificadas. Estas reglas son obligatorias; `npm run check` hace cumplir las
marcadas con ✔.

## Comandos

- `npm start` — sirve el juego en http://localhost:8000 (los módulos ES no cargan desde `file://`).
- `npm ci` — instala las herramientas de desarrollo con el lockfile (Node ≥ 24).
- `npm run check` — Oxlint + sintaxis + tests unitarios. Debe pasar antes de dar un cambio por terminado.
- `npm run lint` — Oxlint; los avisos también hacen fallar el comando.
- `npm test` — tests unitarios con `node --test`, limitados a `tests/`.
- `npm run test:e2e` — Playwright en Chromium, con suite separada en `e2e/`. Antes del primer uso, ejecutar `npx playwright install chromium`.
- Si cambias render, UI o input, pruébalo además en el navegador: menú, partida, pausa (`Esc`), game over y consola sin errores ni avisos de CSP.

## Arquitectura en capas

```
js/
  data/      datos puros: textos, ajustes, mapas de píxeles
  core/      lógica y simulación; sin DOM, audio ni almacenamiento
  render/    dibujo en canvas
  platform/  navegador: DOM/HUD, teclado, audio, localStorage
  main.js    raíz de composición: estados, bucle y cableado
```

| Capa       | Puede importar de              |
|------------|--------------------------------|
| `data`     | `data`                         |
| `core`     | `data`, `core`                 |
| `render`   | `data`, `core`, `render`       |
| `platform` | `data`, `core`, `platform`     |
| `main.js`  | todas                          |

- ✔ Ninguna capa importa fuera de lo permitido; `render` y `platform` no se conocen entre sí.
- ✔ `data/` y `core/` no usan `document`, `window`, `localStorage`, `matchMedia`, `AudioContext` ni `requestAnimationFrame`. Todo `core/` debe poder ejecutarse en Node.
- ✔ Sin imports desde URLs externas. Las dependencias de navegador se sirven desde el propio origen.
- Un módulo nuevo va en la capa de su dependencia más alta, no en `main.js`.

## Dependencias

- Se permiten paquetes de desarrollo y de ejecución cuando resuelvan una necesidad concreta; no se añaden solo para posibles features futuras.
- Antes de incorporar uno, justificar su ventaja frente al código existente y revisar mantenimiento, licencia, compatibilidad, peso y dependencias transitivas.
- Registrar los paquetes en `package.json` y versionar el lockfile. No usar CDNs ni depender de instalaciones globales.
- Mantener las capas, la CSP y la ejecución de `core/` en Node. Las dependencias con APIs del navegador se integran en `platform/` o `render/`, según su responsabilidad.
- Si un paquete requiere bundler o cambios en los comandos, adaptar y documentar el flujo de desarrollo, tests y despliegue en el mismo cambio.

## Patrones fijos

- **Eventos, no dependencias.** `Game` notifica con `this.emit(nombre, datos)` y nunca llama a audio ni UI. `main.js` es el único que conecta eventos con `sfx` y `ui`. Eventos actuales: `change`, `wave`, `upgrade`, `over`, `revive`, `spawn`, `lock`, `release`, `shoot`, `miss`, `kill`, `hurt`, `grenade`, `ready`, `part`, `shift`, `summon`, `loot`, `rune`, `perfect`, `synergy`, `clear`.
- **Contrato de escena.** El renderer solo lee `{ zombies, effects, target, lives, maxLives, shake, hurtFlash, missFlash, muzzle, freezeT, weak }`. `Game` y `createDemo()` lo cumplen; si añades un campo, añádelo a ambos.
- **Coordenadas.** Todo `core/` trabaja en píxeles de arte (`view`). Solo el renderer multiplica por `view.scale` y `devicePixelRatio`.
- **Tiempo.** `dt` en segundos y limitado en `main.js`. Los temporizadores decrecen con `Math.max(0, x - dt)`; nada depende de la tasa de fotogramas.
- **Ajustes y textos.** Listas de palabras, dificultades y cualquier ajuste de equilibrio nuevo van en `data/config.js`. Los tiempos de animación locales (destellos, temblores) pueden quedarse junto a su uso.
- **Arte.** Los sprites son mapas de caracteres en `data/art.js`. `render/sprites.js` los convierte en canvas; `core/` obtiene tamaños con `spriteSize()`, nunca de un canvas.
- **Entrada.** El teclado pasa por `fold()` antes de llegar a `Game.type()`: minúsculas, sin tildes ni diéresis, conservando la `ñ`. Compara siempre contra `zombie.folded`, no contra `zombie.word`.
- **Estilo.** Exports con nombre, comillas simples, punto y coma, 2 espacios. Clases para objetos con estado y ciclo de vida (`Game`, `Effects`, `Renderer`); funciones factoría para la capa DOM (`createUI`). Comentarios y textos de UI en español; los comentarios explican el porqué.

## Seguridad

- La CSP de `index.html` (`default-src 'none'`, `script-src 'self'`, sin `unsafe-inline`) no se relaja. Nada de scripts o estilos inline, `style="…"` en HTML, CDNs ni fuentes remotas. Las fuentes están en `assets/fonts/` con su licencia OFL.
- ✔ Nunca `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` ni `new Function`. El DOM se construye con `createElement` y `textContent`.
- `localStorage` solo a través de `platform/storage.js`: todo acceso va en `try/catch` y lo leído se valida antes de usarse.
- Las APIs opcionales del navegador (Web Audio, etc.) se degradan en silencio si no existen; el juego debe seguir siendo jugable.

## Accesibilidad

- Respeta `prefers-reduced-motion` (temblor, parpadeos, retícula).
- Las pantallas superpuestas enfocan su `[data-autofocus]`; todo es usable solo con teclado.
- Los valores del HUD que cambian mantienen sus `aria-*` sincronizados (`aria-valuenow`, `aria-label`, `aria-pressed`).

## Tests

- Los tests unitarios viven en `tests/`; sus imports de código del juego se limitan a `data/` y `core/`. Las pruebas de navegador se mantienen separadas de la suite de `node --test`.
- Prueba comportamiento observable (puntos, vidas, eventos emitidos), no detalles internos.
- Un bug corregido en `core/` lleva un test que lo reproduce.

<!-- graphify:start -->
## Graphify

- Global agent instructions take precedence over this generated guidance.
- Use Graphify for cross-file relationship or impact questions when an existing graph is available. Direct reads are appropriate for known files and small scoped edits.
- From the repository root, use `python -m graphify query "<question>" --budget 800`, `path`, `explain`, or `affected` as appropriate.
- If the graph is missing, stale, or unhelpful, use direct search. Do not repeat an unavailable-graph check within the same task.
- Build, update, or install Graphify only when requested or when graph maintenance is part of the task.
<!-- graphify:end -->
