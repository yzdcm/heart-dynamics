# 心脏动力学 V2.5

**简体中文** | [English](README.en.md)

**[在线体验 / Launch interactive demo](https://yzdcm.github.io/heart-dynamics/)**

直接打开 [心脏动力学-V2.5.html](心脏动力学-V2.5.html)，无需安装、登录或联网下载模型。

V2.3 历史基线：心包与室间隔双室机械耦合默认启用，保留旧对照；增加成人变异与可选超声声窗。整合重复 DOM 更新优化和受严密门控的精确中性参考缓存。核显复验有慢帧改善信号，冷开未证实提速，最终优化未复测 RTX 或真实苹果设备。

V2.5 新增代表性心室肌细胞的兴奋–收缩耦联、膜电流/钙循环/肌丝可视化、主动应力驱动双室压力，以及条件性第三心音示教。保留 V2.3 及历史版本。该版本已进行数值与交互测试，但独立审查发现快速变频、力–频关系、部分参考搏与交互/超声问题，修复正在进行；不用于临床。

## 版本记录 / Version history

| 版本 / Version | 变化 / Changes | SHA-256 |
|---|---|---|
| [心脏动力学-V2.5.html](心脏动力学-V2.5.html) | 兴奋–收缩耦联与第三心音示教；已知问题待修 | `c1ac1694ff0ab47300d6090f9dce28a2013e175129851af331b3a9e6d93eb9ba` |
| [心脏动力学-V2.3.html](心脏动力学-V2.3.html) | 双室机械、成人变异、声窗及性能优化 | `60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732` |
| [心脏动力学-V2.2.html](心脏动力学-V2.2.html) | 药理学实验扩展 | `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1` |
| [心脏动力学-V2.1.html](心脏动力学-V2.1.html) | 冠脉与生理、超声扩展 | `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c` |
| [V2](心脏动力学-V2.html) | 原始药理版 | `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7` |
| [V1.2](心脏动力学-V1.2.html) / [V1.1](心脏动力学-V1.1.html) | 原历史版本 | [release.sha256](release.sha256) |
| [V1](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) | 原始版本 | — |

## 技术报告与验证 / Technical reports and verification

- [V2.5 技术报告 / Technical report](docs/TECHNICAL_REPORT_V2.5.md)
- [V2.1 冠脉与生理、超声扩展](docs/V2_IMPROVEMENT_CANDIDATE.md)
- [V2.2 药理学实验扩展](docs/V2_PHARMACOLOGY_CANDIDATE.md)
- [V2.3 双室机械、成人变异、声窗及性能优化](docs/V2_BIVENTRICULAR_CANDIDATE.md)
- [V2 技术报告 / Technical report](docs/TECHNICAL_REPORT_V2.md)
- [V2 验证 / Verification](docs/VALIDATION_V2.md)
- [V1.2](docs/TECHNICAL_REPORT_V1.2.md) / [V1.1](docs/TECHNICAL_REPORT_V1.1.md) / [V1](docs/TECHNICAL_REPORT.md)
- [CHANGELOG](CHANGELOG.md) · [NOTICE](NOTICE.md) · [MIT LICENSE](LICENSE)

## 构建 / Build

需要 Python 3.10+；仅修改或复验时需要构建。

```sh
python build.py
python tests/check_release.py --syntax-check
```

公开成品保持既有测试的精确字节；校验见 release.sha256。正常成人生理教学模拟，非医疗设备，不提供诊断、治疗或临床剂量，不使用患者数据。

反馈或学术合作： yzdcmdsb@gmail.com · [GitHub Issues](https://github.com/yzdcm/heart-dynamics/issues)
