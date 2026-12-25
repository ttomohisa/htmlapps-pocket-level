# APP_SPEC.md

## 1. Product identity

- **Name:** Pocket Level
- **Purpose:** Turn a smartphone into a fast, install-free spirit level / inclinometer using browser motion sensors.
- **Primary users:** Smartphone users who need a level for quick DIY, furniture, shelf, appliance, photo-frame, or everyday alignment checks.
- **Release artifacts:** `dist/index.html` and `dist/index.self-extract.html`.

## 2. Problem and outcome

Users often need a spirit level only briefly and do not want to install a native app. Pocket Level opens from a URL and immediately provides a touch-first level UI. All sensor processing is local and there is no runtime network dependency.

## 3. Core user flow

1. Open over HTTPS on a smartphone.
2. Tap **Start measuring** and grant motion-sensor permission if requested.
3. Choose **Surface** or **Edge / plumb**.
4. Place the phone on the surface or against an edge and read the bubble / angle.
5. Optionally save a zero reference or hold a reading.
6. Open Settings to choose the primary unit, tolerance, feedback or calibration.

## 4. Functional requirements

- Surface mode with two-axis bullseye and X/Y angles.
- Edge / plumb mode with one-axis bubble and angle.
- Slope percentage derived from the active angle.
- Settings choice of Angle (default) or Slope (%) for the primary readout, including held and averaged results; secondary angles and tolerance remain in degrees.
- Adjustable level tolerance: 0.1°, 0.3°, 0.5°, 1.0°.
- In Surface mode, optionally set a signed target slope (%) or angle (°) on the calibrated device X or Y axis. Show actual, target and actual minus target together, using percentage points for a slope difference. Indicate the existing angular tolerance on the result only; do not change main reading, physical zero, bubble or level feedback.
- Independently accept a positive horizontal distance in mm and estimate rise magnitude from that distance and the selected axis slope. Use the corrected angle from level even when a saved zero is active. Suppress numerical results when face down, within 1° of vertical or live readings are interrupted. Clearly label any valid held result. Do not propose which side to lift.
- Keep both tools opt-in and out of Edge / plumb measurement, where nearest-axis folding cannot identify a physical grade.
- Stability indicator derived from recent sensor variance.
- Locally saved reference per measurement mode, labeled beside the main reading with a current-mode reset.
- User-armed automatic stable capture with placement time, cancellation, freshness checks, and timeout.
- Hold / resume current reading.
- Optional vibration and generated tone when entering the level tolerance while stable.
- Screen Wake Lock when available and enabled.
- 2-second average precision measurement that freezes the averaged result and reports spread in the desktop panel.
- 180° two-point surface calibration: record twice on the same surface after rotating the phone 180°, then estimate device-side X/Y bias with `(position1 + position2) / 2`.
- Persist language, mode, valid primary readout preference, tolerance, feedback settings, zero references, and calibration in localStorage when available.
- Japanese and English in the same HTML.
- Light-only UI.

## 5. Data and privacy

- Motion / orientation values are processed in memory only.
- Preferences and calibration values may be stored in localStorage.
- No analytics, telemetry, remote API, camera, microphone, GPS, account, or cloud storage.
- CSP keeps `connect-src 'none'`.

## 6. UX decisions

- The primary screen exposes mode switching, zero, Hold, 2-second average, automatic capture, and Settings. On phones, the measurement screen omits introductory text and auxiliary cards, uses three dock actions, and places Settings in the header. The reference row is shown only when a custom zero is active; desktop keeps its information panels.
- Advanced calibration stays in Settings; the existing average is also available beside Hold.
- Smartphone layout should feel like a native measuring instrument, with large visual feedback and a thumb-friendly sticky control dock.
- Header language and help controls are icon/text-only without filled backgrounds. Japanese UI shows `EN`; English UI shows `JA`. The language target and Help accessible name / tooltip use the current UI language. The Japanese local-processing badge reads `完全ローカル処理`.
- Native modal dialogs lock scrolling on both page roots until the last modal closes. Dialog content remains independently scrollable; close buttons, Esc, and backdrop clicks dismiss the active modal. Non-modal open dialogs do not lock the page.
- The header contains no version or duplicate hero. Keep Pocket Level and its language / Help controls legible in both languages at 320px, 360px, 390px and desktop widths.
- End Help with a keyboard-accessible About this app disclosure containing the version, UTC build time and full MIT license. Keep the dialog header visible and the final Help and Settings controls reachable by scrolling the body.
- On desktop, show a shield and Fully local processing before measurement, plus a footer with version, MIT License and a GitHub link. Hide the badge in the phone layout (width ≤760px or landscape width ≤1024px and height ≤520px), not the measuring dock.
- Keep the whole bubble within its gauge, including at diagonal and steep angles. Limit only the displayed travel; never change the reported angle, slope or tolerance.
- No dark mode.

