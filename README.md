# Colour Look Up Table for Safelight

A [Safelight](https://github.com/anthonyreimche/SafeLight) extension: up to 49
**patches** each take one colour to another, and every other colour follows
smoothly between them. Match a colour chart, nudge skin tones without
touching the sky, or give a photo a film's palette. It works on the photo's
scene-linear colour, before the tone mapping, so highlights past white and
colours outside the display's gamut come through it intact.

## What it does

Every pixel is taken from linear Rec.709 to CIE XYZ (D50) and on to Lab.
Each patch has a **colour** (where it sits) and a **target** (where that
colour should go). The mapping passes exactly through every patch's target
and bends as little as it can everywhere else: a thin-plate spline, an
affine map of L, a and b plus a smooth pull from each patch that grows with
the distance from it. Colours far from every patch follow the overall trend
the patches set. The result goes back through XYZ to linear Rec.709.

With four patches or fewer a spline can't be fitted, so the mapping is
simpler: one patch scales each channel, two or three fit a straight line per
channel, four fit an affine map.

- **Colour space**: *XYZ* (the default) normalises the patches to an
  **exposure reference** before the spline is fitted, the white patch or the
  patch nearest middle grey, so the mapping corrects colour without changing
  the photo's exposure. *Lab* takes the patches' Lab values as they are.
- **Smoothness** loosens the spline from passing exactly through every
  patch, which keeps steep regions of the mapping (between blue and green,
  say) from sharpening noise and edges. A table whose targets sit on their
  colours stays unchanged whatever the smoothness.

## Photos edited with 1.0

The 1.0.x table never reached the photo, so a photo edited with 1.0 looks
as it always has. Opening it shows the defaults, and editing starts fresh
from them.

## The panel

- **Presets**: eight. *IT8 skin tones* and *Expanded colour checker* are sets
  of patches to edit from (a chart's skin tones; ramps of red, blue, green
  and grey, and a row of skin tones, 7×7). *Helmholtz–Kohlrausch monochrome*
  is a black and white conversion that keeps how bright saturated colours
  look. *Fuji Astia*, *Classic Chrome*, *Monochrome*, *Provia* and *Velvia*
  are film looks, fitted without a tone curve, so pair them with one of your
  own. Every preset is in Lab.
- **The chart**: one cell per patch, filled with its colour, 6×4 up to 24
  patches and 7×7 past that. A patch whose target has moved has an outline.
  - **click** a patch to select it;
  - **double-click** resets its target to its colour;
  - **right-click** deletes it, moving the rest up;
  - **Shift+click** with the picker on puts the picked colour there (on an
    empty cell, as a new patch).

  Each cell is a tab stop too: **Enter** or **Space** selects,
  **Shift+Enter** places the picked colour, **Backspace** resets,
  **Delete** deletes, and the **arrow keys** move between cells.
- **Patch**, with the **colour picker** beside it. With the picker on, click
  the photo to select the patch nearest that colour; the picker reads the
  photo as this tool receives it, and stays on until you press it again or
  Esc.
- **Lightness**, **Tint** (green to magenta), **Blue-yellow** and
  **Saturation** move the selected patch's target, in steps of 0.1.
  Saturation scales tint and blue-yellow together, so the hue stays.
- **Target colour**: *Relative* (the default) shows the sliders as offsets
  from the patch's colour; *Absolute* shows the target's Lab values.
  Double-click a slider to put that channel back on the patch's colour.
- **Colour space** (*CIE Lab* or *CIE XYZ*), **Exposure reference** (*White
  patch*, *Middle grey* or *None*, in XYZ only) and **Smoothness** (0 to
  100, in steps of 0.5), as described above.

**Calibrate with a colour chart:** switch the section on and a box appears
over the photo. Drag its four corners onto the chart's corners (double-click
puts the box back at the view); the box stays where you leave it for the next
photo. Each patch shows as a square with the chart's colour as a dot.

- **Chart**: Xrite ColorChecker 24 before or after 2014, Datacolor
  SpyderCheckr 24 or 48 before or after 2018, or Datacolor SpyderCheckr
  Photo, as the menu names them.
- **Patch scale**: how much of each patch is read, from its centre out.
- **Measure as target** writes the measurement as the targets and the chart
  as the colours, which turns a calibration into a look: a film simulation
  measured from a camera JPEG of the chart, say.
- **Measure only the colours, not the luminance** keeps each patch's
  lightness, so only the colours move.
- **Measure** reads the chart as this tool receives it and previews the
  result, with how far the photo's colours were from the chart's (the average
  and worst CIE 2000 ΔE, and a verdict); a patch more than 2.3 ΔE off is
  crossed once on the photo, past 4.6 twice. **Accept** fills the patches as
  one undo step; any other edit drops the preview. **Reuse last calibration**
  applies the last one you accepted, on any photo.

On Safelight 3.2.9 and later the measurement is taken right at this tool's
input. Safelight 3.2.8 reads the scene where the tone mapping takes it, with
this tool off, which is the same colour while the scene-linear tools after it
are at rest.

