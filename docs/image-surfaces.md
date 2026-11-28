# Image surfaces

Open `/design#image-surface` for the first-class **Image surface** molecule and reusable **Image color** appearance behavior. The standalone embed demonstration remains at `/components#image-surfaces`. Choose a local PNG, JPEG or WebP, a surface preset, depth and viewing angle. Images are decoded in the browser. The component does not upload them or call a model.

Each retained cell has a stable grid `id`, normalized image `u,v`, and its own source RGB. Those colors feed the renderer's per-point color buffer. The source image is not placed over the surface as a texture or mask: a glyph atlas supplies the shape of each dot, square, cross or character, and image RGB supplies its color. Existing depth fading and translucent glyph compositing still affect the displayed brightness.

The plane's physical width/height follows the image aspect ratio; cells use image-space centers with top-left UV origin. Colors use nearest-pixel sampling. Alpha below the cutoff omits a cell; partial alpha is not a per-cell opacity channel. Geometry can change without changing cell IDs, UVs or source colors.

## Embed

Copy `dist/glyph-player.js`, `dist/glyph-program.js` and optional `dist/glyph-image.js`. No face capture, tracking, editor, model, TypeScript compiler or framework dependency is needed at runtime.

```html
<script src="glyph-player.js" defer></script>
<script src="glyph-program.js" defer></script>
<script src="glyph-image.js" defer></script>
<glyph-image-surface id="art" paused role="img"
  aria-label="A colored image bent into a three dimensional sheet">
</glyph-image-surface>
```

```js
const component = document.querySelector('#art');
component.options = { preset: 'bend', depth: .8, characters: '●', size: 9 };
await component.loadFile(fileInput.files[0], { columns: 96 });
component.setView({ yaw: Math.PI / 4, pitch: .1, distance: 5 });
```

`.loadFile()` accepts PNG, JPEG and WebP blobs up to 32 MiB / 16 megapixels. Decode runs locally using `createImageBitmap`, respecting its default image orientation. Newer loads, `.cancelLoad()` and disconnect invalidate pending older decodes. A failed decode preserves the current image. WebGL2 and Canvas use the same RGB buffers. Pause, seek, reduced motion, visibility, disconnect and context recovery follow the Program component.

For an already decoded `ImageData`, use `GlyphImage.fromPixels(imageData, {columns, rows?, alphaCutoff:128})`, then assign `.image`. Defaults derive rows from image aspect to approximate square cells; sampling above 24,000 cells, 512 rows/columns or extreme 1:32..32:1 aspect ratios rejects before allocation. Choose fewer columns or explicit rows for tall images. `.configure({image,options})` validates a complete replacement before installing it. Options replace rather than merge. Static built-in geometry is cached; animation or a custom surface is sampled per frame.

## Presets and custom math

`GlyphImage.presets` lists eight reusable presets: `plane`, `bend`, `ripple`, `fold`, `relief`, `anamorphic`, `sphere`, `torus`. These live in the optional image component, separate from v2 scene JSON presets. `depth` is 0..1.5. `animate:true` advances ripple/illusion geometry using deterministic loop phase; `.play()` enables playback. Bend, plane, fold and relief are static shapes. The UI's optional cyan field changes cell colors independently.

`relief` uses luminance as a depth choice; it does not estimate or measure real geometry. `anamorphic` compensates XY by `(5-z)/5`, so the image's projected cell centers align with a flat plane from the reference camera `(yaw:0,pitch:0,distance:5)`. Side angles reveal the corrugated shape. It aligns positions, not lighting or glyph footprint. This is a colored point/glyph surface, without filled triangles or opaque mesh occlusion.

```js
const image = GlyphImage.fromPixels(imageData, { columns: 96 });
component.configure({ image, options: {
  depth: .6,
  surface: (u, v, c) => [
    (u - .5) * c.width,
    (.5 - v) * c.height,
    c.depth * Math.sin(u * Math.PI * 6 + c.phase * Math.PI * 2)
  ],
  colorField: c => c.column % 8 === 0 ? [0, 1, .8] : c.color
}});
component.play();
```

