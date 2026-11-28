# Local capture and deformable surfaces

Open [/math#capture](http://127.0.0.1:8788/math#capture). Version 0.20 makes **Guided camera face scan** the default. It shows a labeled synthetic preview until you start. Camera observations are calibrated, registered and combined into one head-space facial mesh. The previous single-image estimate, full live per-frame estimate, photo relief, source colors and PLY import remain available.

Choose **Start guided scan**, allow the camera, face forward with a relaxed closed mouth, then choose **Calibrate front**. Hold each prompted view: front, toward the left marker, toward the right marker, chin up and chin down. Six accepted observations fill each view. Cyan camera points show detections; the lime wireframe shows the accumulated mesh projected into the camera. The surface alongside stays in head coordinates while you turn. **Review current shape** holds the fit for area-by-area feedback. **Accept shape + end calibration** freezes the accepted result and releases the camera/worker after all areas match. **Pause tracking + camera** retains an open session, including partial geometry, for review or resume. **Export mesh PLY** writes indexed triangles and observation confidence; **Export surface** retains the dense glyph samples, mesh and scan provenance together.

**Open face photo** switches to **Live face / photo estimate** and runs one-shot local inference. **Photo relief (existing)** retains the authored relief and approximate expression morphs. **Photo / camera colors** retains source appearance without changing the fitted geometry. Region/cell fields, pause, rotation and the independent wave still work. Input sliders commit through the shared typed interface when released.

## Goal and intended outputs

The goal is to create reusable Glyph components whose geometry follows the individual person's face. The captured shape is an authoring foundation: a standalone surface that can become a mask, a glyph structure or another component. Creating that object comes first. Applying it to a live face, virtual try-on and wearing it are separate later use cases.

**Face-shaped mask design** is one intended use case. Start with the person's captured facial surface, then design glyph placement, openings, patterns, color fields and optional motion around that geometry. Source photo colors are optional; a useful component can preserve the face shape with an entirely authored appearance. Keep the captured rest shape available separately from intentional design deformations such as the surface wave.

The intended authoring sequence is:

1. Capture and inspect the person's facial geometry, including nose and lip boundaries and any incomplete regions.
2. Retain a stable surface asset that can be used after capture stops.
3. Author a mask or other glyph component from that surface, using the existing component props, typed methods and geometry/color controls where appropriate.
4. Reuse the resulting component independently of the capture session. Applying the authored component to a live face is a later milestone.

The target is geometry that matches the person's actual face, with appearance authored independently. Current RGB capture provides an estimate toward that target; exact geometric fidelity has not been established. The surface adapter and mesh/JSON exports are implemented foundations. The standalone mask authoring workflow now packages the held face geometry into an editable mask asset and a reusable typed Glyph component.

## Representation and evidence

| Input | Geometry supplied | What it does not establish |
| --- | --- | --- |
| Guided RGB camera scan | Fuses XY observations from five pose bins into a stable 468-vertex / 880-triangle mesh; 9,494 interpolated glyph samples | Sensor-measured depth, calibrated lens intrinsics, metric scale, dense photogrammetry, a complete head or hidden detail |
| Single photo / RGB camera, live face estimate | Local model estimates 468 facial XYZ landmarks; fixed-topology interpolation produces 9,494 stable surface samples | Metric depth, independently measured dense detail, a complete head, unseen surfaces or mouth interior |
| Single photo / RGB camera, Photo relief | Sampled RGB and UVs on an authored front-facing relief, retained as an option | Measured depth or landmark-reconstructed shape |
| PLY scan | Imported XYZ points with optional RGB, normalized to fit the view | How the scan was acquired, correct units, a facial rig or mesh connectivity |
| Calibrated depth via `fromDepth` | Pinhole back-projection using depth, scale and camera intrinsics; normalized to fit | Full multi-view coverage or retained metric dimensions after normalization |
| Multi-view PLY reconstruction | Existing reconstructed XYZ samples | Reconstruction from photos inside Glyph |

The default PLY provenance is `imported-unknown`. Choosing measured depth or multi-view is the user's declaration, not an acquisition verifier. Image inputs can only produce `photo-approximation` or `camera-approximation`; synthetic examples are labeled `synthetic`. The depth API is a programmer entry point, not a browser depth-camera detector.

Stable points carry rest XYZ, UV, RGB and optional additive position deltas for `jawOpen`, `smile` and `blink`. Photo relief gets a hand-aligned approximate rig. Estimated face shape gets XYZ positions from local inference and no approximate jaw/smile/blink morph targets; live landmark motion drives the full visible facial surface directly. Object scans receive no automatic face morphs. An independent wave can deform any surface. The glyphs are rendered point samples, not Gaussian splats or filled triangles. Mouth opening separates upper/lower surface samples; there is no reconstructed mouth cavity. A front-facing source works best; occlusion, hair, backgrounds, open mouths and asymmetric poses remain limitations.

This point/morph representation was selected because Glyph already renders point buffers, facial animation needs stable correspondence, and each sample needs independent RGB. The reconstructed-face path now uses MediaPipe’s canonical 468-vertex canonical topology as the source of stable interpolation connectivity. The canonical file has 898 triangles; new faces omit its 18 inner-lip cap triangles, leaving 880 and an open mouth. It renders point samples rather than filled triangles, so occlusion and mouth cavities remain future work. Gaussian splatting can be a later appearance layer for reconstructed assets; it does not supply the facial deformation rig in this slice.

## Guided multi-view face fitting

This path retains observations over time; it does not replace the surface with the newest model prediction. The local model supplies landmark correspondence and an estimated rigid pose matrix. Front calibration establishes scale, orientation and a model-derived shape prior. Each subsequent accepted frame contributes **only its observed XY coordinates**, transformed by estimated pose, scale and translation, to per-vertex weighted normal equations. A regularized least-squares solve updates the same head-space mesh. Later landmark Z values are not fused as depth observations. Image scale/translation is fitted against nose, forehead and cheek anchors. Surface-facing weights reduce the influence of grazing or hidden points; robust residual weights and a bounded displacement limit constrain outliers.

Collection is bounded at 30 observations (6 per view), at least 150 ms apart with a 350 ms hold before collection. Expression, face framing, excessive turn/roll, motion, distance, aspect changes and fit residual gates pause collection. Losing the face clears the overlay and pauses collection without discarding accepted data. Five-view completion is a sampling criterion, not an accuracy guarantee or identity verification. Per-vertex `confidence` is normalized observation support, not a calibrated statistical probability.

The ordinary RGB camera has **uncalibrated intrinsics, estimated pose, weak-perspective projection and arbitrary units**. Front calibration aligns the model and observed face; it does not calibrate lens intrinsics or establish measured depth. The initial depth prior and poses still depend on the face model. This is a constrained multi-view landmark reconstruction, not dense stereo, sensor scanning, complete-head reconstruction or Gaussian splat training. Perspective distortion, expression, occlusion, landmarks inferred on hidden regions and pose errors can bias the fit. A measured-depth backend needs actual depth frames and camera calibration. Multiple added photos are deferred.

The optional API is pure geometry; the camera controller supplies frames:

```js
const scan = new GlyphFaceScan.FaceScan();
scan.calibrate(); // explicit front calibration; no camera access
tracker.onGeometry = frame => {
  const progress = scan.add(frame); // includes landmarks, column-major pose matrix, dimensions, time and expressions
  if (progress.accepted) element.trackingPoints = scan.positions();
};
// After all five bins are full:
// Application code can opt into the workshop's explicit review gate:
// const scan = new GlyphFaceScan.FaceScan({requireReview:true});
scan.review(); // Freeze fitting while the person inspects each area.
// After an Evaluation has current 'matches' judgments for every area:
// evaluation.accept(scan);
element.surface = scan.finish(optionalFirstFramePixels, {approved:true});
const meshPLY = GlyphFaceScan.ply(element.surface);
// For partial coverage use scan.surface(optionalFirstFramePixels).
```

No raw video is recorded. The optional source appearance samples one local calibration frame; it is not multi-view texture fusion. Normal-equation accumulators and observations remain in browser memory. Frames are processed by the same bounded local worker as live expression tracking. No scan starts through shared directory/agent methods.

## Create a standalone mask and Glyph component

After accepting a scan, or pausing its camera, choose **Create mask from this face**. The **Make the face your material** panel creates a separate digital mask from the held rest geometry. It can also use a face-photo estimate or the explicitly synthetic demo. Historical replay must be exited first. Unstructured PLY point clouds have no facial landmark correspondence and cannot use these semantic mask controls.

Choose full-face, eye-band or lower-face coverage. Eye and mouth openings remove actual triangles and their glyph samples; eye margin expands the authored eye cutouts. Body/accent palettes, plain/cell/ring patterns, glyph characters, size, surface lift and an optional normal-direction wave are independent design choices. Changing a mask never edits the captured surface, its expression weights, calibration review or evaluation history. The original 468 facial vertices are retained in the mask asset, so coverage and openings remain reversible after reopening it. Capture preview wave and source photo colors are not baked into the mask. Source-color display remains available on the original capture.

A mask from an unaccepted calibration is tagged **Draft · calibration still pending**. Creating it does not accept or end calibration. A mask source tagged accepted refers to the original reviewed face fit; intentional mask edits are separate design geometry. The asset preserves estimated/synthetic origin metadata and does not claim measured depth, physical dimensions or proven facial accuracy.

Choose **Compile + preview component**, then **Save component to library** to retain this exact mask as editable TypeScript plus its compiled module in the private local library. **Open in component library** shows the saved card; **Load & edit TypeScript** opens its source for continued editing. Saving creates a new component and leaves the existing TypeScript draft unchanged. A pending calibration remains labeled pending in the component description. No camera images are saved.

Use the exports according to the intended next step:

| Export | Contents and reuse |
| --- | --- |
| **Save mask asset** (`.mask.json`) | Original sparse facial geometry, source provenance, mask name and editable design/pose options. **Open mask asset** restores the mask without a camera. |
| **Export mask mesh** (`.ply`) | Indexed, centered mask vertices and triangles with the designed coverage, openings and static lift. Animated wave is excluded from the rest mesh. |
| **Export editable component** (`.glyph.ts`) | A normal `defineGlyph<Props,State>` component with the authored mesh, palette props, glyph sampling and typed `sculpt` / `reset` methods. |
| **Compile + preview component**, then **Export component module** (`.mjs`) | Locally checked TypeScript emitted through the existing compiler, run in the isolated preview before module export. The module exports `create` for the standard Glyph program/Flow runtime. |

The local compile endpoint does not save to the component library, replace another editor's draft, call a designer/model or upload geometry to an external service. Mask assets, source and modules do contain face geometry. They contain no camera images, sampled photo RGB, video, audio, manual tracking patches or calibration/evaluation history. Keep source capture/evaluation exports separately if those are needed.

The reusable component has no capture, face-landmarker or camera dependency. Load the normal program and flow runtime modules, then instantiate it as usual:

```js
import {create} from './face-shaped-mask.mjs';
const mask = create(GlyphProgram, GlyphFlowCore, {
  lift: 0, wave: 0, palette: 'mint', accent: 'amber'
});
const element = document.querySelector('glyph-program');
element.program = mask.program;
// Connect mask.component through a glyph-node/shared component host and
// synchronize element.params = mask.params(state) after method receipts.
// sculpt accepts {lift: 0..0.12, wave: 0..1}; reset accepts null.
```

Edit and compile exported source through the regular TypeScript workflow or the CLI. The existing library save action remains the explicit way to publish a reusable component into the local studio library after preview. The dedicated mask workflow exports independently and preserves other in-progress editors.

`player/face-mask.js` is a pure adapter bundled into `glyph-capture.js`. `fromSurface(surface,{name,review,design,parameters})` extracts the original landmark vertices from the known dense binding layout. `mesh(asset)` selects canonical connectivity while using those personal XYZ coordinates, compacts used vertices, and translates the full source face center to the component origin without rescaling. Cutout/coverage decisions use canonical landmark UVs; they do not replace the person's fitted geometry. Dense glyphs interpolate the derived triangles, with extra sampling around the nose. `createProgram`, `ply` and `source` consume the same design. The TypeScript export emits the same sampling/grouping/deformation kernels, verified against the live mask preview.

The separate version 1 file contract is `{type:'glyph-face-mask',version:1,name,source,design,parameters}`. `source` has `topology:'mediapipe-468-v1'`, exactly 468 XYZ triples, `origin`, `depth`, `review` and `label`. `design` has bounded coverage/opening options, five supported palettes, pattern, divisions, glyph choice and size. `parameters` has lift in arbitrary shape units and wave in [0,1]. `decode` validates finite bounded geometry and known options and strips unknown fields; the UI caps imports at 1 MiB. Existing surface, replay and evaluation formats are unchanged.

This produces a single open digital surface and glyph component. Thickness, solid fabrication geometry, measured clearances, fitting to a live wearer and virtual try-on remain later work. A PLY export is not a validated wearable or manufacturing-ready part.

## Shape review and evaluation feedback

Five-view coverage is a collection milestone. The workshop leaves calibration open until the person chooses **Accept shape + end calibration**. Use **Review current shape** to hold the actual fit, inspect it from different angles, and mark each of eight regions: nose, forehead, both eye areas, both cheeks, lips, and chin/jaw. The selected region is amber on the held mesh; the color is a preview and never changes exported geometry or source RGB. Review suppresses wave/expression displacement so the judgment refers to the fitted structure.

Record **Matches my shape**, **Needs work**, or **Cannot judge**, with an optional note of up to 500 characters. Acceptance requires full view coverage and current matching judgments for every region. A low residual never substitutes for a human judgment. Reviewing a partial scan is useful for early feedback but cannot accept missing views. Feedback applies to the current held fit; exit historical replay before judging it.

**Continue calibration** resumes an incomplete pass. Once all five views are full, **Collect another pass** begins another bounded set of observations using the current shape as its new regularized prior, with fresh observation accumulators and coverage. Its first saved replay state is that prior. The previous pass and feedback remain evaluation evidence. New fitted geometry makes prior judgments stale; all changed geometry must be reviewed again. Human labels do not directly move vertices or train the landmark model. They identify areas to inspect and revisit while collecting additional views.

**Pause tracking + camera**, browser backgrounding and camera disconnection release the camera/worker and retain the calibration in page memory. **Resume calibration** reopens the camera for the same session. Pausing never accepts the shape. A pass that reaches the 24-hour timestamp bound remains pending and can be reviewed and replaced with another pass. Opening another asset or starting a new calibration clears the in-memory session; save its evaluation first if it is needed. Reloading does not restore unsaved calibration.

Automatic diagnostics are separate from the person's review. For each region the fitter reports the latest image reprojection RMS, RMS point update, observed view groups, number of qualifying observations, and an estimated facing fraction. A region contributes diagnostics when at least half its representative landmarks face the estimated camera direction. This is a model-facing heuristic, not a measured visibility/occlusion test. Fewer than three qualifying observations or two view groups yields **More views needed**. **Consistent image fit** requires reprojection RMS at most 1.5% and update RMS at most 0.3% of normalized face height. Otherwise the state is **Refining** or **Limited view**. These thresholds describe consistency with the camera observations; they do not establish correct physical depth, dimensions, unseen anatomy, or sensor ground truth.

**Save evaluation data** exports JSON locally, including the current replay, regional diagnostics, each retained human label with its exact 468-vertex mesh, pass/observation index and capture-relative time, optional notes, and a separate pending/accepted decision. No photo colors, camera frames, audio or video are included. Geometry and notes remain personal data. The export is intended for evaluation tooling; the workshop's **Open replay** reads replay files, not evaluation files. Export does not train a model or upload data.

The separate `glyph-face-scan-evaluation` version 1 contract is validated by `GlyphFaceEvaluation.decode`. Root fields include `depth:'estimated'`, `labelSource:'human-self-review'`, `diagnosticMethod:'landmark-reprojection-v1'`, `geometryUnits:'arbitrary'`, `diagnosticUnits:'fraction-of-face-height'`, `decision`, `pass`, `diagnostics`, `reviews`, `events`, `previousPasses`, and `replay`. Each `region-feedback` event has `source:'human-self-review'`, a region ID, verdict, note, pass, frames, elapsed, sparse positions and diagnostics. `accept-shape` is a separate explicit human event. The decoder derives current reviews from labels attached to the exact final replay geometry and rejects inconsistent accepted decisions. Saved surface v1 and replay v1 formats stay unchanged; older files do not imply human acceptance.

History is bounded to 128 feedback/acceptance events and four prior pass replays plus the current pass. Current region judgments are protected when older events roll out. `omittedEvents` and `omittedPasses` report the discarded counts; save evaluations between passes to retain complete long-session evidence. Each pass still has at most 30 accepted observations and 31 replay states.

`FaceScan({requireReview:true})` enables the explicit core gate; `review()` freezes fitting, `continue()` resumes or starts the next pass, and `finish(pixels,{approved:true})` requires review mode and complete coverage. The trusted workshop additionally gates it through `Evaluation.canAccept(scan)` and records `Evaluation.accept(scan)`. The default programmatic `FaceScan()` keeps its prior finish API for compatibility. No shared component method reads or writes facial evaluation data.

## Replay the calibration mesh

After reviewing, accepting or pausing a scan, use **Play mesh evolution** in **Calibration replay**. The initial estimate morphs through the actual accepted mesh fits. Pause, scrub **Mesh fit history**, jump to the first observation from each collected view, or change playback speed. **Return to final surface** restores the finished asset and authored wave/expression effects. Partial scans are replayable too.

The history starts with the model-seeded prior from the first accepted camera observation, followed by one snapshot after each accepted geometric fit: at most 31 states for 30 accepted observations in each pass. Rejected, duplicate, missing-face and already-full views add no states. The fitter is solving geometry against image observations; this does not train the landmark model or measure sensor depth. Linear interpolation connects saved fits for playback. At 1×, playback advances two observations per second and skips acquisition idle time; labels retain elapsed capture time relative to the first saved estimate. A fit residual describes image agreement, not 3D accuracy.

Replay is a transient preview. It does not replace rest geometry, change component revisions/handles, or affect surface/PLY export, which continue exporting the final fit. Expression and wave displacement are suppressed in the preview and restored on exit. With preview framing enabled, all replay states use one framing transform derived from the final mesh, so per-frame recentering does not disguise geometric changes. Appearance and color controls remain available.

**Save replay** exports a local geometry-only JSON file. **Open replay** restores its final mesh plus the history and opens at the initial estimate. It contains no camera pixels, sampled photo colors, video or audio. Reopened replay files use a plain surface and canonical UV layout; export the ordinary surface JSON separately to preserve photo colors and its original UVs. Face geometry itself is personal data. Nothing is uploaded or saved to a studio library. History remains in page memory until a different asset or a new calibration is opened; save it before reloading. Previous scans without recorded history cannot be replayed retroactively. Backgrounding the page, stopping capture or disconnecting the camera pauses playback and returns to the final surface while retaining recorded history.

`player/face-replay.js` is a pure consumer bundled in `glyph-capture.js`. The separate, versioned file contract leaves existing surface v1 files unchanged:

```js
{
  type: 'glyph-face-scan-replay', version: 1,
  method: 'rgb-multiview-landmarks-v1', depth: 'estimated',
  topology: 'open-mouth-nose-v1',
  states: [
    // Initial state has frames: 0, elapsed: 0, view: 'initial'.
    // Each following state increases exactly one view count and frames by one.
    { frames: 0, elapsed: 0, view: 'initial',
      views: { front: 0, left: 0, right: 0, up: 0, down: 0 },
      reprojectionRms: 0,
      positions: [/* 468 head-space XYZ triples */],
      confidence: [/* 468 bounded observation weights */] }
  ] // 2–31 states; elapsed milliseconds are monotonic and bounded to 24 hours.
}
```

`FaceScan.replay()` returns a detached history or `null` before any accepted observation. `GlyphFaceReplay.decode(value)` validates and freezes bounded geometry and metadata, strips unknown fields, and rejects incompatible versions/topologies, invalid counts, nonfinite coordinates or inconsistent coverage. The UI caps imports at 4 MB. `sample(history, step)` returns dense positions interpolated at a clamped fractional observation index; `surface(history)` restores the final estimated mesh and provenance. `stage.replayPoints = positions` / `null` previews / exits without committing geometry. No new shared component method exposes this face history to agents or peers.

## Reconstructing the face shape first

**Live face / photo estimate** is a separate geometry mode. **Open face photo** runs the installed local model in IMAGE mode, extracts facial landmark XYZ coordinates and builds a dense facial surface. **Start local tracking** runs VIDEO inference and builds the first camera shape; subsequent frames update its full landmark positions, including the brows, cheeks, nose, jaw and lip boundaries. These geometry updates are separate from the three symmetric expression coefficients used by Photo relief. Stop or Capture frame freezes the latest live shape in local page memory, ready for export. No image texture is required to see the shape.

The core `GlyphFaceShape` API is included in optional `glyph-capture.js`:

```js
const shape = GlyphFaceShape.fromLandmarks(normalizedLandmarks, {
  width:imageWidth, height:imageHeight, pixels:imageData,
  origin:'photo-approximation'
});
element.surface = shape;
element.appearance = 'shape'; // or 'source'; source RGB is retained either way
// Stable dense samples from the next full landmark estimate:
element.trackingPoints = GlyphFaceShape.frame(shape, nextLandmarks, previousXYZ);
```

The optional `pixels` input samples source RGB independently of XYZ. `element.appearance` changes the base material without changing the geometry. `GlyphFaceTracking.LocalFaceImage.estimate(imageData)` performs cancellable, local one-shot image inference. `LocalFaceTracker` now also has an `onGeometry({landmarks,width,height,timestamp,matrix,jawOpen,smile,blink})` callback. Landmark and bitmap data stays in the browser/worker; it is not sent to the bridge or saved by the tracking path.

Coordinates follow the model's normalized-image estimates: x is scaled by image aspect, y is inverted for the renderer, and relative z uses the x scale. An initial face-height reference centers and scales the surface for viewing. Live updates use that fixed reference, so movement is visible rather than renormalized away every frame. A bounded interpolation smooths successive full-geometry samples. New face sampling uses four subdivisions over the open topology and six in a nose region, de-duplicating shared samples to produce 9,494 points. This increases nose display density, not independently observed nose detail. Legacy files without a topology tag keep their original 7,257-point closed layout. Those added points are barycentric interpolation, not additional model predictions or independent depth measurements. The model's 10 iris landmarks are not part of the rendered 468-vertex facial topology.

The initial offline demo uses the canonical face model and is labeled synthetic. A photo/camera surface instead uses the inferred landmark positions, with the canonical model providing connectivity only. The fixed topology follows the estimated facial surface and changes under expression/head orientation, but it is not a personalized full-head reconstruction. The single-image/live-estimate path has no temporal fusion. Guided scan adds constrained multi-view fitting as described above; measured depth, hidden-head generation and Gaussian covariance/radiance optimization remain outside this release. This is a geometry foundation that can feed a later splat appearance renderer while retaining the current glyph-point renderer.

Canonical topology derives from [MediaPipe's canonical face model](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/modules/face_geometry/data/canonical_face_model.obj), distributed under [Apache-2.0](mediapipe-LICENSE.txt); its source SHA-256 is recorded in `player/face-topology.js`. The [Face Mesh geometry description](https://github.com/google-ai-edge/mediapipe/wiki/MediaPipe-Face-Mesh) explains the relative-depth/weak-perspective estimation basis. These estimates are kept distinct from measured scans.

## Mouth opening, nose focus and visible feature points

New face reconstructions carry `reconstruction.topology:'open-mouth-nose-v1'`. They omit the canonical mesh's 18 triangles that span the inner lip ring. No face points or exported triangles fill that aperture. The nose region gets denser interpolation, and the camera overlay highlights the existing nose bridge, tip and nostril landmarks in orange. Existing saved surfaces without this optional topology tag retain their legacy topology; new readers can animate both. Older readers can display the stored dense geometry but cannot safely retrack a new topology they do not understand.

**Visible points / local 2D tracking** lets the user choose nose/drawn dot, skin/drawn dot, visible tongue tip, upper tooth edge or lower tooth edge, choose **Mark visible point**, then click a textured feature on the camera image. Up to twelve pink points follow local image texture using normalized patch correlation, fixed-reference checks, ambiguity checks and reverse matching. The tracker accepts ordinary visible contrast and user-drawn facial dots. A smooth area without enough texture is rejected. Fast motion, scale/rotation changes, similar neighboring teeth or dots, glare and occlusion can lose a point. Lost points do not automatically reacquire a different feature; clear/reseed them. Closing the mouth invalidates mouth-feature points. Stop, camera loss, page hiding and disconnect discard the private tracking patches.

These labels are assigned by the user. They are **not automatic tongue/tooth detection**, measured 3D landmarks, reconstructed oral surfaces or constraints on the scan solver. An image point can follow a visible tongue edge, but tongue and teeth volumes and hidden mouth anatomy remain unimplemented. The installed face-landmark/blendshape contract supplies facial landmarks and expression scores; we do not infer tongue anatomy from jaw opening. The [MediaPipe face-landmark and blendshape definitions](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/python/vision/face_landmarker.py) list the facial output contract. The pure `GlyphFaceFeatures.FeatureTracker` API exposes `seed(rgba,u,v,kind,timestamp)`, `update(rgba,timestamp,{facePresent,mouthOpen})`, `snapshot()`, `lose()` and `clear()`; results explicitly say `space:'image-2d'`. Custom point patches are neither serialized in surface files nor exposed through the shared component directory.

The **Origin label for PLY import only** selector is provenance for a file the user imports. Selecting measured depth does not activate a depth sensor. The source label above the surface shows what is actually loaded. **Plain surface** and **Photo / camera colors** affect appearance only. **Surface wave** remains an independent reversible geometry effect on imported, estimated, scanned or live geometry. **Keep the surface centered in the preview** recenters displayed point buffers and only shrinks an oversized view; the underlying asset, live tracking coordinates, stable IDs/UVs and exported geometry are unchanged. Disable it to inspect the original framing.

## Reuse from application code

Load `glyph-player.js`, `glyph-program.js`, then optional `glyph-capture.js`. There is no ML or runtime package dependency. The math workshop includes the optional capture code through its existing script route so a running bridge does not need to restart. A newly started bridge also serves the standalone capture bundle and browser check routes.

```html
<glyph-capture-surface id="face" aria-label="Animated local face surface">
</glyph-capture-surface>
<script>
const element = document.querySelector('#face');
element.surface = GlyphCapture.fromPixels(imageData, {
  origin:'photo-approximation',
  depth:0.32,
  alignment:{mouthX:0.5,mouthY:0.68,mouthWidth:0.28,eyeY:0.39}
});
element.expression = {jawOpen:0.6,smile:0.3,blink:0,wave:0};
element.field = {
  region:'mouth', strength:1, color:[1,0.25,0.1],
  cells:12, cell:-1, animated:true
};
// A stable cell index is column + row*cells; -1 addresses all cells.
element.field = {...element.field,region:'all',cell:5+6*12};
element.setView(0.4); // yaw radians
// Inherited play(), pause(), seek(frame), renderer="canvas" and glyph-error.
</script>
```

`GlyphCapture.createProgram(GlyphProgram, surface)` returns `{program, surface, field, sample(phase)}`. Its `sample` returns the existing `{descriptor,buffers,context}` plus `colors: Map<layerId,Float32Array>`. Geometry stays interleaved `[x,y,z,index,u,v]`; RGB has three floats per point in a separate buffer. Use `renderer.setPointBuffers(descriptor,buffers,colors)` then `renderer.render(descriptor,phase)`. Existing two-argument calls retain palette colors and clear the optional RGB binding. Invalid lengths, out-of-range RGB and nonfinite buffers reject before replacing renderer inputs. WebGL2 and Canvas consume the same colors; context restoration reuploads them.

Programmers can provide their own surface points and morph targets with `GlyphCapture.surface({...})`, use `faceMorphs(uv,aspect,alignment)` for the approximate rig, or install an ordinary synchronous color callback:

```js
element.colorField = ({point,rest,u,v,cellX,cellY,time,base,color}) => {
  // RGB in [0,1]. Address cells, rest XYZ or deformed XYZ independently.
  return point[0] > 0 && cellY % 2 === 0 ? [0.4,1,0.7] : base;
};
```

Callbacks are trusted repository/application code; they are not evaluated from imported JSON. This API preserves raw mathematical ownership. It is an optional JavaScript application adapter; the portable `.glyph.ts` compiler and isolated source preview are unchanged and do not automatically inject capture APIs or camera access.

## Tracking, deformation and color are separate

The workshop exposes `express({jawOpen,smile,blink,wave})` and `illuminate(field)` through `window.glyphComponents` at its discovered `capture/surface` address. It uses the existing directory, contracts, revision checks, replay receipts and surface-incarnation handles. Replacing the asset invalidates old handles. No directory method starts the camera or exports/reads the face samples. Timeline animation is a presentation effect, independent of committed expression state.

Choose **Live face / photo estimate** or **Photo relief (existing)**, then **Start local tracking**, and allow camera access in the browser. Live face / photo estimate follows full facial landmark geometry; Photo relief follows mouth opening, smile and blink. Keep a relaxed mouth and open eyes, then choose **Calibrate neutral** if the neutral pose has an offset. **Pause tracking + camera** releases both resources and restores the manual pose. A loaded photo or captured snapshot remains the surface; subsequent frames provide expression coefficients rather than replacing its texture. Geometric color fields remain independent.

The tracker uses pinned `@mediapipe/tasks-vision` 0.10.32 with Google's face-landmarker float16 model version 1. Run `npm run setup:tracking` once to download/verify the exact assets into ignored `dist/tracking-assets/`; the current local checkout is already set up. Subsequent tracking uses same-origin files only, without a CDN or model service. No frame upload route is added. Runtime/model downloads occur during setup, before camera processing. The setup manifest records URLs, byte lengths and SHA-256 hashes. The MediaPipe Apache license is retained alongside the assets; model references follow Google's published bundle. Optional downloaded assets are excluded from source ZIPs, so an extracted checkout needs setup before tracking. Core player/program/flow bundles retain their dependency-free architecture.

`face-tracking-worker.js` runs CPU inference in a classic worker (MediaPipe's Wasm loader uses `importScripts`). Unmirrored, bounded ImageBitmaps are transferred in memory, closed in the worker, and only inferred landmark coordinates, face presence, expression coefficients, dimensions, timestamps and timing metadata return to the page. The bridge gives the worker a CSP with `connect-src 'self'` and `script-src 'self' 'wasm-unsafe-eval'`. All model and Wasm paths are explicit local paths. Frames and recordings are not saved. Reconstructed sample positions and their provenance can be explicitly exported as surface data. At most one frame is in flight, with a roughly 15 Hz capture cap and no pending frame queue. Initialization and inference have bounded timeouts; cancelled/late frames and bitmaps are discarded.

The pure `GlyphFaceTrackingCore.ExpressionFilter` validates timestamps/weights, smooths expressions and subtracts an explicitly calibrated neutral pose. Missing/stale faces decay toward neutral. The live pose is transient `element.trackingExpression`, distinct from committed `element.expression`, surface data and field state. This stream does not make a receipt-bearing method call for each frame, advance state revisions or exhaust the directory's call ledger. Stop clears the transient pose. For reconstructed faces, Stop first freezes the latest tracked point coordinates as the new local surface. Manual controls are disabled while tracking and approximate expression morphs are disabled on reconstructed shapes; an explicit shared `express` call still changes the manual baseline that will be restored after Stop. Nothing about tracking expands the exposed camera/face-data method surface.

For reuse, load `face-tracking.js` after `glyph-capture.js`, then create `new GlyphFaceTracking.LocalFaceTracker({onPose,onStatus,onError})` and call `start(video)` from an explicitly authorized camera flow. Call `stop()` and release owned MediaStream tracks on stop/hide/disconnect. `calibrate()` requires a recently visible face. `GlyphCapture.expressionFromLandmarker(result)` and `window.glyphCaptureWorkshop.applyTracking(result)` remain available for occasional typed coefficient calls from other application code; high-rate streams should use the transient pose.

The three symmetric controls do not preserve all 52 model blendshapes. This remains an approximate rig: the Photo relief controls remain symmetric. The reconstructed-face mode directly follows full estimated geometry instead. Viseme/audio analysis, a mouth interior and audio lip synchronization are not added.

## Capture lifecycle and file contract

**Start camera** and **Start local tracking** are the only UI entry points to `getUserMedia`, requesting video and no audio. Tracking loads the local model before requesting the camera. A browser permission prompt may appear. **Capture frame** samples the current video into a local surface; subsequent frames do not replace it. Stop, page hide, navigation or camera disconnection releases tracks. A stream that arrives after cancellation is immediately stopped. Merely opening the workshop never asks for camera permission. Real camera availability and permission remain browser/device dependent.

Imports and exports do not call the bridge, model or an external service and do not write the studio's private libraries. Exported JSON contains sampled face appearance and geometry; the user chooses where to keep or share it. Original image bytes are not included; source RGB samples remain available for the optional photo-color appearance. Existing scenes, JSON presets, TypeScript libraries and source programs retain their formats.

`glyph-capture-surface` version 1 is a separate bounded asset: `{version:1,type:'glyph-capture-surface',origin,label,face,alignment,positions,uv,colors,morphs}`. An optional additive `reconstruction:{method:"mediapipe-face-v1",subdivisions,reference:{center,scale,aspect}}` field identifies reconstructed facial topology and its coordinate reference. Existing version-1 assets without it remain valid. Arrays encode rest positions (3 floats/point), UV (2), RGB (3) and named additive XYZ morph deltas (3). Sample order is stable point identity. Exports store the current frozen/rest data and any rig targets; current expression, timeline pose, camera and field controls are not baked or persisted. `GlyphCapture.decode/encode` validate and round-trip the format. This is not a v2 scene or `glyph-point-frame` snapshot and is not stored as either.

Limits: 12,000 surface points; 32 MiB input files; photo decode sampled from a thumbnail up to 1024 pixels on its longest edge; PLY up to one million source vertices, deterministically subsampled to the point budget. PLY supports ASCII and binary little-endian scalar vertex properties with XYZ and optional 0–255 red/green/blue. Vertex lists, binary big-endian files and faces/topology are not imported. UVs for scans are a normalized XY projection, so front/back points can share field cells. Region labels image-left/image-right are image coordinates. Face regions are soft UV masks from alignment, not automatic semantic segmentation. Sampling and color callbacks run on CPU; no performance or measured scanning claim follows from the point cap.

### Optional mesh and scan fields (additive v1)

Legacy `glyph-capture-surface` v1 files remain valid. Optional `mesh` holds separate sparse positions, indexed triangles and [0,1] observation support per vertex. Optional `scan` holds `method:rgb-multiview-landmarks-v1`, `depth:estimated`, `projection:weak-perspective`, `cameraCalibrated:false`, partial/complete status, accepted frame count, five bounded view counts and normalized reprojection residual. It requires camera-approximation provenance and a face reconstruction/mesh. Decoder checks bounds, finite values, valid indices and consistent counts. The newer encoder preserves both; older readers may ignore these optional fields while still reading dense XYZ/UV/RGB. Use a current reader to retain mesh/scan fields on a round trip. JSON imports retain connectivity; existing PLY imports continue to read points only, while the new scan PLY exporter writes faces for external mesh tools.

## Research basis

Primary sources checked for the October 21, 2026 implementation:

- [MediaPipe Face Landmarker for Web](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js): local landmarks, blendshape coefficients and transformation matrices; synchronous inference can block the UI, with worker processing recommended for video. These are ML estimates, not measured depth.
- [glTF 2.0 morph targets](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html): weighted additive target attributes provide a conventional basis for independent expression deformation.
- [Original 3D Gaussian Splatting project](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/): an appearance/reconstruction approach initialized from camera-calibrated sparse points; a different problem from supplying a face rig.
- [COLMAP reconstruction tutorial](https://colmap.github.io/tutorial.html): overlapping views recover camera poses/sparse structure; multi-view stereo recovers dense geometry. Single-frame relief is kept separate.
- [Media Capture and Streams specification](https://www.w3.org/TR/mediacapture-streams/): user-media permission and track lifecycle. The [browser depth-stream extension](https://w3c.github.io/mediacapture-depth/) is a discontinued draft; this implementation does not assume a portable browser depth API.

`node test-face-shape.cjs` verifies stable dense topology, actual landmark z contribution, local lip/nose motion without unrelated-point changes, shape/appearance separation, smoothing, stream buffers and additive metadata round-trip. The real-model browser fixture also covers IMAGE reconstruction, a nonflat shape without morph targets, optional colors without geometry changes, full-landmark stream movement and freeze/export.

`node test-face-tracking.cjs` verifies smoothing/calibration/loss, timestamp and stale-packet rejection, one-frame backpressure, worker/bitmap cancellation, local asset allowlists and worker CSP. `/face-tracking-check.html` uses a chosen public fixture portrait and a simulated camera stream to run the real local Wasm/model, verify geometry updates without state/receipt churn, calibrate neutral, lose/reacquire the face and check stop/permission-denial cleanup. It never accesses the hardware camera.

`node test-capture.cjs` verifies geometry/morph composition, provenance, single-cell and regional fields, ASCII/binary parsing, calibrated depth, invalid input and JSON round-trip. `/capture-check.html` on a freshly started bridge (or a static server over `dist`) verifies actual GPU/Canvas pixels, shared-interface receipts, GPU restoration, reconnects, local fixture photo import and fake-camera cancellation. It never uses a real camera. `npm test`, `npm run check:types` and the portable build cover the existing consumers too.

`node test-face-scan.cjs` checks multi-view XY depth improvement against known synthetic geometry, independence from later model Z, pose/translation fitting, front-only incompleteness, quotas, invalid/stale/neutral/distance gates, reset, indexed PLY and additive metadata/mesh round trips. `/face-tracking-check.html?scanOnly=1` checks the real local model and pose with a public portrait and simulated camera: overlay, front calibration, front-only incompleteness, partial freeze/export and camera cleanup. A separately labeled deterministic 3D observation replay exercises all five guided UI steps and Finish. These checks do not use a hardware camera or establish real-world scan accuracy.

`node test-face-features.cjs` checks known pixel motion, lighting changes, low-texture rejection, occlusion, mouth visibility, stale/gap handling, no automatic reacquisition and clearing. `/face-tracking-check.html?featuresOnly=1` uses the real local model, a public portrait, synthetic texture dots and a simulated camera to check UI seeding, point motion, loss, open-mouth/nose topology and cleanup. It does not validate an actual human tongue or teeth surface.

`node test-face-replay.cjs` verifies exact recorded fits, exclusion of rejected frames, interpolation, partial/full persistence, strict bounded schema validation, geometry-only export, fixed framing and preservation of the final asset/revision and authored wave. `/face-tracking-check.html?replayOnly=1` exercises import, scrub, play/pause, restart, final return and cleanup through real workshop controls using a synthetic multi-view fit without a camera or model. The guided scan browser check also verifies history retention after partial Stop and complete Finish.

`node test-face-evaluation.cjs` checks local mismatch diagnostics, frozen review, explicit acceptance gates, missing-view rejection, stale labels, additional fitting passes, exact geometry-linked judgments, timeout recovery, bounded logs and pending/accepted evaluation decoding. The guided browser check exercises partial feedback, a full needs-work review, another pass, camera pause/resume, all-region review, explicit acceptance and evaluation export with public/synthetic fixtures.

`node test-face-mask.cjs` checks retained personal geometry, reversible mask assets, full/eye/lower coverage, actual triangle openings, normal lift, camera-free typed export, runtime/compiled point parity, typed sculpt/reset contracts, static PLY, strict decode and immutable capture. `/math?maskOnly=1#capture-mask-author` exercises mask creation, edits, export/import, the real local compiler and isolated component methods, module export, stale-module rejection and no camera requests, using synthetic geometry. The guided scan check also verifies an accepted scan becomes an independent mask while the original capture and evaluation evidence remain unchanged.
