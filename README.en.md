# Heart Dynamics V2.7

[简体中文](README.md) | **English**

**[在线体验 / Launch interactive demo](https://yzdcm.github.io/heart-dynamics/)**

Open [心脏动力学-V2.7.html](心脏动力学-V2.7.html) in a supported browser. No installation, sign-in or model download needed.

## From V2.6 to V2.7

- **Seven population presets, up from three.** New examples cover a 10-year-old schoolchild, a 15-year-old adolescent, a smaller adult and a taller adult. Body size affects the resting state, stroke volume and echo scale. Drug administration and absolute coronary perfusion are unavailable in the two pediatric examples.
- **Watch flow with the acoustic window on.** The window changes from optional to on by default. Color Doppler, PW, CW, TDI and M-mode now mask only what the beam cannot observe, instead of disabling entire views. A missing echo is not zero velocity.
- **Choose your pinned monitors.** Wiggers, 12-lead ECG, the pressure–volume loop and flow metrics are pinned by default in all six modules. Pin any of the ten entries in Settings → General; the rest stay under More. Action potentials, the membrane-current/ion-channel experiment and ventricular excitation–contraction coupling remain separate.
- **Find features more easily.** A more prominent Settings button opens General first, with language in the first row. The tour now has eight steps; the atlas groups its existing 15 chapters into four sections. The header drops the excitation–contraction subtitle, not the feature.
- **S₃ is filling-dependent by default; the speaker still starts muted.** Qualifying markers can be located on Wiggers without turning sound on; narrow screens scroll to the heart-sound row. Infusion controls distinguish the target plateau Cp∞ from plasma Cp and effect-site Ce. The existing distribution and lag algorithm is unchanged.

[Full changelog](CHANGELOG.md) · [V2.7 technical report and verification limits](docs/TECHNICAL_REPORT_V2.7.md)

V2.3 historical baseline: enables pericardial and septal coupling by default, retaining the legacy comparison; adds adult variants and optional acoustic windows. Reduces repeated DOM updates and adds a strictly guarded exact neutral-reference cache. Integrated GPU retesting suggests improved slow frames, not faster cold startup; final optimization not retested on RTX or real Apple devices.

V2.6 is the V2.5 maintenance release, addressing 15 confirmed findings plus two adjacent software issues: pacing history, force–frequency response, periodic reference convergence, drug baselines, coronary-switch conservation, ultrasound plane selection and heart-sound event scheduling. Numerical checks cover 233 hemodynamic scenarios, 13,202 beats and 18,807,499 samples. Paired tests across two GPUs found changes of no more than 0.10 ms in rAF p95 for three main views; the stricter 103 bpm cold reference adds about 35–37 ms. Quiet-breathing S2 and extreme-combination RV valve timing remain calibration limitations; physiological extremes are not forcibly clamped. Educational use only.

V2.6 is the official historical designation. The brief V2.5.1 designation is superseded; its historical download and checksum remain available.

## 版本记录 / Version history

| 版本 / Version | 变化 / Changes | SHA-256 |
|---|---|---|
| [心脏动力学-V2.7.html](心脏动力学-V2.7.html) | 健康人群、局部声窗、自选监测及条件 S₃ / Healthy populations, local acoustic shadows, pinned monitors and filling-dependent S₃ | `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e` |
| [心脏动力学-V2.6.html](心脏动力学-V2.6.html) | V2.5 修复版 / Maintenance release | `75a20dfb8cb582c9812a03e7dc7e7e6a04f6aea85a6959f80538417919dd7b88` |
| [心脏动力学-V2.5.html](心脏动力学-V2.5.html) | Original V2.5 (historical baseline) | `c1ac1694ff0ab47300d6090f9dce28a2013e175129851af331b3a9e6d93eb9ba` |
| [心脏动力学-V2.3.html](心脏动力学-V2.3.html) | Default biventricular mechanics, adult variants, acoustic windows and performance | `60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732` |
| [心脏动力学-V2.2.html](心脏动力学-V2.2.html) | Pharmacology expansion | `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1` |
| [心脏动力学-V2.1.html](心脏动力学-V2.1.html) | Coronary, physiology and Doppler labs | `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c` |
| [V2](心脏动力学-V2.html) | Original drug lab | `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7` |
| [V1.2](心脏动力学-V1.2.html) / [V1.1](心脏动力学-V1.1.html) | Original historical versions | [release.sha256](release.sha256) |
| [V1](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) | Original release | — |

## 技术报告与验证 / Technical reports and verification

- [V2.7 技术报告 / V2.7 technical report](docs/TECHNICAL_REPORT_V2.7.md)
- [人群、设置、图谱等分项验收 / Population, settings and atlas checks](docs/V2.7_INTEGRATED_VERIFICATION.md) · [声窗与监测验收 / Acoustic-window and monitor checks](docs/ACOUSTIC_MONITOR_FOLLOWUP_VERIFICATION.md)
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

Published HTML retains the exact verified bytes. See release.sha256. This educational simulator illustrates healthy cardiac physiology in selected pediatric and adult examples. It is not a medical device and provides no diagnosis, treatment or clinical doses. It uses no patient data.

Feedback or academic collaboration: yzdcmdsb@gmail.com · [GitHub Issues](https://github.com/yzdcm/heart-dynamics/issues)
