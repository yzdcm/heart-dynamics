# Heart Dynamics V2.7

[简体中文](README.md) | **English**

**[在线体验 / Launch interactive demo](https://yzdcm.github.io/heart-dynamics/)**

Open [心脏动力学-V2.7.html](心脏动力学-V2.7.html) in a supported browser. No installation, sign-in or model download needed.

V2.7 revised release: General first with language inside; only Wiggers, 12-lead, pressure–volume and flow metrics are pinned by default. All ten monitors can be pinned, restored to defaults or accessed under More. Separate action potentials, legacy membrane-current/ion-channel teaching and ventricular E–C coupling remain available. Filling-dependent S₃ and acoustic windows are on by default. Color, PW, CW, TDI and M-mode now use locally available beam returns, rather than global disabling; missing echoes do not mean zero velocity. Independent verification covered 58,343 samples; the original V2.7 numerical worker is unchanged. In a small paired two-GPU sanity check, sustained echo and integrated callbacks were close, with about 0.12 s added to first default echo. No claim of universally unchanged performance.

The initial V2.7 is preserved at the [archived tag](https://github.com/yzdcm/heart-dynamics/tree/v2.7-original) (SHA-256 `95abea1eb1c85b20b6e772b2100f7037dc0247a8eb1134d2ea963ada6d9a8330`); current V2.7 is the revised official build.

V2.7 reorganizes settings, monitoring and the atlas: Physiology, Echo and General settings; direct core monitors with Wiggers retained; eight onboarding steps including Settings; 15 atlas chapters in four groups. Adds four educational healthy-population examples (age 10, age 15, smaller adult, taller adult). Clarifies the infusion target and fixes narrow-screen S₃ navigation without changing existing PK or S₃ event algorithms. All 54 legacy adult numerical fingerprints matched; 152 dynamic beats passed conservation checks. Pediatric pharmacology, absolute coronary flow, age-specific anatomy and electrophysiology remain uncalibrated. Earlier paired GPU tests found near-stable RTX performance but a reproducible AMD E–C callback-tail increase; the later onboarding/atlas addendum was not independently rebenchmarked end to end. Educational only.

V2.3 historical baseline: enables pericardial and septal coupling by default, retaining the legacy comparison; adds adult variants and optional acoustic windows. Reduces repeated DOM updates and adds a strictly guarded exact neutral-reference cache. Integrated GPU retesting suggests improved slow frames, not faster cold startup; final optimization not retested on RTX or real Apple devices.

V2.6 is the V2.5 maintenance release, addressing 15 confirmed findings plus two adjacent software issues: pacing history, force–frequency response, periodic reference convergence, drug baselines, coronary-switch conservation, ultrasound plane selection and heart-sound event scheduling. Numerical checks cover 233 hemodynamic scenarios, 13,202 beats and 18,807,499 samples. Paired tests across two GPUs found changes of no more than 0.10 ms in rAF p95 for three main views; the stricter 103 bpm cold reference adds about 35–37 ms. Quiet-breathing S2 and extreme-combination RV valve timing remain calibration limitations; physiological extremes are not forcibly clamped. Educational use only.

V2.6 is the official historical designation. The brief V2.5.1 designation is superseded; its historical download and checksum remain available.

## 版本记录 / Version history

| 版本 / Version | 变化 / Changes | SHA-256 |
|---|---|---|
| [心脏动力学-V2.7.html](心脏动力学-V2.7.html) | 设置、监测、图谱及健康人群 / Settings, monitors, atlas & healthy populations | `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e` |
| [心脏动力学-V2.6.html](心脏动力学-V2.6.html) | V2.5 修复版 / Maintenance release | `75a20dfb8cb582c9812a03e7dc7e7e6a04f6aea85a6959f80538417919dd7b88` |
| [心脏动力学-V2.5.html](心脏动力学-V2.5.html) | Original V2.5 (historical baseline) | `c1ac1694ff0ab47300d6090f9dce28a2013e175129851af331b3a9e6d93eb9ba` |
| [心脏动力学-V2.3.html](心脏动力学-V2.3.html) | Default biventricular mechanics, adult variants, acoustic windows and performance | `60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732` |
| [心脏动力学-V2.2.html](心脏动力学-V2.2.html) | Pharmacology expansion | `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1` |
| [心脏动力学-V2.1.html](心脏动力学-V2.1.html) | Coronary, physiology and Doppler labs | `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c` |
| [V2](心脏动力学-V2.html) | Original drug lab | `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7` |
| [V1.2](心脏动力学-V1.2.html) / [V1.1](心脏动力学-V1.1.html) | Original historical versions | [release.sha256](release.sha256) |
| [V1](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) | Original release | — |

## 技术报告与验证 / Technical reports and verification

- [V2.7 修订技术报告与验收 / Revised release technical report and verification](docs/ACOUSTIC_MONITOR_FOLLOWUP_VERIFICATION.md)

- [V2.7 技术报告与验证 / Technical report and verification](docs/V2.7_INTEGRATED_VERIFICATION.md)
- [健康人群 / Healthy populations](docs/HEALTHY_POPULATIONS_V2.7.md) · [设置 / Settings](docs/V2.7_SETTINGS.md) · [新手引导 / Onboarding](docs/V2.7_ONBOARDING.md) · [说明图谱 / Atlas](docs/V2.7_ATLAS_GUIDE.md)

- [V2.6 修复技术报告与验收 / Maintenance technical report and verification](docs/V2.5_REPAIR_VERIFICATION.md)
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
