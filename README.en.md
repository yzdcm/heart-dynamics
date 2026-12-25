# Heart Dynamics V2.2

[简体中文](README.md) | **English**

**[在线体验 / Launch interactive demo](https://yzdcm.github.io/heart-dynamics/)**

Open [心脏动力学-V2.2.html](心脏动力学-V2.2.html) in a supported browser. No installation, sign-in or model download needed.

Extends normalized exposure ranges, competitive occupancy and intrinsic efficacy (including partial agonism), and 12 educational drug options (including a non-clinical beta-2 research tool). Model units cannot be converted to clinical doses.

## 版本记录 / Version history

| 版本 / Version | 变化 / Changes | SHA-256 |
|---|---|---|
| [心脏动力学-V2.2.html](心脏动力学-V2.2.html) | Pharmacology expansion | `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1` |
| [心脏动力学-V2.1.html](心脏动力学-V2.1.html) | Coronary, physiology and Doppler labs | `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c` |
| [V2](心脏动力学-V2.html) | Original drug lab | `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7` |
| [V1.2](心脏动力学-V1.2.html) / [V1.1](心脏动力学-V1.1.html) | Original historical versions | [release.sha256](release.sha256) |
| [V1](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) | Original release | — |

## 技术报告与验证 / Technical reports and verification

- [V2.1 Coronary, physiology and Doppler labs](docs/V2_IMPROVEMENT_CANDIDATE.md)
- [V2.2 Pharmacology expansion](docs/V2_PHARMACOLOGY_CANDIDATE.md)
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
