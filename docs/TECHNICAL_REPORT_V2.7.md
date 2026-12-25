# V2.7 技术报告 / Technical report

[V2.7 完整技术报告与验收 / Full technical report and verification](V2.7_INTEGRATED_VERIFICATION.md)

V2.7 重整设置、监测和说明图谱：生理、心超、通用三类设置；常用监测直接切换，Wiggers 保留外显；八页新手引导新增设置介绍，15章图谱分四组。新增10岁学龄儿童、15岁青少年、较小体型和高大体型健康成人四个教学实例。澄清静脉输注目标浓度并修复手机 S₃ 定位，不改既有药代与心音事件算法。原成人预设54组数值指纹一致，152动态搏守恒验收通过；儿童药理、绝对冠脉和年龄特异解剖/电生理仍未标定。既有双GPU配对测试中 RTX 基本持平，AMD E–C p95 尾部延迟增加且复现，随后引导图谱增补未再做完整性能对照。仅供教学。

V2.7 reorganizes settings, monitoring and the atlas: Physiology, Echo and General settings; direct core monitors with Wiggers retained; eight onboarding steps including Settings; 15 atlas chapters in four groups. Adds four educational healthy-population examples (age 10, age 15, smaller adult, taller adult). Clarifies the infusion target and fixes narrow-screen S₃ navigation without changing existing PK or S₃ event algorithms. All 54 legacy adult numerical fingerprints matched; 152 dynamic beats passed conservation checks. Pediatric pharmacology, absolute coronary flow, age-specific anatomy and electrophysiology remain uncalibrated. Earlier paired GPU tests found near-stable RTX performance but a reproducible AMD E–C callback-tail increase; the later onboarding/atlas addendum was not independently rebenchmarked end to end. Educational only.
