---
name: glyph-author
description: Author, edit and compile reusable Glyph TypeScript geometry and functional components in this repository, including props, typed contracts, custom math, organizers and motion. Use for .glyph.ts source and portable component modules; scene/flow recipe-only edits use their existing tools.
---

# Glyph component authoring

Work from the repository root containing `scripts/glyphc.cjs`. Read [the language contract](../../../docs/language.md) and [maintained types](../../../language/author.d.ts). Start from the [signal shell](../../../language/examples/signal-shell.glyph.ts) or [word ring](../../../language/examples/word-ring.glyph.ts) when their structure fits. Keep source in `.glyph.ts`, not a new ad-hoc math grammar.

Use `defineGlyph<Props,State>` with semantic name/description, closed props/defaults and `build(A,props)`. Components optionally add state/initial, typed methods, organizer, motion and `params(state,props)`. `schema` is the runtime contract vocabulary; `Infer` avoids a parallel handwritten payload type. `methods<State>()` infers each input/result while requiring pure synchronous `{state,result}` handlers. Runtime contracts enforce bounds and data validity even after successful type checking.

Write custom geometry as ordinary functions using `Surface`, `Path`, mapped cubics, `Layer`, `Composite` and `BufferGeometry`. Preserve stable layer/mark IDs. Use context phase/time, seeded `random(key)` and immutable params for reproducibility. Keep carrier transforms, path flow, glyph changes, state reordering and transport distinct. Avoid claiming the TypeScript compiler generates Wasm/GLSL; it targets the existing JavaScript/typed-buffer runtime.

Preserve existing props, state semantics and method contracts unless the brief changes them. Let the receiver own data ordering and its organizer own layout. Keep asynchronous discovery and peer calls outside handlers; [shared component endpoints](../../../docs/component-interface.md) already supply discover/describe/invoke/call and typed receipts. Optional atomic classification is descriptive metadata; don't reorganize a consuming project or build a registry installer merely to add an atom/molecule label.

After edits:

```sh
npm run compile -- path/to/component.glyph.ts --check
npm run compile -- path/to/component.glyph.ts --out-dir generated
```

Use `npm ci` if the pinned compiler is missing. Check expected failures as well as the happy path for new behavior. Open `/math#language` for a real isolated preview and method call; compilation alone isn't visual validation. Keep the TypeScript source. Distribute the generated `.mjs` and the existing runtime modules; the compiler is development-only. The `/math#language` designer can propose TypeScript from typed/dictated prompts. Saving a reusable TypeScript component requires a successful preview of the exact source and the explicit save/update action; the library retains source plus compiled artifacts. Don't claim a generated module was imported into another project, saved or published without performing that authorized operation.

Portable v1 permits only the `@glyph/author` import. Keep dependencies self-contained or discuss a broader repository-module build when genuinely required. Source modules are parsed and type-checked without host execution; preview them only through the isolated worker, not by evaluating unreviewed code in the bridge process. A repository coding agent may edit files and run tests within its normal permissions. This skill doesn't grant constrained studio designers shell access or expand their recipe tools.

For reusable image geometry and cell RGB, use `defineImageSurface` and the [image-sheet example](../../../language/examples/image-sheet.glyph.ts); [image surfaces](../../../docs/image-surfaces.md) describes local resources, compiled imports and semantic tools. Keep uploaded image data outside source/presets. Runtime RGB comes from `product.sample(phase)`, not the geometry-only `program.sample`. Test custom color fields as well as positions. The opt-in MCP `components` scope routes through the same authenticated service; its read/compile/draft/save tools are distinct from the browser preview and the constrained proposal workers.

For atomic design, the built-in image-colored surface is a **molecule** composed of surface geometry, image-color appearance and glyph cells. Use `atomic:"molecule"` for equivalent composites. The image-color appearance is an independently reusable atom: `GlyphImage.map(A,cells,existingSurface)` preserves custom surface math. The canonical design catalog exposes `components` / `appearances`, discoverable through library kinds `component` / `appearance`; see `docs/design-system.md`.

Photo receipt animation belongs in defineImageSurface's optional `photoTransition`: `{duration:2.8, mode:'radial', stagger:.7, easing:'smoothstep'}`. Modes: fade/sweep/radial/spiral/scatter. duration is 0..12 seconds, stagger 0..0.95, easing linear/smoothstep/cubic. For custom math, add `sample(cell,props)` returning a finite blend in [0,1]; cell contains normalized one-shot progress, stable u/v/id/index/row/column and from/to RGB. Example: `const delay=cell.u*.7; const t=Math.max(0,Math.min(1,(cell.progress-delay)/.3)); return t*t*(3-2*t);`. Endpoints are forced to old/new colors. This clock is independent of geometry phase. Preserve unrelated geometry and typed methods when changing the transition. Photo resources and host receipt calls stay outside pure handlers and source. The Studio's Flow sample colors / Photo to receive controls preview this code in the isolated worker. Saving retains transition code, never photo bytes. Don't claim preview or saving merely from emitting source.

For angular transition math normalize radians into a 0..1 rank before comparing to progress, e.g. `(Math.atan2(c.v-.5,c.u-.5)+Math.PI)/(2*Math.PI)`. Use that rank as a staggered delay; do not subtract raw radians from normalized progress. Preview an intermediate frame as well as the endpoint.
