# Pocket Level

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-pocket-level/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-pocket-level/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-pocket-level/)

[日本語版 README](README.ja.md)

Use your phone as a **spirit level**. Check a shelf or tabletop in degrees or percent slope, or hold the phone against an edge to check whether it’s plumb.

## 🚀 Live demo

### [Open Pocket Level on GitHub Pages](https://ttomohisa.github.io/htmlapps-pocket-level/)

The page itself is delivered by GitHub Pages, but sensor readings, calibration, averaging, and display updates are processed locally on your device. Pocket Level has no runtime CDN, analytics, telemetry, account, or remote API.

[![Pocket Level screenshot](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-pocket-level/)

<img src="assets/screenshot-mobile.png" alt="Pocket Level on a phone (Japanese)" width="320">

The screenshots show simulated readings, not a test of sensor accuracy.

## Features

- **Surface mode** with a two-axis bullseye, X/Y angles, and combined tilt
- **Edge / plumb mode** for checking a shelf edge, wall, post, or other one-axis surface
- Degree and **slope %** display, with a saved choice of the large primary reading in Settings
- **Set zero** to save the current angle as a reference
- **Hold / Resume** to freeze a reading while moving the phone
- **Capture when stable**: place the phone and release your hand; a fresh, steady reading is held automatically
- The active mode’s reference is shown beside the reading; on phones the default-reference label is omitted while a saved reference retains a quick reset
- Configurable level tolerance: ±0.1°, ±0.3°, ±0.5°, ±1.0°
- **Stability indicator** based on recent sensor variance
- Optional sound and vibration when a stable reading enters the level zone
- Screen Wake Lock when supported
- **2s average** to hold a steadier reading; the desktop details also show the spread
- **Target & rise** in Surface mode: compare a signed measurement with a target and estimate the height difference over a horizontal distance
- **180° two-point calibration** to estimate device-side X/Y sensor bias from two readings on the same surface
- Sensor availability detection with clear error messages for unsupported, denied, insecure, or no-event states
- Help and Settings keep the background page still while their content scrolls; close with the close button, Esc, or the backdrop.
- Japanese and English UI in the same HTML
- Focused smartphone layout with a large meter and angle, three bottom actions (Set zero, Hold, 2s average), and Settings in the header; desktop retains the measurement details
- No third-party runtime library

## Why the two-point calibration?

**Set zero** saves the current angle for comparison, even if the surface is tilted. To estimate sensor bias instead, measure the same surface twice, rotating the phone 180° in place between readings.

Approximately:

```text
m1 = surface + deviceBias
m2 = -surface + deviceBias
```

Therefore:

```text
(m1 + m2) / 2 ≈ deviceBias
```

This helps estimate a constant sensor offset without requiring a perfectly level reference surface.

It cannot compensate for physical contact differences caused by a case, buttons, rounded edges, or a camera bump. Pocket Level is a convenient indicator, not certified construction or surveying equipment.

## Quick start

### Use the web demo

Just [open the demo](https://ttomohisa.github.io/htmlapps-pocket-level/) on a smartphone. No installation or account is required.

1. Tap **Start measuring**.
2. Allow motion / orientation access if the browser asks.
3. Use **Surface** for a flat face or **Edge / plumb** for one-axis measurement.
4. Use **Set zero** when you want to measure relative to the current angle.
5. Use **Hold** to keep a reading on screen while moving the phone.

Open **? → About this app** at the end of Help for the version, UTC build time and full MIT license. The desktop footer also links to the GitHub repository. On a keyboard, use ← / → or Home / End to switch measuring modes when a mode tab has focus.

### Choose the primary reading

In **Settings → Primary reading**, choose **Angle (°)** or **Slope (%)**. Angle is the default; the choice is saved on this device when local storage is available. Changing it also works while holding a reading or viewing a two-second average. Bubble movement, X/Y and signed edge angles, level tolerance, and calibration still use degrees. Slope is unavailable at 90° or beyond and displays “—” in both live and averaged readings.

### Compare a target or estimate rise

In **Surface → Settings → Target & rise**, choose the phone’s X axis (across the body) or Y axis (along its length). Line up that axis with the direction you want to measure, keeping the screen face up.

- Enter a signed target in % or °. The main meter and your saved zero stay as they are. The extra row shows the signed reading from level, your target and the difference (measured minus target). A slope difference is in percentage points; the match uses the existing tolerance in degrees.
- Enter the **horizontal distance** in mm to estimate the height difference in that direction. At a 2% grade, 800 mm gives about 16 mm. You can do this without a target. The estimate is a magnitude, not a direction to lift; the signs use the phone’s body axes, not the rotated display.
- Leave the target or distance blank to hide its result. Nothing is estimated with live data missing, a face-down placement or within 1° of vertical. A previously held valid estimate remains labeled **Held**. The Edge / plumb mode still measures the nearest level/plumb deviation and does not show these tools.

### Use the downloaded HTML

Open `dist/index.html` (or the identical `pocket-level.html`) directly in a browser. The smaller `dist/index.self-extract.html` unpacks the same page locally and requires `DecompressionStream` support.

However, smartphone browsers may restrict motion sensors for `file://` pages. If Pocket Level reports that sensor values are unavailable, use the HTTPS-hosted GitHub Pages / Browser Kitty version instead.

A local web server or backend API is not required for the app itself; HTTPS static hosting is sufficient for browsers that require a secure context for sensor access.

## Sensor availability and error handling

Pocket Level does not show `0.0°` as a live value before the first sensor sample. If motion data stops for 1.2 seconds, or you leave the page, the live value clears and sensor actions pause. Held values stay marked as held. Usable new samples restore live measurements automatically without changing saved settings, zero references or calibration. Restart captures or calibration that were in progress.

The start screen detects and reports common sensor problems, including:

- neither Device Motion nor Device Orientation is available
- insecure context where the browser requires HTTPS
- motion / orientation permission denied
- local `file://` pages that receive no sensor events
- a browser or device that exposes the API but does not deliver usable orientation samples

Orientation events with missing or non-finite beta/gamma values are ignored. Numeric zero is a valid sensor value; absent values are never converted to zero.

When a fatal availability error is detected, **Start measuring** is disabled instead of leaving a non-working control active.

## Precision tools

### 2-second average

Tap **2s average** beside Hold or in Settings. The app averages the next two seconds of readings and holds the result. The desktop measurement panel also shows how much the readings varied.

### Capture when stable

Tap **Capture when stable**, put the phone in position, and take your hand away. After a one-second placement interval, the app waits for at least one second of fresh, stable readings. It holds the result once, or stops after 15 seconds without a stable result. You can cancel at any time. Changing mode/reference or leaving the page interrupts capture. Stability indicates repeatability, not certified accuracy.

### Saved-angle references

The reference label and nearby reset apply to the current mode. Surface compares gravity directions; keep the same phone heading and contact face when comparing. Edge compares the saved contact line, including when it crosses the nearest horizontal/vertical axis. The reference stays saved on this device until reset.

Older Edge references did not retain the contact direction and cannot be reconstructed safely. On upgrade, only those ambiguous Edge references reset once, with a notice. Compatible Surface references and two-point calibration are retained. Resetting calibration also resets references that used it.

### 180° two-point calibration

1. Put the phone on the surface and record the first calibration point.
2. Keep the same phone face against the same surface.
3. Rotate the phone 180° in the plane.
4. Record the second point.
5. Pocket Level estimates the constant X/Y sensor bias and stores the correction locally.

Calibration can be reset from the settings panel.

## Tag and publish a GitHub Release

An ordinary merge does not create a tag or GitHub Release. GitHub Actions publishes automatically only for a release request: add or change `.github/release-request.json` on `main` with a new version and matching release notes. It verifies that the requested tag matches `app.config.json`, checks the current main commit, runs the build and regression suite, and validates the downloadable HTML, self-extracting HTML, ZIP, and `SHA256SUMS.txt` before publishing.

Pull-request checks prepare and verify the downloads **without publishing**. An existing tag is never overwritten. Do not create the tag separately before merging.

Release notes: [v1.3.0](docs/releases/v1.3.0.md).

## Publish with GitHub Pages

The repository includes a workflow that builds the standalone HTML, verifies the repository, and deploys `dist/` to GitHub Pages.

1. Push the repository to GitHub as `htmlapps-pocket-level`.
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Push to `main`, or manually run **Deploy GitHub Pages** from the Actions tab.
4. After a successful deployment, the demo is available at `https://ttomohisa.github.io/htmlapps-pocket-level/`.

Each deployment rebuilds and verifies the generated files before publishing them.

## Development and build layout

```text
.
├─ src/index.template.html       # Application source
├─ app.config.json               # App metadata and version
├─ dependencies.json             # Embedded dependency manifest (currently none)
├─ build-standalone.bat          # Windows build entry point
├─ build-standalone.ps1          # Standalone HTML builder
├─ scripts/check-repository.ps1  # Build + repository verification
├─ scripts/package-release.ps1   # Release bundle + SHA-256 checksums
├─ dist/index.html               # Generated readable single-file app
├─ dist/index.self-extract.html  # Generated gzip self-extracting variant
└─ .github/workflows/
   ├─ build-standalone.yml       # Build validation
   ├─ deploy-pages.yml           # Automatic GitHub Pages deployment
   └─ publish-release.yml        # Tag + GitHub Release on a release request
```

### Build on Windows

```bat
build-standalone.bat
```

Or run the repository check directly (requires Node.js 22 or later for the regression tests):

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\scripts\check-repository.ps1
```

Generated files include:

- `dist/index.html`
- `pocket-level.html` (the identical readable root download)
- `dist/index.self-extract.html`
- `dist/build-manifest.json`
- `dist/dependency-manifest.json`

Edit `src/index.template.html`, not the generated files in `dist/` or `pocket-level.html`. The build refreshes the root download from the same rendered source even when `app.config.json` specifies a different readable output path.

The repository check runs synthetic sensor and Settings-control regressions against the source, readable build, root download, and decompressed self-extract payload, plus default/custom build-path drift tests. No browser sensor permissions or physical devices are used by these tests. Real-phone HTTPS checks are still required to evaluate physical sensor accuracy and browser layout. PowerShell 7 can also run the check on Linux/macOS; set `PWSH_PATH` if its executable is not named `pwsh`.

## Privacy and runtime network protection

Pocket Level is designed as a local-first utility.

- Sensor readings stay in browser memory
- Calibration and preferences are stored only in `localStorage` when available
- No camera, microphone, GPS, account, or cloud storage is used
- No analytics or telemetry is included
- No third-party runtime library is required
- The generated HTML uses a Content Security Policy containing `connect-src 'none'`

GitHub Pages serves the initial HTML. Following the GitHub link opens an external page; the app does not send it any sensor readings.

## Limitations

- Sensor accuracy varies by phone model, browser, calibration state, case and physical contact geometry. Calculated rise is an estimate, not a measurement with millimeter accuracy.
- A camera bump, rounded case, buttons, or uneven phone edge can introduce mechanical error even if the sensor itself is accurate.
- Some browsers restrict Device Orientation / Motion on local `file://` pages; use HTTPS when sensor events are unavailable.
- iOS and some other browsers require an explicit user gesture before motion / orientation permission can be requested.
- Wake Lock, vibration, and audio feedback depend on browser support and user settings.
- The app is not certified measuring equipment and should not be used where calibrated professional measurement is required.

## Dependencies

Pocket Level currently uses **no third-party runtime library**. Sensor processing, calibration, drawing, UI, persistence, and averaging are implemented with browser-native APIs and application code.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency information.

## Contributing

Bug reports and feature proposals are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## License

Copyright © 2026 ttomohisa

Licensed under the [MIT License](LICENSE).

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** copies only public build details. Input and filenames stay out of the clipboard.