## 7. Browser / platform behavior

- Target current stable Chromium, Safari, and Firefox where motion APIs are exposed.
- Some browsers require HTTPS and explicit permission for motion/orientation data.
- `file://` builds must open and render without network access, but sensor acquisition is not guaranteed from `file://`; HTTPS deployment is the supported measurement environment.
- Wake Lock requires a supporting secure context and falls back silently when unavailable.
- Vibration may be unavailable on some browsers; it is optional feedback only.

## 8. Measurement limitations

- This is a convenience tool, not certified measuring equipment.
- Phone sensor quality, sensor calibration, case geometry, camera bumps, and contact points affect accuracy.
- Two-point calibration estimates device-side bias but cannot eliminate changing contact geometry.

## 9. Performance

- Sensor updates should render without rebuilding large DOM sections.
- Bubble movement uses transforms.
- Recent-sample windows are bounded.
- No third-party dependency is required.

## 10. Acceptance criteria

- Both release HTML variants are fully self-contained.
- No external script, stylesheet, font, image, frame, or runtime connection is present.
- `connect-src 'none'` remains in CSP.
- UI works at 320px and desktop widths.
- Keyboard focus is visible and dialogs support Esc/backdrop cancellation.
- Japanese / English switching does not reload.
- Simulated DeviceMotion input updates Surface and Edge views without console errors.
- Valid preferences and zero references persist when available. A held reading lasts only for the session; invalid language values or null stored settings must not prevent startup.
- Precision averaging and two-point calibration fail safely when there are insufficient sensor samples. Verify silence, recovery, permissions, page hide/restore and numerical target/rise in both packaged variants.

## 11. Non-goals

- Construction-grade accuracy certification.
- Camera-assisted AR angle measurement.
- Cloud history or accounts.
- GPS, compass heading, or magnetometer-based navigation.
- Themes / dark mode.


## Sensor availability behavior

- Orientation fallback accepts only finite numeric beta/gamma values. Missing/null axes must not become a false zero reading; numeric zero is valid. Recent motion readings retain the existing 500 ms preference.
- The meter must not present `0.0°` as a live measurement until at least one real motion/orientation sample has been received.
- If the browser/device exposes neither Device Motion nor Device Orientation, disable the start button and explain that the environment is unsupported.
- If the page is not a secure context, disable the start button and explain that HTTPS is required.
- On iOS-style permission APIs, start Motion and Orientation permission requests synchronously from the same user gesture before awaiting either result.
- If permission is denied, or no sensor event arrives after starting, return to the start overlay, show a specific reason, and disable the start button for that page load.
- For `file://` with no sensor events, explicitly explain that the local HTML opening method is not supported by that browser and recommend the HTTPS-hosted version.
- Sensor-dependent actions such as Set zero, Hold, precision averaging, and calibration remain disabled until real sensor data is available. After starting, silence for 1200 ms or leaving the active page clears live data and disables new captures, level signals and wake lock. Cancel pending captures and calibration without mutating saved settings or a deliberately held result.
- Ignore invalid, stale or pre-resume events. The first fresh foreground sample starts a new filter and stability window and restores live controls. A held value must not appear live and remains held until Resume or an action that explicitly clears it (such as switching mode).
- The static HTML may still open through `file://`, but sensor measurement itself is browser-dependent and is only a guaranteed target when served from a supported secure context.


- Surface inclination/reference separation uses corrected unit vectors; averaged and live slope share unavailable handling at 90 degrees or beyond.
- Edge saved references retain an undirected contact-line angle. Ambiguous legacy Edge zeros reset once with a notice; compatible Surface calibration/reference data is preserved.

## Offline application information

- Keep the app title, language switch and Help in the header. Use the desktop footer for the version, the app license and the configured GitHub link. At 820 CSS pixels or less hide the informational footer, preserving controls and operational notices.
- Finish Help with a collapsed **アプリ情報 / About this app** section. Show the same release version, a UTC build timestamp and the original license. Keep the source address readable offline. A repository link opens only at the user's request.
- Copy only the public app name, version, build time, variant and source revision when available. If clipboard access fails, offer the same text for manual copying. Never read the clipboard or include file paths or user input in this operation.
- Test both languages with a keyboard, a narrow viewport and a clean offline browser. Verify the last line of the license is reachable, Escape closes Help and keyboard focus returns to the trigger.
- Keep `src/app-info.json` aligned with `LICENSE`, the repository configuration and the actual distributed components. The builder reads these files locally through `scripts/expand-app-info.ps1`. Review the original attribution, license, notice, applicable source and distribution terms before changing a component or its recorded digest. Bundled text hashes use UTF-8 without BOM, trimmed and with LF line endings.
