# Component authoring interface

The studio uses one TypeScript compiler, one revision-checked source library and one isolated preview. Image surfaces participate through `defineImageSurface`, rather than a second image-only language or a separate preset format. UI, native Hermes tools and an opt-in MCP scope call the same authenticated local services. Source proposal workers remain tool-free: they propose a complete module and the bridge compiles it before applying it against the starting draft revision.

## In the studio

Open `/math#language`, choose **Start image-surface component**, then type or dictate a prompt. The local Hermes and connected Codex options use the same maintained declarations, image-sheet example and TypeScript skill. A successful proposal automatically compiles and previews. Exercise its methods and then choose **Save TypeScript component** or **Update loaded component**. Library entries retain editable source and compiler-produced module/manifest; image components are identified as image surfaces in `/design`.

The local preview image is downsampled to at most 11,000 cells and sent only into the opaque-origin, network-disabled preview worker. The designer receives source, prompt, declarations and text-only diagnostics, never the image buffer. Resetting the sample or selecting another local photo reruns the source. Image pixels and file names are not added to the source, model request or saved preset. Components reuse a new image supplied by the consuming project. Dictation uses the existing on-device transcription path and is reviewed before submission.

## Language and runtime

Read [the maintained declarations](../language/author.d.ts), [the image-sheet example](../language/examples/image-sheet.glyph.ts) and [image surface limits](image-surfaces.md).

- `surface(u,v,cell,props) → Vec3` defines XYZ using normalized image UVs and physical width/height/aspect. Each cell has stable `id,index,row,column,u,v`, source `color`, luminance, depth, clock and typed-buffer Program params. Ordinary TypeScript math is available.
- `colorField(cell,props) → Vec3` assigns RGB channels in [0,1] directly to a cell; omit it or return `cell.color` to retain image colors.
- `render` or `render(props)` configures glyph elements, size, camera, loop and depth. `component` uses the existing typed state, pure methods, organizer, motion and params contract. Geometry and color can respond to different methods.

Compile with `npm run compile -- language/examples/image-sheet.glyph.ts --out-dir generated`. A consuming application loads the generated module and existing runtime modules:

```js
import {create} from './image-sheet.mjs';
const image = GlyphImage.fromPixels(imageData, {columns:96});
const product = create(GlyphProgram, GlyphFlow.core, {depth:.6,tint:0}, {
  imageAPI:GlyphImage, image
});
const frame = product.sample(.25); // includes image RGB; program.sample is geometry-only
renderer.setPointBuffers(frame.descriptor, frame.buffers, frame.colors);
renderer.render(frame.descriptor, .25);
```

For a native component, first assign its local `.image`, then call `element.installComponent(create,{flowCore:GlyphFlow.core,props})`. It renders the compiled math and RGB using the normal lifecycle. `.interface` describes its method contracts, `.state` returns a snapshot and `.invoke('illuminate',.8)` validates the payload/result, commits state and updates the parameterized color field. Invalid results preserve state/params. Calling `.configure()`, assigning a new image or replacing `.options` returns to the normal preset API. A component-directory adapter can expose those same methods using the existing shared interface; the image element does not automatically register a page address.

Source-only exports need `glyph-player.js`, `glyph-program.js`, `glyph-image.js` and Flow core (available in `glyph-flow.js`). They do not need the compiler, editor, model or camera. Custom math is sampled into typed buffers; this does not compile arbitrary TypeScript to Wasm or GLSL.

## Semantic tools

The maintained registry is [component-tools.json](../hermes/plugin/glyph-studio/component-tools.json). It includes descriptions, closed input schemas, bounds, required fields and read/write annotations. The authenticated receiver validates arguments and versions; annotations describe behavior and do not grant authority.

| Tool | Result and effect |
| --- | --- |
| `glyph_component_schema` | Read declarations, image example, callbacks/limits and this tool catalog. |
| `glyph_component_read` | Read draft + draft/library revisions and component summaries; a known id returns its source and module. |
| `glyph_component_compile` | Read-only parsing/type checking; diagnostics or compiled source/manifest. No code execution or visual attestation. |
| `glyph_component_draft_update` | Compile a complete source proposal, then replace only the exact expected draft revision. Returns the new draft and manifest; does not save a preset. |
| `glyph_component_save` | Compile and save the exact current draft against both library and draft revisions. Omit id for a variation, supply an existing id to update. Returns saved id/revisions, `validation:'compiled'`, `visualReview:false`, `imagesSaved:false`. |
| `glyph_designer_prompt` | Start a text prompt job against the current TypeScript draft, using local Hermes by default or explicit connected Codex. No automatic save. |
| `glyph_designer_status` | Read connection/job status. Complete means compiled/applied draft, not previewed/saved. |
| `glyph_designer_cancel` | Stop only the exact still-running TypeScript job id. |

Compile failures return diagnostics without replacing the source. Stale writes return `revision_conflict`; reread and reconcile rather than overwriting. The compiler accepts incomplete manual drafts via the existing editor API for repair, while proposal tools require successful compilation before replacement. One compilation runs at a time (`compiler_busy`); wait for it before retrying. Preview runtime failures/infinite loops stop the worker and preserve the saved library. Save through the UI after an exact successful preview. Direct tool saves attest compilation only; callers must not claim visual review they did not perform. No tool returns camera data, images, credentials or shell access.

## MCP and native Hermes

The existing private stdio adapter has an explicit `components` scope:

```sh
GLYPH_STUDIO_CONNECTION="$PWD/.runtime/connection.json" \
GLYPH_STUDIO_SCOPE=components node hermes/studio-mcp.cjs
```

This exposes the eight tools above and forwards calls to `/api/tool` through the owner-private loopback connection file. Add this command/environment to a chosen MCP client when desired. The normal default MCP adapter retains its six read-only scene/flow tools; Codex proposal workers do not acquire these mutation tools automatically. No new listener, public gateway or model connection is created by the MCP adapter.

Native Hermes registers the same schemas in the separate `glyph_components` toolset. To enable it in an explicitly selected existing home, use `hermes/attach.py --home /absolute/home --connection /absolute/connection.json --replace --components`. This preserves the provider and other enabled plugins, backs up existing managed files and changes only the selected platform toolsets. The studio's prompt UI works without adding this toolset to the constrained proposal workers.

MCP is the interoperability adapter; the source language, compiled functions, component contracts and shared service remain usable without it. The tool registry follows MCP's [tool description/input-schema conventions](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

Compatibility: existing `defineGlyph` modules and saved `typescript-component` records keep their format and behavior. The compiler adds optional `componentKind` metadata and image runtime dependency for newly compiled image definitions. Old preview runtimes without the image resource adapter cannot execute these new image components; use the declared runtime modules together. Photos are intentionally not part of portable presets.

For runtime photo receipt, attach `GlyphImage.photoBehavior(product)` or use the native image element’s `receivePhoto` / `appearanceAdapter` APIs. This is a host appearance resource, separate from pure TypeScript state handlers. It commits photo-derived RGB on existing cells without rebuilding geometry or deleting typed methods. The component directory accepts an opaque staged local photo handle; source editing and saved presets contain no photo pixels. See [photo behavior](image-surfaces.md#receiving-a-photo-as-behavior).

The language also exposes `photoTransition` (duration/mode/stagger/easing and optional typed sample callback) for prompt-designed color receipt. The Studio executes it in the same isolated worker and can replay local photo receipt before saving the exact TypeScript source. The component schema response includes its semantics and maintained declarations. See [transition authoring](image-surfaces.md#flowing-photo-colors-and-prompt-designed-transitions).
