# WinMouseFix

**Mac-style smooth scrolling, elastic rubber-banding, momentum arrest, and button gestures for Windows 11 — completely driverless.**

> **Credits & Inspiration**
> WinMouseFix is deeply inspired by and brings the scroll physics, UX, and spirit of [**Mac Mouse Fix**](https://macmousefix.com/) by [**Noah Nuebling**](https://github.com/noah-nuebling/mac-mouse-fix) to Windows 11. Full credit goes to Noah Nuebling for creating Mac Mouse Fix and designing the original scroll-feel curves and interaction model that inspired this Windows port.

## Download

- **Website & Installer:** https://win-mouse-fix.lux.here.now/
- **Auto-Updater Feeds:**
  - Stable: `https://win-mouse-fix.lux.here.now/appcast.json`
  - Beta: `https://win-mouse-fix.lux.here.now/appcast-beta.json`

## Key Features

- **Zero-Driver Precision Touchpad Scrolling (Windows 11 24H2+ / 25H2+):** Uses Windows 11's native `CreateSyntheticPointerDevice2(PT_TOUCHPAD)` API to stream 120 Hz two-finger Precision Touchpad pan gestures — giving genuine elastic rubber-banding and smooth DirectManipulation inertia with **no kernel driver and no Test Mode required**.
- **Optional Virtual Driver Backends:** Also supports a signed `usbip-win2` UDE backend and a KMDF VHF virtual Precision Touchpad driver (`vhf-ptp/`) for older Windows builds or elevated Admin windows.
- **Smart Momentum Arrest:** Instant catch-to-stop on direction reversal or free-spin wheel deceleration, plus File Explorer (`DirectUIHWND`) 16-bit overflow protection so fast scrolling stays smooth and never jumps back to the top.
- **Logitech HID++ & Button Gestures:** Remap side, thumb, and tilt-wheel buttons to 4-Way Desktop / Mission Control drags, Window Exposé, Volume & Brightness wheels, Smart Zoom, and custom shortcuts.
- **Per-App Overrides & Built-In Auto-Updater:** Configure scroll mode, speed, and direction per application, with SHA-256 verified Stable & Beta auto-updates.

## Repository Structure

- `mmf-win-bridge/` — Main Windows C# tray/bridge app, WebView2 settings UI, 120 Hz scroll physics engine (`PtpScrollSession.cs`, `ScrollAnalyzer.cs`, `SmoothWheelSession.cs`), Logitech HID++ driver, and `AutoUpdater.cs`.
- `installer/` — Inno Setup 6 script (`setup.iss`), Windows build script (`build_installer.ps1`), release pipeline (`release_windows.sh`), and `appcast.json` / `appcast-beta.json`.
- `release-site/` — Static download page (`index.html`) published to `https://win-mouse-fix.lux.here.now/`.
- `mmf-qa-suite/` — Automated end-to-end hardware-grade QA suite using `MmfVhfMouse` + GDI visual rubber-band verification.
- `vhf-ptp/` & `vhf-mouse/` — Optional KMDF+VHF virtual HID drivers (Touchpad & QA Mouse).

## License

See [LICENSE](LICENSE). Distributed free of charge with attribution to **Noah Nuebling** and **Mac Mouse Fix**.
