# Glyph TypeScript authoring (v1)

Glyph's first compiled authoring language is **TypeScript with a typed component vocabulary**, stored as `.glyph.ts`. It retains ordinary functions, loops, numerical algorithms, classes and closures. There is no new expression parser or restricted shape grammar. TypeScript is pinned as a development dependency; the emitted module contains JavaScript and a small definition adapter, not TypeScript or a new renderer. Custom functions still sample on the CPU into the existing six-float point ABI; WebGL2 draws them. This compiler does not turn arbitrary TypeScript into Rust, Wasm or GLSL and does not by itself improve frame rate.

## Compile and use

```sh
npm ci
npm run compile -- language/examples/signal-shell.glyph.ts --check
npm run compile -- language/examples/signal-shell.glyph.ts --out-dir generated
```

The root `tsconfig.json` resolves `@glyph/author` in editors for `language/examples/` and future `components/**/*.glyph.ts`; `npm run check:types` checks those project files. The single-file compiler also enforces its portable module boundary.

The compiler checks the whole module with strict TypeScript, then emits:

- `signal-shell.mjs`: a self-contained ES module exporting `create`.
- `signal-shell.preview.js`: the same factory as a plain script for the studio's isolated source preview.
- `signal-shell.manifest.json`: compiler/target version, original source SHA256, filename and output byte count. This is build provenance, not an attestation of execution or a component's dynamic method catalog.

Keep the original TypeScript alongside the artifacts. Generated modules don't retain an editable TypeScript AST. The same source and compiler emit the same factory bytes. Callback reproducibility still depends on using phase, seed and keyed randomness rather than wall clocks or mutable external state.

```js
import {create} from './signal-shell.mjs';
const product = create(GlyphProgram, GlyphFlowCore, {
  amplitude:0.35, label:'ZENITH / '
});
const programElement = document.querySelector('glyph-program');
programElement.program = product.program;
const node = document.querySelector('glyph-node');
node.addEventListener('glyph-state', event => {
  programElement.params = product.params(event.detail.value);
});
node.definition = product.component;
```

Load the existing player, program and flow modules first. `glyph-flow.js` installs `GlyphFlowCore`. The factory needs no import resolver, evaluation of source strings or compiler in a production page. The host chooses whether to show the carrier program, the functional node, or both, and synchronizes component state through `product.params(state)`. The module does not implicitly register browser addresses or install global event listeners. Use [the shared Component Interface](component-interface.md) for discovery and peer transport. Native nodes in a flow can use `Directory.flowNode` unchanged.

## Definition

See the complete [signal shell](../language/examples/signal-shell.glyph.ts), [word ring](../language/examples/word-ring.glyph.ts) and maintained [type declarations](../language/author.d.ts).

```ts
import {defineGlyph, schema as s, methods, type Infer} from '@glyph/author';
const props = s.object({amplitude:s.number({minimum:0,maximum:0.65})});
type Props = Infer<typeof props>;
const state = s.object({amplitude:s.number({minimum:0,maximum:0.65})});
type State = Infer<typeof state>;
const method = methods<State>();
const number = s.number({minimum:0,maximum:0.65});
// export default defineGlyph<Props,State>({ ... });
```

`defineGlyph<Props, State>` takes:

| Field | Meaning |
| --- | --- |
| `name`, `description` | Human/agent semantics, returned as product metadata. |
| `atomic?` | Optional `atom`, `molecule`, `organism`, `template` or `page` classification. Metadata only: no forced directory structure or import registry. |
| `props`, `defaults` | Closed object contract and complete defaults. `create(A,F,overrides?)` shallow-merges overrides, rejects unknown fields and validates before building. Nested props replace as a whole. |
| `build(A, props)` | Returns a normal `A.Program`; use surfaces, paths, mapped cubics, layers, composites, transforms or direct buffer writers. |
| `component?` | State contract, `initial(props)`, methods, organizer, motion and optional state-to-program `params(state,props)`. |

`schema` constructors produce ordinary Flow contracts, not a second validator. They support number/integer bounds, string lengths, boolean, null, homogeneous nonempty enums, bounded arrays and closed objects whose declared fields are all required. Use `Infer<typeof contract>` for the associated TypeScript type. The supported contract vocabulary is intentionally the current runtime vocabulary; unions/optional object keys and arbitrary JSON Schema aren't added by this helper. For more advanced existing contract use, ordinary JavaScript and the underlying Flow API remain available.

`methods<State>()` returns a helper that infers each method's payload/result types from its input/output schemas. Handlers receive deeply readonly state and input and return `{state,result}` synchronously. Runtime contracts validate every input, resulting state and result, including numeric ranges that TypeScript cannot prove. A receiver's handler determines semantic ordering; its organizer determines presentation. Keep discovery, async calls and follow-up acknowledgements in a coordinator outside pure handlers.

