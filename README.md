# Glyph Studio

A local tool for reproducible 3D glyph animations. Compose sparse shells, text signals, flickering glyphs and cubic Bézier ribbons, with independent geometry and motion. The included Zenith / Open Consultancy scene uses a dim cross sphere and a thin cyan text ring rotating in opposite directions.

## Work tracking

DevGraph is the canonical tracker: **Front-end tools and component libraries** (`frontend-tools-components`) → **Glyph component library** (`glyph-component-library`) → **Functional content components and responsive handoffs** (`glyph-functional-handoffs`). Arena placement and a separate ongoing-work kind remain open organizational decisions.

## Compiled component language

Author components in TypeScript (`.glyph.ts`) with checked props, runtime contracts, custom geometry and typed pure methods. The compiler emits portable JavaScript factories for the existing runtime, with no compiler shipped to visitors. Open [typed authoring in the studio](http://127.0.0.1:8788/math#language) to prompt or dictate an edit, compile, preview and save/export editable components.

```sh
npm ci
npm run compile -- language/examples/signal-shell.glyph.ts --out-dir generated
```

See [language/API and deployment limits](docs/language.md) and the repository [Glyph authoring skill](.agents/skills/glyph-author/SKILL.md). Atomic design classification is optional metadata; a shadcn-style installer is not part of this version. Existing JavaScript source presets keep working.

## Functional component handoffs

Open **http://127.0.0.1:8788/flow** after starting the dev server. Glyph Flow adds optional native components that accept structured content, validate input/output contracts, organize content through pure function hooks and animate immutable data copies between components. The receiving component chooses its own structure and commits only after arrival. The demo includes a draggable obstacle, a moving receiver, different signatures and invalid-input rejection.

Use the separate `dist/glyph-flow.js` module; the original player payload and saved scenes stay unchanged. See [the API, delivery semantics and current limits](docs/functional-components.md).

## Embed it as a Web Component

The default renderer is now WebGL2 with GLSL shaders and a glyph atlas, with Canvas 2D as a fallback. A standalone component attaches normal HTML content and buttons to points in the scene:

```html
<script src="glyph-player.js" defer></script>
<glyph-scene src="scene.json" geometry="wasm">
  <glyph-anchor object="shell" position="1.3 0 0">
    <button>Open a conversation</button>
  </glyph-anchor>
</glyph-scene>
```

Copy the player and scene JSON; include `glyph-core.wasm` next to the player when using `geometry="wasm"`. Omit that attribute for the smallest initial payload. The optional Rust module compiles geometry once per load/edit; GPU shaders animate it without per-glyph JavaScript work. No editor or agent runtime is shipped to visitors.

See [component API, constraints and performance notes](docs/web-components.md). With the dev server running, open [the component demo](http://127.0.0.1:8788/components.html) or [the browser benchmark](http://127.0.0.1:8788/benchmark.html).

## Run the dev server

Requires Node.js 18 or newer. The shipped browser player has no npm dependencies and needs no build step. TypeScript authoring uses a pinned development-only compiler; run npm ci to enable it.

```bash
git clone https://github.com/ZenithResearch/glyph-studio.git
cd glyph-studio
npm run dev
```

- Composer: http://127.0.0.1:8788/
- Zenith: http://127.0.0.1:8788/zenith
- Betta study: http://127.0.0.1:8788/betta
- Horse study: http://127.0.0.1:8788/horse
- Anima animal lab: http://127.0.0.1:8788/animals

The server binds to `127.0.0.1` only. Edit `dist/` and refresh the page. The authenticated local bridge saves the working scene in `.runtime/scene.json`; a first run starts with the Zenith preset. Both views show the same live scene. Choose another preset in the composer to explore the other geometries.

## Betta study

A separate violet glyph fish, with a rounded body, a broad caudal fan, and independently rippling dorsal, anal and pectoral fins. Drag to turn it, pause the motion, restore its profile, or save a transparent PNG frame. Reduced motion starts the study paused.

`dist/betta-geometry.js` generates 4,755 seeded glyph instances from an ellipsoid, a scalloped fan and cubic Bézier fin patches. `dist/betta.js` animates those static instances in GLSL with one WebGL2 draw call, a 30 fps ceiling, a 12-second loop and a device pixel ratio capped at 1.5. The animation sleeps while paused or hidden. There are no libraries, model calls or image assets. It needs WebGL2.

This study has its own procedural geometry and does not change the v2 recipe contract or your working Zenith scene. The Hermes scene functions currently edit the composer and Zenith recipes; the fish is edited in its two source files. Seed and frame reproduce geometry and motion; pixels also depend on the font, browser and viewport.

## Anima animals

The [animal lab](http://127.0.0.1:8788/animals) builds out Anima’s six identities: paired fish, jellyfish, ray, koi, sea angel and betta. Each has its own anatomy and swimming pattern, with hover/roaming behavior, three detail levels, glyph/particle surfaces, directional light and a PNG frame export. The reusable `<glyph-animal>` component runs independently of the editor and agent. See [embedding, movement research and limitations](docs/animal-studies.md). These are kinematic interpretations; the implementation does not simulate fluid forces.

## Prompt changes with local Hermes

Stop the plain dev server, then run:

```bash
npm run dev:agent
```

This starts the same editor with an on-device Hermes designer. It requires an installed [Hermes Agent](https://github.com/NousResearch/hermes-agent), [llama.cpp](https://github.com/ggml-org/llama.cpp), Python 3.10 or newer, and local model weights. No weights are downloaded or included in this repository. The default is `~/Models/Qwen3.5-9B-Q4_K_M.gguf`; see [local model and plugin setup](hermes/README.md) for other paths and endpoints.

The Zenith prompt box supports Apply change, Stop, and Undo. The scene worker exposes nine studio functions; the flow worker exposes five flow functions, uses a dedicated `.hermes-home`, and blocks non-loopback network connections. It does not use your hosted model credentials. Each prompt reads the current scene; chat history is not retained. Local inference may take about a minute, especially for the first prompt.

## Studio Designer profile

Both connections load the same maintained identity and six skills: scene composition, geometry and paths, animal motion, reproducibility/review, functional flows, and TypeScript components. Scene composition and review load for scene turns; flow turns load the flow skill, and TypeScript turns load the TypeScript skill. The other skills load for matching scene briefs. Open **Studio Designer · profile & skills** in either prompt panel to inspect the role, skills and current provider’s tools. The profile uses the saved scene or flow, without cross-turn chat memory.

See [the profile, skill routing and tool boundary](docs/studio-designer.md). Animal references can inform a plan; their procedural source is not editable through scene recipes.

## Prompt changes with Codex

Codex is an additional designer in the studio’s **Prompt** tab and the Zenith prompt panel. Local Hermes remains available in the same **Designer** picker. With an installed, signed-in Codex CLI:

```bash
npm run connect:codex
npm run dev
```

Use `npm run dev:agent` instead to run both Codex and on-device Hermes. The connection command checks Codex sign-in and stores only its executable path and optional model choice in private `.runtime/codex.json`; it does not copy credentials or alter your Codex configuration. Add `-- --binary /absolute/path/to/codex` if it is not on PATH. An optional `-- --model MODEL_ID` selects a model you already have access to; otherwise the CLI default is used.

Selecting Codex sends the prompt and current built scene (or current flow on `/flow`) to your signed-in Codex account. It proposes a complete scene in a bounded, ephemeral CLI run. The local bridge validates that scene and applies it atomically only if its starting revision is still current. Codex can use four read-only studio MCP tools for scene reads, directive compilation, library lookup and analytic audits. Its model gets no bridge token; the private MCP adapter reads that credential locally. The run disables shell, browser, apps, plugins and hooks and uses a read-only sandbox. Failed, cancelled or stale proposals do not mutate the scene. Undo rejects intervening edits after a Codex change. Both designers share one job slot so they cannot edit simultaneously.

Requests without a `provider` still use Hermes, preserving older clients. The on-device Hermes worker remains loopback-only. The v2 recipe format and animal components are unchanged. See [Codex connection and request contract](docs/codex-connection.md).

## Shared design system

Open [the design library](http://127.0.0.1:8788/design) for 10 object presets (including mapped ribbons, helices and spirals), 9 motion choices, 4 materials and 8 component behaviors. Preview, combine motion with material/content, download baked recipes, append an object to the current scene, or apply layout/receiving settings to a selected flow component. Shared color, spacing, type and timing tokens are included. The Studio Designer discovers the same catalog; the core player stays unchanged. See [presets, API and compatibility](docs/design-system.md).

## Component interfaces and flow design

[Glyph Flow](http://127.0.0.1:8788/flow) now supports programmer-owned named methods and typed results, such as `source.api.add(record)`. Components own state, handlers, contracts, native HTML and visual organizers. The shared transport animates method input and commits on arrival. Programmer subclasses and custom pure handlers work through the same API.

**Shuffle source** reorders the real array with seeded geometry motion. Source geometry settings can shatter overfull words into letters over the sphere, and re-form them without changing their records. The array strip displays the committed order.

Words in Source field are clickable: their letters travel to Category clusters, pass through its own receiving process, then settle under their category. The source retains its copy. The flow page includes a native word form with hopping letters and a configurable receiving animation, a method console, a JSON flow editor, and prompt editing with Hermes or Codex. Designers can create/edit components, interfaces, contracts, layouts and connections using registered strategies, or queue animated method calls. Flow edits are staged and revision-checked; a call is delivered only after browser receipt. The saved scene remains separate. See [interfaces, protocol, document format and boundaries](docs/functional-components.md).

## Scene model

- **Surfaces:** sphere, torus, cylinder, plane, or wave.
- **Mapped glyphs:** grid, band, seeded scatter, or a surface Bézier curve, attached to a named surface.
- **Independent objects:** free 3D Bézier ribbons and screen-space rain.
- **Independent behavior:** transforms, rotation, flow, bob, and hold/flicker/stream glyph changes.

Scenes are seeded JSON recipes. The same recipe and frame reproduce geometry and characters; identical pixels additionally require a fixed font, renderer, browser and canvas size. Whole-number turns and flows close the animation loop. The [agent guide](dist/agent-guide.txt), [schema](dist/scene.schema.json), and [presets](dist/presets) describe the contract.

```text
loop 12s; seed 42
body: shape torus; radius 0.95; tube 0.42; rotate x 1
code: glyphs; on body; pattern grid; count 420; flicker 8; white
telemetry: glyphs; on body; pattern band; text "SIGNAL / "; flow -1; mint
energy: bezier; rainbow; flow 1; size 7
```

## Validate and export

```bash
npm test
npm run build
```

Exports are written to ignored `releases/`: standalone composer, Zenith, Betta and Anima animal HTML, the Zenith JSON recipe, and portable source/plugin ZIPs. `python3 build.py --output /absolute/directory` chooses another export location. Building needs only standard-library Python.

Optional native plugin validation, using Hermes' virtualenv Python:

```bash
/path/to/hermes/.venv/bin/python hermes/test-native.py
```

## Source layout

| Path | Purpose |
| --- | --- |
| `dist/` | Browser source, rendering engine, schema and presets |
| `hermes/bridge.cjs` | Local dev server and validated scene functions |
| `hermes/agent-worker.py` | Restricted on-device Hermes turn |
| `hermes/plugin/glyph-studio/` | Reusable Hermes plugin and skill |
| `hermes/start.py` | Local model and editor launcher |
| `player/` | Dependency-free Web Component and WebGL2 player source |
| `rust/glyph-core/` | Optional, allocation-free Rust/Wasm geometry compiler |
| `scripts/` | Player build and geometry benchmark |
| `build.py` | Standalone exports and portable packages |

This project runs independently of GPT Sites. Private runtime state, tokens, local Hermes homes and model weights are ignored by Git and excluded from exports. Public source does not include your working scene or agent conversations.


### Prompt-created presets and local dictation

Open [Preset Workshop](http://127.0.0.1:8788/presets) to ask the Studio Designer (local Hermes or Codex) for new objects or animations. Both providers edit a separate revision-checked draft. Preview it, name it, choose Object or Motion, and click **Save new preset**. Saved entries also appear in the [design system](http://127.0.0.1:8788/design). Reopen a copy for refinement, apply to the current scene, or export portable JSON. See [preset and voice contracts](docs/preset-workshop.md).

Every designer prompt field includes **Dictate**. It records only after a click, stops after 59 seconds, transcribes through local Whisper, and inserts text for review without sending the prompt. Connect an existing Python environment containing `openai-whisper` and a local `.pt` model:

```sh
npm run connect:voice -- --python /absolute/path/to/venv/bin/python --model /absolute/path/to/tiny.pt
```

`ffmpeg` must be installed (`--ffmpeg /absolute/path/to/ffmpeg` overrides detection). Setup downloads nothing. Microphone permission belongs to your browser. Audio is temporary and removed after processing. Your selected designer provider receives text only when you submit. Dictation runs in the local dev server; standalone HTML previews remain offline without agent or recording services.


### Local capture and deformable surfaces

The direction is to create reusable Glyph components shaped to the individual person’s face. Face-shaped mask design is an intended use case: capture the geometry, author the standalone mask or component, then reuse it. Applying it to a live face or virtual try-on comes later. See [goal and intended outputs](docs/capture-surfaces.md#goal-and-intended-outputs).

Open [Capture surfaces](http://127.0.0.1:8788/math#capture) for the default **Guided camera face scan**. Start the local camera, calibrate the front view, then hold the prompted front/left/right/up/down views. Detected points and the projected fitted mesh overlay the camera; observations accumulate into one stable head-space mesh. Review the held shape by area, then explicitly accept it to end calibration. Pausing the camera retains the session for resume; additional passes can refine areas that need work. Export the 468-vertex/880-triangle mesh as PLY or retain it with 9,494 glyph samples, confidence and provenance in surface JSON. New faces omit the cap across the inner lips and sample the nose more densely. Manually marked visible nose/skin dots, tongue tips and tooth edges can be tracked locally as 2D image features; this does not reconstruct oral anatomy or add measured depth. All inference and fitting stays on this device. No face image is uploaded or saved to studio libraries.

After reviewing, accepting or pausing a scan, **Calibration replay** lets you watch the mesh evolve from its initial estimate through each accepted fit. Play/pause, scrub, jump between views, change speed, and save/reopen geometry-only replay files locally. The final asset stays intact; older scans without history cannot be replayed. See [mesh replay](docs/capture-surfaces.md#replay-the-calibration-mesh).

**Shape review / evaluation feedback** highlights the selected face area and records Matches / Needs work / Cannot judge against the exact mesh. Automatic regional image-fit diagnostics stay separate from human labels. All areas must be reviewed as matching before acceptance; additional fitting invalidates stale judgments. Save geometry-only evaluation JSON locally for analysis, with no camera recording or upload. See [shape review and evaluation data](docs/capture-surfaces.md#shape-review-and-evaluation-feedback).

Choose **Create mask from this face** to author a standalone full-face, eye-band or lower-face digital mask from the held geometry. Edit openings, glyphs, color patterns, surface lift and wave separately from the captured fit. Save/reopen editable mask assets, export the indexed mesh, or compile and export a reusable Glyph TypeScript/JavaScript component with typed sculpt/reset methods. The component runs without a camera or capture model. See [standalone mask authoring](docs/capture-surfaces.md#create-a-standalone-mask-and-glyph-component).

The optional `glyph-capture.js` reuses Program geometry, the six-float point-buffer ABI, separate per-point RGB and existing player lifecycle. Scan fitting uses weighted multi-view XY reprojection with estimated head poses, scale/translation registration and a regularized initial shape prior; it does not replace the scan with each frame or fuse later model Z as measured depth. Camera intrinsics and depth remain estimated and units arbitrary. This is constrained landmark reconstruction, not measured-depth scanning, dense stereo, complete-head capture or Gaussian-splat training. **Live face / photo estimate**, **Photo relief (existing)**, source photo colors, jaw/smile/blink morphs, geometric color fields and PLY imports remain available. Shared typed `express` and `illuminate` methods do not start capture or expose face samples. Run `npm run setup:tracking` once in a fresh checkout for verified local MediaPipe/Wasm assets; runtime uses no CDN. Multiple added photos and audio lip synchronization remain future work. See [capture architecture, API, research and limits](docs/capture-surfaces.md).

### Programmable math and component logic

Open [Math & logic lab](http://127.0.0.1:8788/math) for code-defined surfaces, mapped paths, independent composites and a typed component that deforms geometry on receipt. The optional `glyph-program.js` API accepts ordinary functions, analytic/numeric derivatives, nested mat4 transforms, deformations and direct typed-buffer writers. Component interfaces own their methods, handlers, organizers and custom transition callbacks. Registered behaviors can declare typed `params` rather than only use predefined setting names.

Read [the programmer API](docs/programmable-geometry.md) and [authored examples](dist/math-examples.js). These are application modules a coding agent can edit and test. Existing scene/preset JSON stays compatible; it does not serialize or execute function bodies. CPU math sampling feeds the existing WebGL2 instancing pipeline, with Canvas fallback. Custom Wasm writers can fill the buffer ABI; arbitrary JS is not automatically compiled into Wasm/GLSL.


### Prompt → program → reusable preset

Open `/math` to ask the Studio Designer (local Hermes or Codex) for custom geometry **and component logic**. Run the isolated source preview, exercise its discovered typed methods, then save a new code preset or update a loaded one. The source editor supports direct edits and repair prompts. Saved presets keep surfaces, paths, composites, interfaces, handlers, organizers and transitions together; export them as ES modules. See [source authoring and isolation](docs/programmable-geometry.md#prompt-authored-source-presets). Existing JSON presets and live scenes remain separate.


### Shared Component Interface

Choose **Component interface** on `/`, `/flow` or `/math` to discover component addresses, browser-local indexes, semantic descriptions and typed methods. Inspect state, locate an element and invoke it with a receipt. Browser agents get matching WebMCP discovery/describe/invoke tools when supported; other integrations can use the JSON manifest or `window.glyphComponentAgent`. Programmers control exposed methods and descriptions through an optional directory adapter. See [the protocol and adapter API](docs/component-agent-interface.md).


At `/math#shared-interface`, a word field and sorted archive independently discover matching methods, exchange a typed packet, and return an acknowledgement. Form input, browser-agent calls and peer calls use one Component Interface. `GlyphComponents.Directory.connect(address)` provides bound endpoints; `.call(peer, method, payload, options)` uses the same dispatcher as `.invoke`. [Shared interface and example](docs/component-interface.md).

### Image surfaces / cell colors

The normal [component library](http://127.0.0.1:8788/components#image-surfaces) maps local image pixels into individual glyph-cell RGB colors on planes, bends, ripples, folds, luminance relief and perspective illusions. The optional `glyph-image.js` module also accepts custom surface and cell-color math. See [image surface API](docs/image-surfaces.md).

## Horse study

Open `/horse` for a white-gold and ember glyph horse with front, left, right and rear views. It starts with a 5.6-second approach toward the camera, then continues its 0.8-second gallop at the near mark. **Run towards me** replays the approach. View buttons hold the horse at a fixed distance; Stand switches to the reference pose. **Fire portrait** frames the head and streaming mane in profile. Pause, pace, drag-to-orbit and transparent PNG export are available. Reduced motion starts paused.

`horse-geometry.js` generates seeded surface glyphs. `horse-motion.js` contains the CPU and GLSL three-bone leg chains, head nod and streaming flame motion. `horse-player.js` reuses the animal renderer's instanced atlas architecture and lifecycle, with no external assets or dependencies. The stride is art directed. `node test-horse.cjs` verifies geometry, unit normals, poses and loop closure at all three densities.

Embed the geometry, motion and player scripts in that order, followed by `<glyph-horse running behavior="approach" style="display:block;height:600px"></glyph-horse>`. `setView(yaw)`, `restart()`, `resetView()` and `saveFrame()` are available. The approach ends at the near mark; it does not wrap back into the distance.

The horse Soundtrack control accepts a local MP3, loops it with the run and follows pause, standing, pace, visibility and replay. The selected file is saved in IndexedDB in this browser on the same origin, and restored after reload or closing the tab. Restored audio starts off until Sound on is pressed. Remove audio deletes the saved copy. Storage failures leave the file available for the current visit and are shown in the status. It is not uploaded or bundled into exports. The Monty Python excerpt is not included.
