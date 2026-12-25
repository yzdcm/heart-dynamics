# 心脏动力学 V2.1

**简体中文** | [English](README.en.md)

**[在线体验 / Launch interactive demo](https://yzdcm.github.io/heart-dynamics/)**

直接打开 [心脏动力学-V2.1.html](心脏动力学-V2.1.html)，无需安装、登录或联网下载模型。

增加定量闭环冠脉流量、需求调节与储备、双室压力–容积外功与相对耗氧需求；双室心包约束和室间隔耦合可选；呼吸性第二心音、PW/彩流 PRF 混叠、CW 与瓣环 TDI。定量为教学模型，非临床测量。

## 版本记录 / Version history

| 版本 / Version | 变化 / Changes | SHA-256 |
|---|---|---|
| [心脏动力学-V2.1.html](心脏动力学-V2.1.html) | 冠脉与生理、超声扩展 | `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c` |
| [V2](心脏动力学-V2.html) | 原始药理版 | `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7` |
| [V1.2](心脏动力学-V1.2.html) / [V1.1](心脏动力学-V1.1.html) | 原历史版本 | [release.sha256](release.sha256) |
| [V1](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) | 原始版本 | — |

## 技术报告与验证 / Technical reports and verification

- [V2.1 冠脉与生理、超声扩展](docs/V2_IMPROVEMENT_CANDIDATE.md)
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
