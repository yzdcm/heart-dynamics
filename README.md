# 心脏动力学 V2.7

**简体中文** | [English](README.en.md)

**[在线体验 / Launch interactive demo](https://yzdcm.github.io/heart-dynamics/)**

直接打开 [心脏动力学-V2.7.html](心脏动力学-V2.7.html)，无需安装、登录或联网下载模型。

V2.7 正式修订：通用设置置首，语言放进通用；默认仅 Wiggers、12 导联、压力容积、血流参数外显，10项监测均可自定义固定、恢复默认或放入其他监测。旧动作电位、膜电流与离子通道，以及心室兴奋–收缩耦联独立保留。默认 S₃ 随充盈、声窗开启；彩色多普勒、PW、CW、TDI、M 型依据局部声束是否可观测，不再全局关闭。无回波不等于零速度。独立58,343采样核验通过，原数值内核与 V2.7 初版一致。双卡小样本实测持续超声及综合基本持平，首次默认超声增加约0.12秒；不宣称所有场景无性能退化。

V2.7 初版保留于 [历史归档标签](https://github.com/yzdcm/heart-dynamics/tree/v2.7-original)（SHA-256 `95abea1eb1c85b20b6e772b2100f7037dc0247a8eb1134d2ea963ada6d9a8330`），当前 V2.7 已正式覆盖。

V2.7 重整设置、监测和说明图谱：生理、心超、通用三类设置；常用监测直接切换，Wiggers 保留外显；八页新手引导新增设置介绍，15章图谱分四组。新增10岁学龄儿童、15岁青少年、较小体型和高大体型健康成人四个教学实例。澄清静脉输注目标浓度并修复手机 S₃ 定位，不改既有药代与心音事件算法。原成人预设54组数值指纹一致，152动态搏守恒验收通过；儿童药理、绝对冠脉和年龄特异解剖/电生理仍未标定。既有双GPU配对测试中 RTX 基本持平，AMD E–C p95 尾部延迟增加且复现，随后引导图谱增补未再做完整性能对照。仅供教学。

V2.3 历史基线：心包与室间隔双室机械耦合默认启用，保留旧对照；增加成人变异与可选超声声窗。整合重复 DOM 更新优化和受严密门控的精确中性参考缓存。核显复验有慢帧改善信号，冷开未证实提速，最终优化未复测 RTX 或真实苹果设备。

V2.6 是 V2.5 的修复发行版，修复15项确认问题（另有2项相邻程序问题），包括变频历史、力–频响应、参考搏收敛、药理基准、冠脉切换守恒、超声切面及心音事件调度。233组血流动力学场景、13,202搏、18,807,499采样点完成数值验收。双GPU配对实测三个主要界面 rAF p95 变化不超过0.10ms；103 bpm 冷参考因严格收敛检查增加约35–37ms。保留安静呼吸S2及极端组合右室瓣口时相的校准局限，不强行钳制生理极端值。仅教学用。

上一版 V2.6 为正式编号；此前短暂使用的 V2.5.1 编号已废止，保留历史下载与校验记录。

## 版本记录 / Version history

| 版本 / Version | 变化 / Changes | SHA-256 |
|---|---|---|
| [心脏动力学-V2.7.html](心脏动力学-V2.7.html) | 设置、监测、图谱及健康人群 / Settings, monitors, atlas & healthy populations | `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e` |
| [心脏动力学-V2.6.html](心脏动力学-V2.6.html) | V2.5 修复版 / Maintenance release | `75a20dfb8cb582c9812a03e7dc7e7e6a04f6aea85a6959f80538417919dd7b88` |
| [心脏动力学-V2.5.html](心脏动力学-V2.5.html) | V2.5原始发行（历史基线） | `c1ac1694ff0ab47300d6090f9dce28a2013e175129851af331b3a9e6d93eb9ba` |
| [心脏动力学-V2.3.html](心脏动力学-V2.3.html) | 双室机械、成人变异、声窗及性能优化 | `60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732` |
| [心脏动力学-V2.2.html](心脏动力学-V2.2.html) | 药理学实验扩展 | `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1` |
| [心脏动力学-V2.1.html](心脏动力学-V2.1.html) | 冠脉与生理、超声扩展 | `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c` |
| [V2](心脏动力学-V2.html) | 原始药理版 | `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7` |
| [V1.2](心脏动力学-V1.2.html) / [V1.1](心脏动力学-V1.1.html) | 原历史版本 | [release.sha256](release.sha256) |
| [V1](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) | 原始版本 | — |

## 技术报告与验证 / Technical reports and verification

- [V2.7 修订技术报告与验收 / Revised release technical report and verification](docs/ACOUSTIC_MONITOR_FOLLOWUP_VERIFICATION.md)

- [V2.7 技术报告与验证 / Technical report and verification](docs/V2.7_INTEGRATED_VERIFICATION.md)
- [健康人群 / Healthy populations](docs/HEALTHY_POPULATIONS_V2.7.md) · [设置 / Settings](docs/V2.7_SETTINGS.md) · [新手引导 / Onboarding](docs/V2.7_ONBOARDING.md) · [说明图谱 / Atlas](docs/V2.7_ATLAS_GUIDE.md)

- [V2.6 修复技术报告与验收 / Maintenance technical report and verification](docs/V2.5_REPAIR_VERIFICATION.md)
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
