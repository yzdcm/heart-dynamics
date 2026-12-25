# Heart Dynamics V2.5

[简体中文](README.md) | **English**

**[在线体验 / Launch interactive demo](https://yzdcm.github.io/heart-dynamics/)**

Open [心脏动力学-V2.5.html](心脏动力学-V2.5.html) in a supported browser. No installation, sign-in or model download needed.

V2.3 historical baseline: enables pericardial and septal coupling by default, retaining the legacy comparison; adds adult variants and optional acoustic windows. Reduces repeated DOM updates and adds a strictly guarded exact neutral-reference cache. Integrated GPU retesting suggests improved slow frames, not faster cold startup; final optimization not retested on RTX or real Apple devices.

V2.5 adds representative ventricular-cell excitation–contraction coupling, current/calcium/myofilament visualization, active-stress-driven biventricular pressure, and a conditional third-heart-sound demonstration. V2.3 and older versions remain available. Numerical and interaction tests have been run, but independent review identified rapid rate transitions, force–frequency behavior, some reference-beat, UI and ultrasound issues; fixes are underway. Not for clinical use.

## 版本记录 / Version history

| 版本 / Version | 变化 / Changes | SHA-256 |
|---|---|---|
| [心脏动力学-V2.5.html](心脏动力学-V2.5.html) | Excitation–contraction coupling and conditional S3; fixes pending | `c1ac1694ff0ab47300d6090f9dce28a2013e175129851af331b3a9e6d93eb9ba` |
| [心脏动力学-V2.3.html](心脏动力学-V2.3.html) | Default biventricular mechanics, adult variants, acoustic windows and performance | `60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732` |
| [心脏动力学-V2.2.html](心脏动力学-V2.2.html) | Pharmacology expansion | `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1` |
| [心脏动力学-V2.1.html](心脏动力学-V2.1.html) | Coronary, physiology and Doppler labs | `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c` |
| [V2](心脏动力学-V2.html) | Original drug lab | `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7` |
| [V1.2](心脏动力学-V1.2.html) / [V1.1](心脏动力学-V1.1.html) | Original historical versions | [release.sha256](release.sha256) |
| [V1](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) | Original release | — |

## 技术报告与验证 / Technical reports and verification

- [V2.5 技术报告 / Technical report](docs/TECHNICAL_REPORT_V2.5.md)
- [V2.1 Coronary, physiology and Doppler labs](docs/V2_IMPROVEMENT_CANDIDATE.md)
- [V2.2 Pharmacology expansion](docs/V2_PHARMACOLOGY_CANDIDATE.md)
- [V2.3 Default biventricular mechanics, adult variants, acoustic windows and performance](docs/V2_BIVENTRICULAR_CANDIDATE.md)
- [V2 技术报告 / Technical report](docs/TECHNICAL_REPORT_V2.md)
- [V2 验证 / Verification](docs/VALIDATION_V2.md)
- [V1.2](docs/TECHNICAL_REPORT_V1.2.md) / [V1.1](docs/TECHNICAL_REPORT_V1.1.md) / [V1](docs/TECHNICAL_REPORT.md)
- [CHANGELOG](CHANGELOG.md) · [NOTICE](NOTICE.md) · [MIT LICENSE](LICENSE)

## 构建 / Build

Python 3.10+ is only required for rebuilding or verification.

```sh
python build.py
python tests/check_release.py --syntax-check
```

Published HTML retains the exact verified bytes. See release.sha256. This is a normal-adult physiology educational simulator, not a medical device, diagnosis, treatment or clinical dose calculator; no patient data.

Feedback or academic collaboration: yzdcmdsb@gmail.com · [GitHub Issues](https://github.com/yzdcm/heart-dynamics/issues)
