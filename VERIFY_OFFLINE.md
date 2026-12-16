# Offline / no-network verification

1. Build the repository.
2. Open `dist/index.html` with browser developer tools and verify no runtime request is made after the document load.
3. Confirm the CSP contains `connect-src 'none'`.
4. Open `dist/index.html` and `dist/index.self-extract.html` directly through `file://` and confirm the UI renders.
5. In both versions, switch languages. Open Help, scroll to **About this app** and use Enter or Space to expand it and the license. Check the version against `app.config.json`, the UTC time against `dist/build-manifest.json` (`generatedAt`, to the minute), and the text against `LICENSE`. No external request is required. The desktop GitHub link is an explicit navigation, not part of this check.
6. At phone widths and in short landscape, check that the footer is hidden, Start is clear of the dock, and the last Settings action is reachable. Close dialogs by Esc, the close button and the backdrop.
7. With Playwright and Chromium installed, run `node scripts/mobile-layout.browser.cjs` for offline UI checks with simulated permission and motion events. The self-extractor requires `DecompressionStream`; use the readable HTML if unavailable.
8. With a synthetic Surface X grade of 2%, set the target to 2% and the horizontal distance to 800 mm in **Target & rise**. Confirm the main reading remains an angle, the target difference is 0 percentage points, and the estimate is about 16 mm. Save a zero at this angle: the main reading should be 0°, and the estimate must stay 16 mm.
9. Stop sending test events for at least 1.2 seconds. Check that the live angle and rise clear and sensor controls disable. Resume valid input, then intentionally Hold and stop input again: the held values should remain explicitly labeled. A face-down / near-vertical reading cannot produce a new estimate. Switch to Edge and verify the optional results are hidden.
10. For real measurements, test over HTTPS on a supported smartphone. Sensor access may be blocked on `file://`. Synthetic events do not establish sensor accuracy or verify native prompts, vibration, sound or screen wake lock.
