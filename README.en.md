# Heart Dynamics V2.8

[Launch the currently deployed demo](https://yzdcm.github.io/heart-dynamics/) · [简体中文](README.md) · [Offline HTML](心脏动力学-V2.8.html) · [Changelog](CHANGELOG.md) · [V2.8 release notes](docs/RELEASE_NOTES_V2.8.md) · [V2.8 technical report](docs/TECHNICAL_REPORT_V2.8.md)

Explore normal cardiac physiology in one offline file. Watch valves and blood flow in 3D alongside a Wiggers diagram, 12-lead ECG, pressure–volume loop and flow measurements from the same beat. Download **心脏动力学-V2.8.html** and open it in a browser; no installation or connection is needed. GitHub’s file preview shows source rather than the running simulator.

**V2.8 puts the comparison condition in your hands.** View the existing seven subjects at one 3D scale, distinguish absolute from indexed stroke volume, compare conduction and aortic pressure in the age-10 and age-15 examples, isolate positive beta chronotropy in the older adults, and compare adult drug inputs at equal amount, plasma increment, plateau or rate. [Three worked experiments](docs/RELEASE_NOTES_V2.8.md) include settings and example readings.

- **Switch subject:** Open **Settings → Physiology** or the whole-body scenario selector. Common 3D scale changes framing, not pressure or flow.
- **Compare:** In **Steady-state comparison**, select a subject for each arm. Cardiac index and stroke volume index use each preset’s own body surface area. Changing height or mass on the Measurements page does not change the subject or its PK.
- **Interpret carefully:** The seven subjects are discrete teaching examples, not clinical ranges or patient-specific reconstructions. Drug amount U and volume L* have no clinical conversion. Pediatric dosing is unavailable.
- **Find existing features:** [Settings](docs/V2.7_SETTINGS.md) · [Monitor customization](docs/MONITOR_CUSTOMIZATION_V2.7.md) · [Atlas navigation](docs/V2.7_ATLAS_GUIDE.md). Wiggers, 12-lead ECG, pressure–volume and flow are pinned by default; other monitors can be pinned or moved back in Settings.

### Reproduce the checks

From the repository root, use Python 3 for the build and Node.js for syntax and numerical checks. The desktop browser test additionally requires Python Playwright and Microsoft Edge. On Windows, use `py -3` in place of `python` if the latter command is unavailable.

```sh
python build.py ../heart-dynamics-local.html --syntax-check
python tests/check_release.py --syntax-check
node tests/cohort28.cjs
node tests/population_v28_numeric.cjs
python tests/browser28.py
```

`release.sha256` identifies the packaged HTML. `check_release.py` checks those hashes, the source manifest and cache, and rebuilds the current release byte for byte. The manual build above writes outside the repository, so it is not mistaken for a release. For methods and coverage, see the [technical report](docs/TECHNICAL_REPORT_V2.8.md).

[Earlier releases](https://github.com/yzdcm/heart-dynamics/releases) · [MIT license](LICENSE) · [Third-party notices](NOTICE.md)