`surface` accepts a synchronous normalized-UV function or a `GlyphProgram.Surface`; custom Surface domains are remapped from UV. It receives Program phase/time/seed/random/params plus cell index/id/row/column/UV/source color/luminance and physical width/height/aspect/depth. It must return finite XYZ. `colorField` receives the same cell/clock data and returns RGB in [0,1]. Source cells and source RGB are frozen. Invalid callbacks reject installation; later invalid frames pause and emit `glyph-error`. Callbacks are trusted application code, never evaluated from image metadata.

For use outside a Web Component, `GlyphImage.createProgram(GlyphProgram,image,options)` returns `{program,sample(phase)}`. Pass the returned frame's `descriptor`, `buffers` and `colors` to `renderer.setPointBuffers()`. The underlying Program is geometry-only; use the bundle's `.sample()` to include image RGB. Built-in frame buffers are reused; copy them if retaining historical frames. Raw BufferGeometry attachments accept XYZ anchors, not continuous `u,v` anchors.

## Verification

`node test-image-surfaces.cjs` checks aspect ratio, UV/RGB identity, alpha omission, all eight presets, exact reference-view cell projection, custom domains, reproducibility and invalid-frame preservation. `/components?image-check=1#image-surfaces` runs real WebGL/Canvas color-output checks, local image decode, stale decode cancellation, native component lifecycle and context restoration.

## Prompt authoring and the component language

Use **Start image-surface component** at `/math#language` to edit surface math and cell RGB from typed or dictated prompts, compile, preview with a local image, and save editable TypeScript components. `defineImageSurface` and the shared optional MCP/native toolset are documented in [component authoring](component-authoring-interface.md).

