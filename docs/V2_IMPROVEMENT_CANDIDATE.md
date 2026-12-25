# 心脏动力学 V2：后续改进候选 / Heart Dynamics V2: improvement candidate

**本地教育候选，不是正式版本。/ Local educational candidate, not a formal release.**
打开单个 HTML 即可；不需安装、登录或联网。公开 V2、历史 HTML、GitHub Pages 和 v2.0 发布不在本次更改范围。
Open the single HTML file locally. No installation, login or network is needed. The published V2, historical HTML, GitHub Pages and v2.0 release have not been replaced by this work.

## 先试三处 / Three starting points

1. **冠脉循环 → 冠脉实验 → 定量 · 需求调节 → 定量明细。** 固定一次压力输入，看左右净灌流、净外功及同压舒张容量。 / **Coronary → Coronary lab → Quantitative · demand control → Details.** With one pressure waveform, inspect left/right net flow, net external work and matched-pressure dilation capacity.
2. **超声 → 心尖四腔切面 → D+。** 先在 PW 和彩流中调低 PRF（脉冲重复频率），再抬高它。超过速度标尺时的方向翻转不是新发生的反流。切 CW 观察声束沿途流动，切 TDI 看二尖瓣环组织而非血流。 / **Echo → apical four-chamber → D+.** Lower and raise PRF in PW or color. A wrapped display sign is not newly reversed flow. CW samples along the ray; TDI follows mitral annular tissue, not blood.
3. **设置 → 双室力学** 分别开关心包和室间隔，配合被动抬腿或呼吸观察充盈。选择心音下拉里的**呼吸与第二心音**，可不启用播放而读已发生的 A₂/P₂ 和最近八搏。 / **Settings → Biventricular mechanics:** toggle pericardium and septum separately; try breathing or passive leg raise. **Breathing and S₂** under the listening menu shows observed A₂/P₂ and the last eight beats without requiring audible playback.

## 用户选定的清单 / Selected scope

| 原编号 | 交付与边界 / Delivery and interpretation |
|---|---|
| 2 · 数值 / Numerics | 对可比较搏数、非有限值、双室窗口、各隔室流入流出以及步长减半设定能失败的测试。瞬态不强制左右每搏量相等。 / Gated beat counts, finite outputs, bilateral ejection windows, local conservation and step refinement; no forced beat-by-beat equivalence between outputs during transients. |
| 3 · 设备 / Device gates | 在同机、相同画质和视场下交替比较冷启动、首次进入重模块、帧间隔和真实操作。硬件与未测项单列，窄屏 Chromium 不冒充手机 Safari。 / Matched alternating runs for cold entry, heavy-module first switches, frame pacing and controls. Hardware and gaps reported separately; narrow Chromium is not mobile Safari. |
| 5 · 定量冠脉 / Coronary circuit | 左/右冠床由主动脉供血、独立储量、静脉回右房，不和非冠体循环重复计量。物理端口有符号，mL/min 是模型量，不是实测灌流。 / Two stores supplied from the aorta return to the RA exactly once, in parallel with non-coronary systemic outflow. Signed mL/min is model flow, not measured perfusion. |
| 6 · 需求与储备 / Demand and reserve | 需求反馈有界且滞后一搏；同一压力波形独立重放基础与最大舒张。不是把运动/静息比叫冠脉储备。 / Bounded regulation updates from the completed beat. Basal and maximum dilation are replayed under the same pressure waveform, not equated to an exercise/rest ratio. |
| 7 · 混叠 / Aliasing | 有效 PRF 受深度上限约束，PW 与彩色可分别调；折返显示保持原始物理流不变，未解歧谱不输出虚假 VTI/E/A。 / Depth limits effective PRF. Independent PW/color scales change folded display only; unresolved aliasing cannot produce a false VTI/E/A. |
| 8 · CW | 沿射线汇集被击中的模型流道，无深度取样门；不是回波波束形成或真实射频频谱。 / Ray intersections contribute to the signed envelopes without a range gate; not beamformed RF spectra. |
| 9 · TDI | 取室间隔侧或外侧二尖瓣环网格附着点运动，沿声束轴向投影。失窗、波融合、无法辨识的 s′/e′/a′ 留空。模型厘米尺度不替代人体校准；不推算临床充盈压。 / Project modeled annular motion onto the beam. Missing windows, fused and unidentifiable waves are withheld; geometry-scale units are not clinical annular calibration or filling-pressure estimation. |
| 10 · 双室 / Ventricular interaction | 总心腔容积驱动共同心包压力，虚拟室间隔位移改变双室压容与瓣流，不往对侧转移血液。胸压、额外心包压在四腔、冠床和相应跨壁压各计一次。 / Shared volume-dependent restraint and balanced septal pressure transfer change filling/ejection without moving blood between ventricles. Thoracic and extra pericardial pressure enter the coupled chamber/coronary and transmural equations once. |
| 11 · 净外功 / Net external work | 对实际腔内压和容积增量逐步求和，显示左右室本搏外功；相对需求指标不是完整 PVA、耗氧或 ATP。 / Integrate chamber pressure and real volume increments for the beat. The relative demand index is not full PVA, oxygen uptake or ATP. |
| 14 · S₂ | 用原有四个关瓣时钟解释正常呼吸分裂，不添加音色和第三/第四心音，不平移 P₂ 来凑预期；详见下面限制。 / Inspect respiratory splitting from existing closure events, without adding sounds or shifting P₂ to impose a desired pattern. |

