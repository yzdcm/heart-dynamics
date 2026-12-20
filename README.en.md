# Heart Dynamics V1.1

[简体中文](README.md) | **English**

**[Launch the interactive demo](https://yzdcm.github.io/heart-dynamics/).** No download, installation or sign-in needed.

For offline use, download and extract the repository, then double-click [心脏动力学-V1.1.html](心脏动力学-V1.1.html) and open it in desktop Chrome or Edge. No Python, sign-in or model download is needed. GitHub's file preview does not run the simulator. The HTML is **5,291,305 bytes**; see [release.sha256](release.sha256) for the SHA-256 digest.

To verify, run `sha256sum -c release.sha256` in this directory. On Windows, run `Get-FileHash -Algorithm SHA256 ".\心脏动力学-V1.1.html"` in PowerShell and compare the hash against the manifest.

## What to explore

Rotate the 3D heart, isolate myocardium, valves or vessels, and compare pressure, volume, ECG and valve closure during the same beat. Change physiological conditions or manually adjust heart rate, contractility or load; compare how the circulation and waveforms respond.

- **Six modules:** structure and flow, coronary circulation, conduction, autonomic control, echocardiography and an integrated view.
- **Ultrasound and atlas:** 36 presets, a 3D locator and a live section. Compare grayscale, color flow, PW, flow traces and M-mode. The in-app bilingual atlas and walkthrough introduce the controls. Use the language switch at the top to select English or Chinese.
- **Requirements and limits:** A browser with WebGL 2 is required. The model runs offline; external references require a network. Geometry, images, traces and heart sounds are synthetic teaching material, not data from patients or real people. This is not a medical device and is not for diagnosis, treatment or individual quantitative measurement.

## Documentation

| Document | 中文 | English |
|---|---|---|
| V1.1 changelog | [更新日志](CHANGELOG.md) | [Changelog](CHANGELOG.md#english) |
| V1.1 technical addendum | [技术增补](docs/TECHNICAL_REPORT_V1.1.md) | [Technical addendum](docs/TECHNICAL_REPORT_V1.1.md#english) |
| V1 model, algorithms and verification | [技术报告](docs/TECHNICAL_REPORT.md) | [Technical report](docs/TECHNICAL_REPORT.en.md) |
| Provenance and third-party notices | [素材与第三方声明](NOTICE.md) | [Notices](NOTICE.md#english) |

The [pinned V1 archive](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) preserves the original release.

## Rebuild from source

Building is only necessary for modifying or independently verifying the release. Python 3.10+ and its standard library suffice. No npm, CDN or server is needed. From the repository root:

```sh
python build.py
python tests/check_release.py
```

The build writes `dist/心脏动力学-V1.1.html`, leaving the root artifact untouched. The second command rebuilds in a temporary directory and compares the bytes with the root HTML. If Node is installed, add `--syntax-check` to check the main scripts and the Worker.

```sh
# Node: compare synchronous and Worker-entry numerics and check beat-volume balance.
python tests/check_engine.py --engine v8

# Playwright and Chromium: exercise all six modules and apical four chamber offline.
python tests/check_offline_entry.py "心脏动力学-V1.1.html" --browser "/path/to/chromium"

# Playwright and Chromium: test both languages, the atlas, keyboard and narrow layouts.
python tests/check_product_ui.py "心脏动力学-V1.1.html" --browser "/path/to/chromium" --strict
```

All 69 files under `src/` are used by the page or Worker build. The HTML in `src/layout/` consists of UI fragments, not standalone pages. The assembly order is in `manifest.json`; [VERSION](VERSION) records the formal version. If the shipped HTML changes, use a new version and verify the corresponding filename and digest without overwriting the archive.

## Licensing and feedback

Original code, teaching material, meshes and atlas thumbnails are [MIT-licensed](LICENSE). Three.js and Earcut retain their MIT and ISC terms. Keep the original license texts and attribution when redistributing; see [Notices](NOTICE.md#english).

Medical professionals, students, cardiologists and researchers are welcome to [report issues](https://github.com/yzdcm/heart-dynamics/issues), including anatomical or physiological corrections. Please include the version, module or view, settings, and a reference when available. Do not include patient-identifiable data.