`component.params` maps semantic state into geometry parameters. Without it the runtime uses state directly; provide it for array/primitive state or whenever geometry needs a different shape. The existing worker preview synchronizes params after methods and restores previous state on a failing update. Programmer hosts should do equivalent synchronization at their own lifecycle boundary.

## Studio

Open **`/math#language`**. Choose Local Hermes or Codex in the TypeScript designer. Type a change or click **Dictate** to transcribe on this computer; review the transcript and choose **Generate preview**. The designer receives the current TypeScript and compiler/preview feedback, then returns complete source with no tools. The bridge type-checks before committing against the starting draft revision. Invalid, stale or cancelled proposals preserve the draft. Accepted edits automatically compile and run in the existing network-disabled preview. Undo restores the previous draft unless newer edits have superseded it.

You can also edit source directly or open a `.glyph.ts` file/example and choose **Type-check & compile**. Editable drafts may be incomplete. Compiling or prompting first synchronizes the TypeScript draft using its own revision; the pure `/api/language/compile` endpoint still changes no saved state. New remote drafts never replace unsent local edits. Diagnostics include source line and column. Try a discovered method using JSON. **Export module** downloads portable JavaScript; **Export TypeScript** keeps the editable module.

After the exact current source has a successful browser preview, name it and choose **Save TypeScript component**. **Update loaded component** explicitly replaces the selected saved component. Save new creates a separate variation. Each version 1 `kind:"typescript-component"` preset includes id, name, description, TypeScript `source` and `compiled` (previewSource, moduleSource, manifest). The server re-compiles that exact source and rechecks draft/library revisions after compilation before saving atomically in private `.runtime/typescript.json`. A direct API save verifies compilation, not a browser preview attestation. Saved source and compiled artifacts can be reloaded/exported; method calls change only the running preview, not source defaults. The design system at `/design` and `glyph_studio_library` list these components; a known component id reads its source and compiled module.

The additive authenticated API is `GET /api/typescript`, `POST /api/typescript/draft` with `{source,expected_revision}`, and `POST /api/typescript/save` with `{preset,expected_revision,expected_draft_revision}`. The server produces `compiled`; clients do not supply it. Standalone authoring panels can use additive `POST /api/typescript/create` with `{preset,expected_revision}` after their exact-source preview. This insert-only operation rejects an existing id, rechecks the library revision after compilation, and leaves the shared TypeScript draft unchanged. Existing draft/save semantics and stored v1 components are unchanged. Generation uses the existing `/api/agent` target `typescript` with source_ts proposals. No new model, shell permission or tool grant is added. Local Hermes remains loopback-only; Codex uses the existing signed-in account connection and receives the current source/prompt.

**Use in source workshop** remains an optional bridge to JavaScript-only presets. It copies compiled JavaScript into the old workshop, protects unsent JavaScript edits and detaches the previously loaded preset identity. Saving a TypeScript component now retains editable source directly, so this copy step is unnecessary for the normal TypeScript workflow. All existing JavaScript programs and v1 program presets continue loading unchanged. Older releases don't read the new separate TypeScript library.

Repository coding agents can also use the [repository authoring skill](../.agents/skills/glyph-author/SKILL.md) and CLI. A registry installer and shadcn-style project import remain future work.

## Boundaries and checks

Portable v1 components are one self-contained source module, importing only `@glyph/author`. The compiler supplies ES2022 types without browser/Node globals. External module imports, reference directives, dynamic imports and `require` are rejected; it reads only the source, maintained author declarations and pinned TypeScript standard libraries. It never imports or executes the authored module. This portability boundary does not prove function purity or make arbitrary trusted application code safe to run in the page.

The authenticated same-origin dev-server endpoint `POST /api/language/compile` accepts `{source,filename?}` and returns `{ok,diagnostics,...artifacts}`. It changes no saved state. Compilation uses one worker at a time, a 64 KB source/output limit, 128 MB old-generation limit and 8-second timeout. The studio preview keeps its existing 12,000-point and worker compute bounds. Exported application code runs with its host's privileges; inspect it and choose the appropriate host. Type assertions, `any` and TypeScript suppression comments can weaken static checking; runtime contracts remain authoritative.

Run `node test-language.cjs` for type/emit/consumer tests and `node hermes/test-language.cjs` for authenticated API checks. `node hermes/test-typescript-agent.cjs` checks both proposal providers, async compilation/cancellation and source-preserving library saves. `npm test` includes all three. Sample audits prove finite selected frames, not continuity, physical accuracy, formal correctness or performance. Type declarations describe the current API but do not replace runtime vector, layer-budget and rendering validation.

## Image-surface definitions

`defineImageSurface<Props,State>` adds typed UV → XYZ and per-cell RGB callbacks to the same component language, props/state/method contracts and source library. Images are local resources rather than embedded source assets. See [image component authoring, runtime imports and semantic tools](component-authoring-interface.md).