**分类：**5–11 是可选模型/观察功能；14 是已有心音的新增读数，不是新增心音模型。2–3 是质量门槛、测试与计量修复，不算新增临床/生理功能。这不是降低画质的性能优化。 / **Classification:** Items 5–11 are optional model/observation features. Item 14 is a new readout for existing sounds. Items 2–3 are verification infrastructure and measurement fixes. No quality reduction is used as a performance optimization.

## 适用边界 / Important limits

详见 [冠脉与外功 / Coronary flow and work](CORONARY_LAB_CANDIDATE.md)、[多普勒 / Doppler](DOPPLER_LAB.md)、[双室力学 / Biventricular mechanics](OPTIONAL_BIVENTRICULAR_MECHANICS.md)、[S₂](S2_BREATHING_CANDIDATE.md) 和 [数值与设备验收 / Numerical and device gates](CANDIDATE_NUMERICAL_DEVICE_QA.md)。


- 默认关闭定量冠脉和双室机械开关，旧版 PW/彩色标尺未开启额外折返。运行一段时间后关闭额外机制只恢复原方程，不倒转已经发生的血量变化；恢复全部默认再从原静息基线重演。 / Legacy circulation and display remain the default. Disabling a mechanism mid-session restores the old equations, not past blood-volume states. Reset to replay from the original rest reference.
- S₂ 的正常教学方向通常为吸气增宽、呼气变窄，但原模型有相位滞后，静息 14 次/分仅比较吸/呼末段时方向相符，20 次/分时连末段比较也不相符；详情及逐相位数据见 [心音说明](S2_BREATHING_CANDIDATE.md)。 / Normal inspiration usually widens S₂; the existing model can lag. At resting 14 breaths/min only the late-phase comparison has the expected sign; at 20 even that comparison does not. See the [S₂ observations](S2_BREATHING_CANDIDATE.md).
- 不包含 S3/S4、胸肺声窗衰减/遮挡、成人分层预设、独立体外/人体生理验证工程或电流-钙-力耦联。没有导入患者资料；不适用诊断、治疗或给药决策。 / No S3/S4, chest/lung acoustic-window simulation, adult subgroup presets, independent human/bench physiological validation system, or current–calcium–force coupling. No patient data; not for diagnosis, treatment or dosing.

## 核验 / Verification