**In masks:** add Colour Look Up Table to a mask from the Masking panel's
Adjust tab to map colours inside that mask only. The picker works on the
photo's own panel.

**Defaults:** the 24 patches of a ColorChecker chart, each its own target, in
XYZ against the white patch, unsmoothed. An untouched table renders the photo
bit for bit unchanged (the renderer leaves it out altogether), and the dock
header's *Reset to defaults* gives that back.

## Languages

From 2.2.0, on Safelight 3.2.11 or newer, the panel follows Safelight's
language: English, French, German, Simplified Chinese and Traditional Chinese.
The translations are in `locales/`, keyed by the English text. Undo's step
names stay in English, because they are saved with the edit, and so do the
colour spaces' names (CIE Lab, CIE XYZ) and the charts' makes and models.

## Where it runs

It runs in Safelight's scene-linear tools at priority 60: after Channel
Mixer and Tone Equalizer, before the creative colour tools. The spline is
solved once per edit on the CPU; per pixel the GPU converts the colour, sums
the spline's affine part and one term per patch, and converts back, with no
texture reads.

## The math

Faithful to the upstream module (see Credits), version 4 of its params:
`commit_params`' solve, with its special cases for one to four patches, the
`_safe_ratio` that keeps a single patch's coefficients finite, the XYZ
normalisation to the exposure anchor (picked on the patches' colours, the
side the sliders never move, with ws and wt held above 1e-6), the ridge
`λ = smoothness · mean |off-diagonal radial term|` on the radial block, the
thin-plate kernel `r² · log(r²)` with a fast log, Gaussian elimination in
double precision, and `process`'s per-pixel path: XYZ times `1/ws`, Lab, the
spline, XYZ times `ws`, RGB. The work profile is Safelight's: linear Rec.709
to XYZ D50 by the matrix in `src/model.ts`, and back by its exact inverse.
While a chart calibration is pending, XYZ solves from the measured XYZ
rather than the Lab worked out of it, as upstream does (with one exception,
below).

### Differences from upstream

- The cube root in the Lab conversion is correctly rounded. Upstream calls
  the C library's `cbrtf`, which some libraries round a unit in the last
  place off.
- Double-clicking a slider in *Absolute* mode puts the channel back on the
  patch's colour; upstream resets it to 0.
- The chart's ΔE readout keeps upstream's CIE 2000 formula as it is,
  including how it takes a negative hue angle, so the verdict matches
  upstream's; for some colour pairs it reads lower than the published
  formula.
- The readout's worst patch is numbered from 1, as the panel's patches are.
- Closing the calibration section drops a pending measurement; upstream keeps
  previewing it while collapsed.
- The picker averages the 5×5 pixels around the click.
- The sliders step by 0.1 rather than 0.01, so their values fit the panel's
  value box.
- With both *Measure as target* and *Measure only the colours* on, the
  preview solves from the targets' Lab rather than the measured XYZ, whose
  lightness the targets no longer have, so it shows what Accept writes.
  Upstream previews from the measured XYZ, and its preview differs from the
  accepted result.

### Tests

The unit tests pin the extension against upstream's own code, compiled with
gcc. `test/reference/scene_ref.c` holds `commit_params`, `process`,
`legacy_params`, `init_presets` and `init` as they are, with the fast log,
Gaussian elimination and Lab conversions, over 95 sets of params (Lab and
XYZ, every exposure reference, smoothness 0, 0.3 and 1, 0 to 5, 24, 48 and
49 patches, the singular cases, a pending calibration either way round) and
the eight presets, on 367 linear Rec.709 pixels from below black to past
white. The extension and a line-by-line transcription of the shader agree
with it bit for bit. `test/reference/chart_ref.c` does the same for the
chart calibration: the chart tables, the box's homography, CIE 2000 ΔE, the
patch extraction and the accuracy readout.

The tests also hold the stage to what Safelight accepts from an extension:
no uniform array longer than 64 elements, so the 49 patches' spline rows
are split over two arrays, and 81 uniform rows in all. In the app, on
Direct3D 11, the stage renders as the tests predict: an edit moves only the
colours near the edited patch, all eight presets render, and no frame comes
out NaN or black.

## Development

```
npm install
npm run check        # typecheck, build, unit tests
node test/reference/scene-build.cjs   # regenerate test/reference/scene-vectors.json (needs gcc)
node test/reference/chart-build.cjs   # regenerate test/reference/chart-vectors.json (needs gcc)
```

## Credits

A port of the *color look up table* module of
[**darktable**](https://www.darktable.org/) (`src/iop/colorchecker.c`, Copyright
2016-2026 darktable developers), as Christian Bouhon reworked it for
scene-referred colour in
[**libre-dt-lab**](https://github.com/Christian-Bouhon/libre-dt-lab) (commit
dbf303b7f), a fork of darktable. Both are GPL-3.0-or-later. The film looks
follow Johannes Hanika's Fuji styles.

## Licence

GPL-3.0-or-later, as the code it ports (see Credits). See [LICENSE](LICENSE).