The [design-system molecule](design-system.md#image-surface-molecule-and-image-color-behavior) also exposes strict data-only definitions, TypeScript export, Studio handoff and `GlyphImage.map` for adding image RGB to an existing UV surface. Sphere and torus wrap image UVs onto closed carrier geometry; their radius is fixed, so depth does not reshape them.

## Receiving a photo as behavior

`receivePhoto` changes a component's **appearance state**, independently of its geometry. It samples the new photo at the existing cells' UVs. Cell IDs/count, positions, original geometry luminance, program instance and installed typed methods remain intact. New aspect ratios stretch into that existing UV domain. Transparent pixels blend over the current colors; they do not remove cells. Receiving commits a complete RGB buffer atomically and advances a revision; `resetPhoto` restores the underlying appearance, including any custom color field. Received colors override that field until reset. Geometry can keep animating.

```js
await imageElement.receivePhoto(localFileOrImageData);
console.log(imageElement.appearanceState); // revision, hasPhoto, cells, width, height
imageElement.resetPhoto();

// Same contract for a person, agent or peer component:
const directory = new GlyphComponents.Directory({scope:'gallery'});
directory.register('art/appearance', imageElement.appearanceAdapter());
const payload = await imageElement.stagePhoto(localFileOrImageData);
const endpoint = directory.connect(directory.address('art/appearance'));
await endpoint.invoke('receivePhoto', payload, {
  requestId:crypto.randomUUID(), expectedRevision:imageElement.appearanceState.revision
});
```

`stagePhoto` returns a local `{photo:handle}` resource; component calls contain this handle, not image bytes or a URL. It retains only bounded sampled RGBA for up to four pending photos. Successful receipt consumes its handle. Decode is local and obeys the same file/pixel limits; cancellation, replacement or disconnect invalidates pending decodes. `appearanceAdapter` publishes closed input/output contracts, metadata state and the component incarnation. The optional shared directory supplies discovery, revision/handle guards and replay-safe receipts. No compiler, face module, server or model is needed for receipt.

For a host that draws buffers directly, decorate its existing image bundle: `const receiving = GlyphImage.photoBehavior(bundle)`. Use `receiving.appearance.offer(imageData)`, `.invoke('receivePhoto',payload)`, and `receiving.sample(phase)`. `.appearance.colors` returns a defensive copy of received per-cell RGB; metadata reads omit those colors. The same decorator wraps compiled image products without changing their methods/params. Defining a new grid/program resets appearance; camera/view/playback changes preserve it. Transient photos/colors are not included in saved component definitions or TypeScript exports.

Try **Send sample photo** or **Receive local photo** at `/design#image-color`. Both call the shared method and expose its contract, state revision and receipt. The existing **Build geometry from image** input deliberately constructs a new image/grid instead. `node test-image-photo.cjs` verifies separation, transparent composition, defensive colors, bounded resources, reset and shared calls; the opt-in browser image checks cover native receipt, rendering, rejection and cancellation.

## Flowing photo colors and prompt-designed transitions

Choose a flow mode, duration and cell stagger in `/design#image-color`, then send a sample or local photo. Only RGB changes. The color clock runs independently of the geometry timeline, including on a paused shape. It pauses offscreen/when hidden, resumes after reconnect and finishes immediately for reduced-motion preferences. A second photo starts from the currently visible intermediate colors. Reset stops the flow and restores the underlying appearance.

```js
imageElement.photoTransition = {
  duration:2.8, mode:'radial', stagger:.7, easing:'smoothstep'
};
await imageElement.receivePhoto(localFile);
// Receipt commits the target color state; visual arrival continues afterward.
imageElement.addEventListener('glyph-photo-progress', e => console.log(e.detail));
```

Modes are `fade`, `sweep`, `radial`, `spiral`, `scatter`; durations are 0..12 seconds; stagger is 0..0.95; easing is `linear`, `smoothstep` or `cubic`. Scatter uses stable cell IDs. For manual deterministic playback use `receiving.appearance.seek(progress)` / `.advance(seconds)`, then `receiving.sample(geometryPhase)`. `appearance.colors` is a defensive copy of the committed target; `displayColors` is the current interpolated RGB; `transitionState` reports progress/activity/duration/mode. Geometry phase and receipt progress are separate arguments/clocks. Legacy `photoBehavior(bundle)` without a transition remains immediate.

At `/math#language`, prompt or dictate the desired transition into the **TypeScript Studio Designer**. `defineImageSurface` accepts `photoTransition`; saved source/compiled modules retain its configuration and custom math:

```ts
photoTransition: {
  duration:3,
  sample(c,p) {
    const delay=c.u*.7;
    const t=Math.max(0,Math.min(1,(c.progress-delay)/.3));
    return t*t*(3-2*t);
  }
}
```

The callback returns a finite blend in [0,1] per cell. Its context includes normalized one-shot `progress`, stable UV/id/index/row/column, and `from` / `to` RGB. Props are the normal typed component props. Runtime forces exact old/new endpoints. Custom callback source executes only in the isolated preview worker during Studio preview. Invalid callback frames preserve the last valid progress/output and stop the native flow; the Studio reports an error for repair. Finite-frame audits are not a proof that arbitrary user math stays valid everywhere.

Use **Flow sample colors into cells** or **Photo to receive** beside the compiled preview to exercise that exact transition, then save/update the TypeScript component normally. Photos are locally downsampled within the existing 12,000-pixel worker budget; prompts, saved presets and exports contain transition source, not photos. Both local Hermes and the connected Codex proposal route receive the maintained declarations/guide. No tool or network permissions are added.

Portable image component definitions optionally include a closed data-only `transition` object; TypeScript exports emit the same settings. Old definitions remain valid and immediate. New transition-bearing definitions need the updated image runtime; custom callbacks live only in source, never JSON. Existing shared receivePhoto/resetPhoto input/output shapes and target-state revisions are unchanged; the published method description clarifies acknowledgement versus visual completion. `test-photo-transition.cjs` checks preset/custom math, interruption, exact endpoints, validation, source compilation and the worker message protocol.