冻结成品为 5,472,280 字节，SHA-256：`5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c`。硬件记录与实测结果必须与这份文件对应。下方的验收表仅记录实际完成的检查，不把测试说明、器官模型假设或纸面生理趋势算作人体证据。
Each recorded result must identify the frozen candidate SHA-256. A test design, a model assumption and a physiologic expectation are not independently measured human evidence.

| 出厂状态 / Default | 如何启用、何时还原 / How it changes |
|---|---|
| 冠脉为原相对曲线；净外功等定量明细默认不显示。 / Legacy relative coronary curve; quantitative work/details not part of the original panel. | 定量模式任选固定张力、需求调节或最大舒张示教；同压储备是离线重放，不向主循环注入额外一次血流。 / Choose fixed tone, demand regulation or maximal dilation. Matched-pressure reserve is a replay, not a second circulation in the running model. |
| 心包与室间隔两个开关均关。 / Pericardium and septum both off. | 可单独或联合启用，不改变冠脉模式、药物或当前剂量。 / Independent or both on; the selected coronary mode and drug exposure are retained. |
| PW/彩流采用原标尺，CW/TDI 未选。 / Original PW and color scales; CW/TDI not selected. | D+ 开启具体实验；重置恢复原模式、标尺和 CW 声束方向，切模式不会改变本搏流量。 / Choose experiments under D+; reset restores the legacy scales/mode and CW direction. Display choices do not change flow. |
| 呼吸与 S₂ 详情收起；原有心音播放不变。 / Breathing and S₂ collapsed; legacy sound playback unchanged. | 展开即可读数，不用打开扬声器，也不改变音频或生理时钟。 / Expand to inspect existing events without audible playback or retiming. |

### 在最终成品上实测 / Measurements on the exact final HTML

| 检查 / Check | 结果 / Result |
|---|---|
| 默认兼容 / Default compatibility | 与冻结 V2 同输入逐采样对照 630 搏（270 无药、360 有药，其中 248 搏联合暴露）；39,690 组旧数组共 402,910,056 字节完全一致，232,515 个旧标量全部一致。 / Bit-identical old arrays and matching old scalars over 630 paired beats, including 360 drug-exposed beats. |
| 八储库与步长 / Eight stores and refinement | 288 搏、441,860 步；左室有 288 个可比射血窗，右室 262 个，其余 26 个同时充盈，不冒充净射血。全环最大漂移 4.32×10⁻¹² mL。55、80、125 bpm 细化至 h/4，最细两格的最大终末容积差 0.010965 mL。 / 288 LV and 262 RV comparable outlet windows; 26 concurrent-filling RV beats retained as indeterminate. Drift and refinement test roundoff/convergence, not clinical truth. |
| 开关、药理与耦合 / Enabled combinations | 432 搏、597,200 步；冠脉／机械／药物三者同时 180 搏。72 次开启和 72 次关闭定量支路；十储库最大总量漂移 4.32×10⁻¹² mL。另 216 搏、21,972 次局部端口对照，涵盖 12 组冠脉/力学组合的回放外压。 / 432-beat independent ledger, including 180 beats with all three on and 144 topology changes; an additional 216-beat direct/replay comparison sampled 21,972 ports across 12 mode combinations. |
| 外推与药物 / Drugs and extrapolation | 4,460 条既有 PK/PD 恒等测试通过；另 3,240 药物压力测试搏数值均有限，其中 372 拍如实提示超出原教学范围，不计为生理验证。 / 4,460 legacy PK/PD identities passed; 3,240 challenge beats were finite, with 372 explicit out-of-envelope flags. |
| 真页面的后台预计算 / Browser worker | 在冠脉自动＋双室两项＋给药，再关闭冠脉的两种状态中，提前计算的 Worker 真正被页面接收；15 个字段及波形分别比对 885,616 与 751,136 字节一致。暂停后改 PRF/CW/TDI 或查看 S₂ 不改变生理和给药状态；复位及独立开关通过，无脚本错误或外网请求。 / The page accepted speculative worker results in both configurations and matched its synchronous result exactly. Paused observation controls did not perturb physiology or drug exposure. |
| 离线超声与试验面板 / Offline Echo and labs | 同一默认状态，冻结 V2 对最终候选的组织反射层、彩流层、扫描像素及生理数据四项完全一致。PW 折返时 VTI/E/A 留空；CW 无深度门、转向可失去信号；TDI 两侧有可识别峰，离面取样为零。320/390 CSS 像素的超声布局通过。冠脉、力学、S₂ 面板及中英切换通过。 / Default tissue, color, scan and physiology all matched frozen V2 exactly. PW wrapping suppressed ambiguous measurements; CW direction/depth behavior and two real TDI gates were exercised, with no invented off-plane signal. Narrow 320/390px Edge layouts tested, not physical phones. |
| 第二心音 / Second sound | 672 搏、13,440 个事件检查、103,855 个既有心音图取样、84 组播放调度核对。缺测/倒序/跨相位保留。未测试耳机声学延迟，不能据此推定所有呼吸条件生理正确。 / Event clock, PCG samples and scheduler verified, not acoustic output latency or universally correct respiratory phase. |

