# V2.7 技术报告 / Technical report

[正式修订：声窗、监测及默认设置 / Revised release](ACOUSTIC_MONITOR_FOLLOWUP_VERIFICATION.md)

V2.7 正式修订：通用设置置首，语言放进通用；默认仅 Wiggers、12 导联、压力容积、血流参数外显，10项监测均可自定义固定、恢复默认或放入其他监测。旧动作电位、膜电流与离子通道，以及心室兴奋–收缩耦联独立保留。默认 S₃ 随充盈、声窗开启；彩色多普勒、PW、CW、TDI、M 型依据局部声束是否可观测，不再全局关闭。无回波不等于零速度。独立58,343采样核验通过，原数值内核与 V2.7 初版一致。双卡小样本实测持续超声及综合基本持平，首次默认超声增加约0.12秒；不宣称所有场景无性能退化。

V2.7 revised release: General first with language inside; only Wiggers, 12-lead, pressure–volume and flow metrics are pinned by default. All ten monitors can be pinned, restored to defaults or accessed under More. Separate action potentials, legacy membrane-current/ion-channel teaching and ventricular E–C coupling remain available. Filling-dependent S₃ and acoustic windows are on by default. Color, PW, CW, TDI and M-mode now use locally available beam returns, rather than global disabling; missing echoes do not mean zero velocity. Independent verification covered 58,343 samples; the original V2.7 numerical worker is unchanged. In a small paired two-GPU sanity check, sustained echo and integrated callbacks were close, with about 0.12 s added to first default echo. No claim of universally unchanged performance.

## 初版技术背景 / Initial release background

[V2.7 完整技术报告与验收 / Full technical report and verification](V2.7_INTEGRATED_VERIFICATION.md)

V2.7 重整设置、监测和说明图谱：生理、心超、通用三类设置；常用监测直接切换，Wiggers 保留外显；八页新手引导新增设置介绍，15章图谱分四组。新增10岁学龄儿童、15岁青少年、较小体型和高大体型健康成人四个教学实例。澄清静脉输注目标浓度并修复手机 S₃ 定位，不改既有药代与心音事件算法。原成人预设54组数值指纹一致，152动态搏守恒验收通过；儿童药理、绝对冠脉和年龄特异解剖/电生理仍未标定。既有双GPU配对测试中 RTX 基本持平，AMD E–C p95 尾部延迟增加且复现，随后引导图谱增补未再做完整性能对照。仅供教学。

V2.7 reorganizes settings, monitoring and the atlas: Physiology, Echo and General settings; direct core monitors with Wiggers retained; eight onboarding steps including Settings; 15 atlas chapters in four groups. Adds four educational healthy-population examples (age 10, age 15, smaller adult, taller adult). Clarifies the infusion target and fixes narrow-screen S₃ navigation without changing existing PK or S₃ event algorithms. All 54 legacy adult numerical fingerprints matched; 152 dynamic beats passed conservation checks. Pediatric pharmacology, absolute coronary flow, age-specific anatomy and electrophysiology remain uncalibrated. Earlier paired GPU tests found near-stable RTX performance but a reproducible AMD E–C callback-tail increase; the later onboarding/atlas addendum was not independently rebenchmarked end to end. Educational only.
