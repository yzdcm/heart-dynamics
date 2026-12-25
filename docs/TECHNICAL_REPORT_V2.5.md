# V2.5 技术报告 / Technical report
V2.5 新增代表性心室肌细胞的兴奋–收缩耦联、膜电流/钙循环/肌丝可视化、主动应力驱动双室压力，以及条件性第三心音示教。保留 V2.3 及历史版本。该版本已进行数值与交互测试，但独立审查发现快速变频、力–频关系、部分参考搏与交互/超声问题，修复正在进行；不用于临床。
> V2.5.1 修复版见 [独立验收与技术增补 / maintenance technical report and independent verification](V2.5_REPAIR_VERIFICATION.md)。原版报告保留 / Original report retained.

V2.5 adds representative ventricular-cell excitation–contraction coupling, current/calcium/myofilament visualization, active-stress-driven biventricular pressure, and a conditional third-heart-sound demonstration. V2.3 and older versions remain available. Numerical and interaction tests have been run, but independent review identified rapid rate transitions, force–frequency behavior, some reference-beat, UI and ultrasound issues; fixes are underway. Not for clinical use.

[完整中文技术记录](TECHNICAL_REPORT_V2.5.zh.md) · [Full English technical record](TECHNICAL_REPORT_V2.5.en.md) · [原始验证数据 / Original verification data](verification/v2.5/)

## 1. 细胞和机械耦联 / Cell and mechanical coupling
以 TP06 人心室肌离子电流为起点，简化为 21 个动态变量、12 项膜电流、三个钙池，Ca–TnC、薄肌丝开放和弱/强结合横桥。常规步长不超过 0.25 ms，刺激附近约 0.021 ms。固定 Na/K 浓度，代表性心室肌细胞，不是完整 TP06 或 Land 模型。主动应力经 110 kPa 固定标度得 α；LV 主动压力 2.45αL(VL−7)，RV 0.407αR(VR−7) mmHg。保留被动压、胸压、心包、室间隔和闭环容积。未实现完整肌节长度/缩短速度反馈。

A simplified representative ventricular cell builds on TP06 currents: 21 state variables, 12 membrane currents, three calcium compartments, Ca–TnC binding, thin-filament activation, and weak/strong crossbridges. Ordinary integration steps are at most 0.25 ms, about 0.021 ms near stimulation. Sodium/potassium concentrations are fixed; this is neither the full TP06 nor Land model. Active stress is divided by a fixed 110 kPa scale to obtain α; ventricular active pressures are 2.45αL(VL−7) and 0.407αR(VR−7) mmHg. Passive pressure, intrathoracic pressure, pericardial/septal coupling and closed-loop volume remain. Full sarcomere length/shortening-velocity feedback is not implemented.

## 2. 交互 / Interaction
监测栏 E–C 页面具有整搏、膜电流、钙循环、肌丝轨道与时间游标。S3 可关闭、随充盈或增强示教，并在 Wiggers/PW/Q 中对齐；仅为代表年轻成人的条件性左心示例。模型教学门槛不是临床听诊阈值。原有内嵌合成音样保留，无患者录音。

The E–C monitor exposes whole-beat, currents, calcium cycling and filament tracks with a time cursor. S3 offers off, filling-dependent and enhanced demonstration modes, aligned with Wiggers/PW/Q. It is a conditional left-heart example for the younger adult reference, not a clinical auscultation threshold. Existing embedded synthetic sounds are preserved; no patient recordings.

## 3. 原始验证 / Original verification
无药且关闭呼吸，80 bpm：APD90 307.8 ms、胞质 Ca 0.112–1.067 µM、SV 75.1 mL、EF 58.5%、CO 6.01 L/min、MAP 96.4 mmHg。原开发测试覆盖 38 组 2,736 搏、3,826,059 采样点；独立后台与同步逐数组检查 288 搏；心音事件检查 672 搏；离线 Windows Edge 界面测试。不是独立临床校准，也不是实际苹果设备性能结果。

At 80 bpm without drug or respiratory modulation: APD90 307.8 ms, cytosolic Ca 0.112–1.067 µM, SV 75.1 mL, EF 58.5%, CO 6.01 L/min and MAP 96.4 mmHg. Original development tests covered 38 scenarios, 2,736 beats and 3,826,059 samples; 288 worker/synchronous beats; 672 sound-clock beats; and offline Windows Edge interactions. This is neither independent clinical calibration nor real-device Apple performance testing.

## 4. 已知问题 / Known issues
独立审查发现突变心率的提前射血或收缩力骤降、力–频关系方向、未收敛的匹配参考搏、高心率跨搏 APD90 定位、偏离切面 TDI 的有效性、逐毫秒跨搏时间、冠脉优势型切换的暂态与稳态标记、E–C 快速操作与返回路径、参考增益标度、S3 抑制原因描述、零效应给药心率钳制、稳态快进与给药前对照、慢帧心音调度。修复将作为独立版本验证，原始 V2.5 字节保持不变。

Independent review identified premature ejection or loss of contraction after abrupt rate changes, force–frequency direction, nonconverged matched references, cross-beat APD90 navigation, off-plane TDI validity, millisecond stepping at beat boundaries, coronary dominance switch transients and steady-state flags, rapid E–C interaction and return navigation, relative gain scaling, S3 suppression labels, zero-effect drug heart-rate clamping, steady-state forwarding and predose reference, and slow-frame sound scheduling. Fixes will be verified separately; original V2.5 bytes remain unchanged.

## 5. 复现 / Reproduction
SHA-256: `c1ac1694ff0ab47300d6090f9dce28a2013e175129851af331b3a9e6d93eb9ba` (5,589,195 bytes). Run `python build.py --syntax-check` and `python tests/check_release.py --syntax-check` from the repository root. See the original record for validation commands and primary physiological references.

仅供教育，不用于诊断、治疗或剂量换算。 Educational use only; not for diagnosis, treatment or clinical dose conversion.