**双显卡同机、相同画质：**Windows Edge 159.0.4402.78，Direct3D 11，1200×800、DPR 1，高画质按需。各显卡分别运行 V2→候选→候选→V2，每个版本仅两次；每轮记录 90 帧时间戳。对固定相位与机位的超声 A4 和传导画面，同一显卡四轮像素逐字节一致。每轮均经过六模块、36 个预设计数、拖动、暂停/继续、WebAudio 调度开关。
**Matched full-detail comparison:** four fresh browser runs per GPU (ABBA, two per variant), 90 timestamps per run, 1200×800 DPR 1. A4 and conduction buffers matched exactly within each GPU at the same camera and phase. Each run exercised the six modules, preset count, drag, playback and muted-WebAudio control. Times are medians of two per-build runs in ms.

| 指标 / Metric (ms) | RTX 3060 Laptop：V2 → 候选 | AMD Radeon 核显 / iGPU：V2 → 候选 |
|---|---:|---:|
| 冷开 / Startup | 2474.20 → 2221.20 | 2145.65 → 2075.10 |
| 首次超声 / First echo | **398.10 → 457.35** | 421.55 → 399.35 |
| 首次传导 / First conduction | 174.00 → 173.55 | 174.80 → 174.40 |
| 帧间隔 p95 / Frame interval p95 | 23.80 → 16.10 | 20.35 → 16.35 |
| CPU 绘制提交 p95 / Submit p95 | 17.35 → 13.55 | 14.85 → 14.05 |

独显首次进超声慢 **59.25 ms（14.9%）**，接近预设复测线（需同时超过 60 ms 和 15%），不宣称无性能退化或整体提速。Windows 真实验证的是这台电脑的两个 GPU；这不是所有可选实验同时开启的性能基准，不是实屏 FPS。实际 iPhone、iPad、Mac Safari 未测，未取得任何临床精度证据。
Discrete-GPU first echo was **59.25 ms (14.9%) slower**, near the preset dual threshold. The small ABBA sample supports neither a general speedup nor a guarantee against slowdown. This measures this computer, not every optional mode together, mobile hardware or display-present FPS. Physical iPhone, iPad and Mac Safari remain untested.

[双语独立工程 QA 表及原始数据索引 / Independent software QA report and raw data index](verification/candidate/FINAL_QA_REPORT.md) · [冻结版本数组对照 / Frozen-array comparison](verification/candidate/final-frozen-full.json) · [共同外压 / Shared pressure](verification/candidate/final-shared-pressure.json) · [真实页面组合 / Coupled page](verification/candidate/final-coupled-browser.json) · [S₂ 时钟 / S₂ clock](verification/candidate/final-s2.json) · [多普勒与冻结超声比对 / Doppler and frozen Echo](verification/candidate/final-doppler.json) · [六模块离线入口 / Offline entry](verification/candidate/final-offline.json)
