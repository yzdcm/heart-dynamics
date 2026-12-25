# 心脏动力学 V2.7 技术报告 / Heart Dynamics V2.7 technical report

本文回答一个问题：从正式 V2.6 升级到正式 V2.7，模型、操作和观测分别变了什么？对照基线为 `v2.6`，目标为 `v2.7`。下文区分功能变化、在同条件下保留的数值行为，以及不能从现有测试推出的结论。

This report compares the **released V2.6 and V2.7**. It separates changes in the model, controls and observations from numeric behavior preserved under matched conditions, and states what the tests do not establish.

| 发布文件 / Release | Git commit | 独立 HTML 字节数 / HTML bytes | HTML SHA-256 |
|---|---|---:|---|
| V2.6 | `39159e9` | 5,612,819 | `75a20dfb8cb582c9812a03e7dc7e7e6a04f6aea85a6959f80538417919dd7b88` |
| V2.7 | `fc2ffb2` | 5,672,080 | `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e` |

[版本源码差异 / Tagged source diff](https://github.com/yzdcm/heart-dynamics/compare/v2.6...v2.7) · [版本日志 / Changelog](../CHANGELOG.md)

## 1. 从成人对照到七种人群 / From adult comparisons to seven population presets

V2.6 的参考成人、老年久坐及老年耐力训练者仍可作为同体型对照。V2.7 新增四个离散的健康体型示例。下表为默认双室耦合、无药、不含呼吸振荡的收敛静息解；开启实时呼吸后会出现逐搏波动。表格不是人体实测数据，也不是人群百分位。

V2.6’s reference, older sedentary and older endurance-trained adults remain available as same-sized comparisons. V2.7 adds four discrete healthy subjects. The table shows converged, drug-free resting solutions with default biventricular coupling and no respiratory oscillation. Live breathing produces beat-to-beat variation. These are neither measurements of people nor population percentiles.

| 新预设 / New preset | 身高、体重 / Height, weight | 静息心率 / HR (min⁻¹) | 左室搏量 / LV stroke volume (mL) | 心输出量 / CO (L/min) |
|---|---|---:|---:|---:|
| 10 岁学龄儿童 / 10-year-old schoolchild | 142 cm, 34 kg | 84 | 48.2 | 4.05 |
| 15 岁青少年 / 15-year-old adolescent | 165 cm, 53 kg | 73 | 70.9 | 5.18 |
| 较小体型成人 / Smaller adult | 160 cm, 52 kg | 80 | 65.2 | 5.22 |
| 高大体型成人 / Taller adult | 185 cm, 80 kg | 80 | 87.0 | 6.96 |

令 k 为相对参考成人的体表面积比，p 为预设压力标度。在识别瓣口事件、计算搏量前把参考坐标还原为物理量：V = kV*、Q = kQ*、P = pP*、R = (p/k)R*、C = (k/p)C*。超声标注的长度和面积分别按 k^(1/3)、k^(2/3) 缩放；显示采用同一解剖拓扑，不是按儿童年龄重建心脏几何或电生理。不同体型从新的无药静息主体开始；有药时先确认。原三组同体型成人互切仍保留时钟、暴露和循环状态。未成年示例不开放给药与绝对冠脉灌注量。

Let k be body surface area relative to the reference adult and p the preset pressure scale. Before valve-event detection and stroke-volume measurement, reference-coordinate values return to physical units using the transformations above (volume V, flow Q, pressure P, resistance R and compliance C). Echo length and area scales are k^(1/3) and k^(2/3). The same anatomical topology is shown; this is not a reconstruction of pediatric geometry or age-specific electrophysiology. Changing body size starts a new drug-free resting subject and asks for confirmation if a drug is present. Switching within the original three same-sized adult comparisons preserves time, exposure and circulation. Drug administration and absolute coronary perfusion are unavailable in the pediatric examples.

[人群参数、缩放及文献 / Subject parameters, scaling and references](HEALTHY_POPULATIONS_V2.7.md)

## 2. 回波缺失不等于零流速 / A missing echo is not zero flow

V2.6 关闭声窗时可以看多普勒，开启后仅保留灰阶和求解器流量 Q。V2.7 默认开启声窗；彩色血流、PW、CW、TDI 与 M 型不再被全局关闭。胸壁、肋骨和肺界面按探头声束的位置、方向和深度影响回波。它改变**能观测什么**，不改变循环求解器的血流 Q。

In V2.6, enabling the optional acoustic window limited the view to B-mode and solver flow Q. V2.7 enables the window by default and leaves Color Doppler, PW, CW, TDI and M-mode available. Chest-wall, rib and lung interfaces affect returns according to beam position, direction and depth. This changes **what can be observed**, not the flow Q calculated by the circulation solver.

- **PW / TDI：** 对取样门内九点做保守判定，不能可靠观测时留缺口，不补画零速度。 / A conservative nine-point gate check leaves a gap when the signal cannot be observed reliably; it does not draw zero velocity.
- **CW：** 可保留沿线可见回波的贡献；部分声束被遮挡时不再报告完整声束的峰值。 / Visible contributors along the beam can remain, but a partially shadowed beam does not report a full-beam peak.
- **彩色 / M 型：** 颜色与 M 型条带按位置、深度保留或遮蔽；提高增益不能重建没有到达的信号。 / Color and M-mode retain or mask returns locally by position and depth. Increasing gain cannot recreate an absent signal.

这是有遮挡约束的合成观测，不是真实 RF/IQ 采集、组织散射或完整声场重建。 / These are synthetic observations constrained by occlusion, not measured RF/IQ, a tissue-scattering model or a full acoustic-field reconstruction.

[局部声窗几何 / Local beam geometry](V2.7_LOCAL_ACOUSTIC_WINDOW.md) · [频谱判定 / Spectral gating](V2.7_ACOUSTIC_SPECTRAL.md)

## 3. 监测、设置和教学导航 / Monitors, settings and teaching navigation

六个模块使用同一组十项可选监测，默认前排仅 Wiggers、12 导联、压力–容积环及血流参数。设置的「通用 → 常用监测项目」可增减固定项，其余保留在「其他监测」；刷新或切换实验保留选择，也可恢复原四项。动作电位、原膜电流与离子通道实验、心室兴奋–收缩耦联是不同入口，后两者没有并成一个。

All six modules share the same ten selectable monitors. Wiggers, 12-lead ECG, the pressure–volume loop and flow metrics are pinned by default. In General → Pinned monitors, users can change the selection; the rest remain under More. The selection survives reloads and experiment changes and can be reset to the four defaults. Action potentials, the legacy membrane-current/ion-channel experiment and ventricular excitation–contraction coupling have distinct entry points; the latter two were not merged.

设置按钮放大至 46 px；三页为「通用、生理、心超」，默认打开通用，语言在首行。去掉页眉和浏览器标题的兴奋–收缩耦联副标题，并未删除功能。新手引导从 7 页增至 8 页，第 6 页介绍设置。图谱保留 15 章、既有练习和 131 个 HTTPS 参考链接，按 4 组组织；窄屏提供分组选章，关闭后可回到上次位置。

The Settings button grows to 46 px. Its three pages are General, Physiology and Echo; General opens first with language in the first row. The page header and browser title drop the excitation–contraction subtitle without removing the feature. The tour goes from seven to eight steps, with Settings at step six. The atlas groups its existing 15 chapters into four sections and retains its exercises and 131 HTTPS reference links. On narrow screens users can select chapters by group; reopening restores the previous position.

[监测 / Monitors](MONITOR_CUSTOMIZATION_V2.7.md) · [设置 / Settings](V2.7_SETTINGS.md) · [引导 / Tour](V2.7_ONBOARDING.md) · [图谱 / Atlas](V2.7_ATLAS_GUIDE.md)

## 4. 区分默认行为和既有生理机制 / Default behavior versus existing physiology

**S₃：** V2.6 有 S₃，但默认关闭。V2.7 的初始及恢复默认模式随充盈判定，扬声器启动时仍静音。已标定的参考青年成人满足充盈条件和时间窗时，Wiggers 与心音图显示同一事件；手机窄屏点击定位会滚动至心音轨。其余未标定预设或未达条件的心搏不伪造标记。没有标记不代表该类真实人群没有 S₃；没有新增音频样本。

**S₃:** V2.6 already modeled S₃ but started with it disabled. The V2.7 initial and reset mode is filling-dependent; speaker audio still starts muted. In the calibrated reference young-adult example, a beat meeting both filling and timing criteria produces the same event on Wiggers and the phonocardiogram. Find scrolls to the heart-sound row on a narrow screen. Uncalibrated presets and ineligible beats do not generate a marker. An absent marker does not imply the population cannot have a physiological S₃. No audio sample was added.

**静脉输注：** V2.6 已有二室分布、清除与效应室滞后，本次改的是标注和解读。目标 Cp∞ 指恒速泵的预计平台，不是当前 Cp、当前 Ce 或注射瞬时峰值。例如 V2.6 参考成人无药静息、去甲肾上腺素教学目标 1 U/L*：开泵时 Cp/Ce = 0/0，经过 10.57 模拟秒为 0.0654/0.0282。例值仅说明滞后，不是人体剂量或实测浓度。

**IV infusion:** Two-compartment distribution, elimination and effect-site lag already existed in V2.6. The change is in labeling and interpretation. Target Cp∞ is the expected constant-infusion plateau, not current plasma Cp, effect-site Ce or an immediate post-injection peak. In the V2.6 drug-free reference adult with a norepinephrine teaching target of 1 U/L*, Cp/Ce started at 0/0 and reached 0.0654/0.0282 after 10.57 simulated seconds. This illustrates lag; these are neither human doses nor measured concentrations.

[S₃ 默认行为 / S₃ defaults](S3_AUTO_DEFAULT_FOLLOWUP.md) · [输注启动时间序列 / Infusion onset series](verification/v2.7/INFUSION_ONSET.md)

## 5. 验证了什么，哪些仍未知 / Results and limits

| 检查 / Check | 结果及适用范围 / Result and scope |
|---|---|
| 数值回归 / Numerical regression | 正式 V2.6 和 V2.7 的旧成人路径 54 组逐搏指纹一致。4 个新人群、152 个动态心搏的最大闭环血量误差为 8.413×10⁻¹² mL，搏量收支误差为 3.269×10⁻¹³ mL。/ Across the released files, all 54 legacy adult beat fingerprints matched; across 152 dynamic beats in the four new subjects, maximum closed-volume and stroke-volume accounting errors were 8.413×10⁻¹² and 3.269×10⁻¹³ mL respectively. |
| S₃ 事件 / S₃ events | 两版在相同设置下对照 420 个心搏；关闭、自动、增强模式的候选与事件时点、幅度一致。不代表各人群都已标定。/ In 420 matched beats across the two versions, candidate and event times and amplitudes agreed for Off, Auto and Enhanced. This does not establish calibration in all subjects. |
| 局部超声 / Local ultrasound | 在正式 V2.7 文件中，独立几何参照判作不可见的 21,477 个 PW/TDI 样本全部遮蔽，另 36,866 个可见样本保持原速度（共 58,343）。这是合成几何一致性测试，不是人体多普勒验证。/ In the released V2.7 file, all 21,477 PW/TDI samples classified as hidden by the independent geometry check were masked; the other 36,866 retained their original velocities (58,343 total). This tests synthetic geometry, not human Doppler accuracy. |

**性能：** 在同机 Edge 159、1280×850、DPR 1、高画质的工程检查中，正式 V2.7 默认首次进入超声的时间为 AMD 核显 449.10 ms、RTX 3060 Laptop 448.15 ms；持续默认超声的动画回调间隔 p95 为 24.55、24.45 ms，综合联动为 16.20、16.20 ms。以上是各卡两臂的汇总值，不是屏幕实测 FPS，也不是相对正式 V2.6 的增量。较早与 V2.6 的分项对照曾观察到 AMD 兴奋–收缩耦联页面回调尾延迟上升；没有覆盖所有场景的两版正式成品配对实验。未在真实 iPhone、iPad 或 macOS Safari 上验收。

**Performance:** In an engineering check on the same computer using Edge 159, 1280×850, DPR 1 and high quality, first entry to default echo in the released V2.7 took 449.10 ms on the AMD integrated GPU and 448.15 ms on an RTX 3060 Laptop GPU. Sustained default-echo animation callback interval p95 was 24.55 and 24.45 ms; the integrated view recorded 16.20 and 16.20 ms. These summarize two arms per adapter, not physical display FPS or deltas against released V2.6. An earlier component comparison against V2.6 observed increased AMD callback-tail latency in excitation–contraction coupling. A fully paired comparison of the two released artifacts across all scenarios is not available. Real iPhone, iPad and macOS Safari were not tested.

[声窗与监测独立验收 / Independent acoustic and monitor verification](verification/v2.7-followup/final-independent-verification.md) · [双 GPU 测量 / Two-GPU measurements](verification/v2.7-followup/V2.7_声窗性能简报.md) · [V2.6 分项性能对照 / Component comparison against V2.6](verification/v2.7/V2.7_性能对照.md)

本模型只用于教学，不提供患者级预测、临床诊断或剂量建议。 / For education only; not for patient-specific prediction, clinical diagnosis or dosing.
