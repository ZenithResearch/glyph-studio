# Studio Designer

The studio has one maintained procedural motion designer, available through Local Hermes or Codex. The shared source is `hermes/plugin/glyph-studio/designer/`: `profile.json` declares capabilities and skill routing, `SOUL.md` defines voice and disposition, and `WORKFLOW.md` defines scene practice. These are project files, separate from private model settings.

## Skills

| Skill | Focus | Loaded |
|---|---|---|
| `glyph-studio` | Named layers, coherent composition and recipe edits | Scene turns |
| `glyph-surfaces` | Carrier surfaces, UV mapping, independent geometry and cubic paths | Matching geometry/path terms |
| `glyph-biomotion` | Anatomy, distinct locomotion and research/approximation boundaries | Matching animal/movement terms |
| `glyph-review` | Validity, loop closure, density and honest verification | Scene turns |
| `glyph-flow` | Programmer-owned interfaces, contracts, staged flow edits and animated method calls | Flow turns |
| `glyph-typescript` | Editable typed props, geometry, methods, organizers and motion | TypeScript turns |

The target selects the dedicated flow or TypeScript skill. Other scene skill selection matches whole terms, case-insensitively, against the current prompt; naming a scene skill also selects it. Hermes and Codex assemble the same context using Python and JavaScript implementations checked for parity. The plugin packages all six skill folders for normal Hermes discovery as well.

The designer reads the saved scene afresh. Cross-turn conversational memory is off. Durable direction belongs in the maintained profile/workflow or the scene’s named layers and meanings. Zenith’s Shell + Signal aesthetic is contextual, not imposed on every project.

## Tools and execution

In scene scope Hermes receives nine native functions: read, compile, apply, update, add, remove, preview, audit and library. In flow scope it receives five flow functions. Scene writes require the current revision. Its dedicated worker is restricted to the local model and loopback bridge.

In scene scope Codex receives four read-only MCP functions: read, compile, audit and library. In flow scope it receives flow read and validate. It returns a complete candidate recipe; the bridge validates and applies it atomically against the original revision. A revision conflict preserves newer editor changes. The MCP adapter uses a private local connection file, without returning its token. The per-run configuration leaves global Codex settings alone.

`glyph_studio_library` accepts a fixed kind (`profile`, `skill`, `preset`, `animal`) and optional known id. It never accepts a path. Presets return candidate recipes, without applying them. The six animal entries include motion references, anatomy counts and explicit editability limits.

`glyph_studio_audit` checks the saved scene or optional `recipe_json`. It returns validity, loop warnings, point counts, finite frame-zero geometry, seed, loop frames and approximate recipe size. This is an analytic check, not a rendered screenshot or performance measurement. Invalid recipes return `valid:false`; the saved scene is untouched.

The animal library describes the existing Anima components. These tools cannot alter their separate procedural source or research new studies. An animal brief can produce a concrete implementation plan without falsely claiming an animal edit.

## Installation and review

`npm run dev:agent` installs the maintained identity into the project’s dedicated `.hermes-home`. Attaching the plugin to another Hermes home preserves its identity unless `attach.py --designer-profile` is explicitly selected; that option backs up existing identity files. Neither installation switches the globally active profile or copies provider credentials.

Open **Studio Designer · profile & skills** in the studio Prompt tab or the Zenith prompt panel. It shows the shared role, six skills, effective tool boundary and memory behavior. Provider selection still controls where inference happens.

Live profile checks were completed through both providers: each used the profile library and analytic audit tools while preserving the saved Zenith scene at revision 19.

Run `npm test` for engine, API, lifecycle and designer integration checks. Run `hermes/test-native.py` using Hermes’ Python for real plugin registration and dispatch without inference. The packaged source ZIPs include the maintained profile, skills, both context assemblers and MCP adapter; private runtime/profile state is excluded.

## Flow scope

The flow page loads `glyph-flow`, covering component-owned interfaces, contracts, registered handlers/layouts/exports and method invocations. Hermes sees five flow tools and stages a draft before commit. Codex sees two read-only flow tools and returns a structured proposal plus calls. Scene scope retains nine native tools/four read-only tools. The full reusable plugin exports 14 native tools and the generic read-only MCP exports six. Tool lists are selected per target in the worker, and its local adapter rejects cross-target requests. No generated handler source runs in a flow document. See [the flow contract and receipt lifecycle](functional-components.md).

## Shared preset design system

The maintained geometry and composition skills use glyph_studio_library with kind design-system or a focused object/motion/material/behavior ID. Objects return ordinary validated scene candidates, not applied changes. Flow reads include the same behavior presets, with explicit layout/interaction/geometry targets. Flow designers need no extra scene authority to inspect their presets. Preserve existing content and clocks when combining instances, and use the established revision gates when committing. See [the design system](design-system.md).

## TypeScript component scope

At `/math#language`, Local Hermes and Codex return complete TypeScript source proposals with no tools. Both load the maintained TypeScript skill, current source, API declarations and compiler/preview feedback. The bridge type-checks before a revision-checked draft commit. The browser automatically compiles the accepted draft and runs the isolated preview. Invalid, stale or cancelled proposals preserve the draft, and Undo uses the same revision guard.

Every designer panel has its own provider picker, prompt and on-device Dictate control. A transcript is added for review, never submitted automatically. TypeScript components save separately in the shared design system with both editable source and server-produced compiled module/manifest. Existing JavaScript presets and data-only scene/flow targets remain available. See [source persistence and workflow](language.md).

## Image surfaces and semantic component tools

The TypeScript designer can author `defineImageSurface` modules, including custom surface math, independent per-cell RGB and typed methods. The image-sheet starter, local preview image controls and angle slider live at `/math#language`. Source saves preserve editable TypeScript and compiled modules without photos. An optional `components` MCP scope and native `glyph_components` toolset expose eight semantically described read/compile/draft/save/designer operations through the same local service. Default scene/flow and proposal-worker scopes stay unchanged. See [the maintained interface](component-authoring-interface.md).
