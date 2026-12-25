# 心脏动力学 V2 · 双室默认耦合候选 / Heart Dynamics V2 · Biventricular default candidate

**独立本地教学候选，不是正式发行版。** 单个 HTML 可在支持 WebGL 2 的浏览器打开。正式 V2、之前两份试用版、GitHub 和公开网页不替换。
**Independent local educational candidate, not an official release.** Open the self-contained HTML in a WebGL 2-capable browser. The official V2, prior trial files, GitHub and published site are unchanged.

## 最终选定试用文件：低风险性能试验 / Selected trial with low-risk performance changes

**最终实际交付 HTML：5,528,088 字节，SHA-256 `60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732`。** 此文件以已经完整验收的原冻结核心 `49ece47ff2a5b9385aabcca4b03368c7fb9e343d140d0399d60a68488380efcc` 为基础。下述原始数值/首轮设备报告始终保留、仍按该 SHA 标识，不把它们冒充优化文件的新增测试。
The selected trial is 5,528,088 bytes, SHA-256 as stated. It derives from the separately preserved, fully numerically checked core 49ece47f. Its earlier complete reports retain that SHA; they are not relabeled as new runs of the optimization trial.

仅增加两个不降画质的实施层改动：隐藏机械读数不重复扫描、静态控件仅在改变时写入，打开后立即显示真实当前搏；已验证 Windows 桌面 Edge/Chromium159 默认中性无药参考模式3在严格源哈希、数学探针、终态/残差/参考数组指纹校验通过时采用最后记录周期的精确初态缓存，仍完整积分最终一周期。任意不匹配的浏览器、数学实现、输入、成人或模式自动走原实时求解。未在实体Apple设备验证，不在Safari等未支持环境偷偷启用。
Two implementation-only changes: no repeated hidden telemetry scans/unchanged control writes, with immediate refresh on opening; exact pre-final-cycle neutral mode3 seed for verified Windows desktop Chromium/Edge 159 only, guarded by matching source hashes, math probes, residual/end state and array fingerprint. The final saved cycle still runs normally. Any mismatched engine/input/mode/preset uses ordinary convergence. Physical Apple Safari remains untested.

- 实际隔离 Edge 全冷启参照、当前搏和ECG哈希完全一致，24组参考及变参亦逐位相同；缓存2次实际命中/0失败；内嵌 Worker 源字符串 SHA256 `f9bf6c04c9df846db8abc9d276a59a2e1a6829b964b36badd308a95adb62be1e` **完全不变**。原求解器完整数值门槛见下方 49ece47f 的报告。/ Exact complete boot/reference/current-beat/ECG hash and 24 reference configurations; 2 cache hits, zero failures; identical packed numerical worker. Earlier full numerical gate belongs to frozen core 49ece47f.
- 新版实际隐藏控件检验无冗余ARIA/状态写入，从高级设置或通用测量两个入口打开均即时匹配真实范围，中英与复位通过。/ Hidden-control regression confirmed zero unnecessary observed mutations and immediate accurate range on opening either entry; bilingual/reset pass.
- 最后一轮**仅对两者真实默认3、原参考成人、声窗关闭，在AMD核显进行**独立同物理状态ABBA。4/4轮六模块、36预设、固定相位跨版物理与像素逐位相同，所有当轮门槛通过，未改变画质。/ One final strict matched-state ABBA on the physical AMD iGPU; all four runs passed six views/36 presets and bit-identical fixed-state physiology/pixels across old frozen and optimized trial; all gates in this round passed.

| 最后一轮核显 / Final same-state iGPU ABBA (ms) | 原冻结A→优化B |
|---|---:|
| 冷开 / Startup | 2016.85→2269.10 (+12.51%) |
| 首次超声 / First Echo | 431.50→435.40 |
| 首次传导 / First conduction | 166.05→173.60 |
| 稳态 rAF p95 | **19.95→16.35** |
| CPU提交 p95 / Submission | 14.00→13.75 |

原冻结A两次 p95 为23.6/16.3ms；优化B为16.6/16.1ms。本轮慢帧观测改善，故选择优化文件作本地试用；样本量只有每版2次，旧A冷开波动大，**不能称已彻底解决核显波动、普遍提速或冷开更快**。每版176普通帧CPU中位10.95→11.00ms；只有4换搏帧中位20.50→21.50ms，不宣称CPU或换搏变快。优化版仅独立核显实测，原独显报告只适用于原冻结核心；尚未验证优化版独显、Apple或实体手机。
The unoptimized A had p95 23.6/16.3 ms; optimized B 16.6/16.1 ms. This favorable slow-frame signal motivates the selected **trial**, not a guarantee that the iGPU issue is solved or that startup/general performance improved. Startup A itself varied; within-beat CPU 10.95→11.00ms over 176 frames each and only four beat-publish frames each 20.50→21.50ms do not establish CPU acceleration. The optimized trial was independently tested on the iGPU only; the earlier discrete-GPU report is for unoptimized 49ece47f. No physical iPhone, iPad or Mac validation.

[精确缓存技术说明 / Exact reference cache](DEFAULT_MECHANICS_REFERENCE_CACHE.md) · [最终优化独立核显报告 / Optimized iGPU QA](verification/biventricular/MECHANICS_OPTIMIZER_AMD_QA.md) · [原始ABBA / Raw final ABBA](verification/biventricular/mechanics-optimizer-amd-abba-1.json) · [24组真实参考精确比对 / Exact reference comparisons](verification/biventricular/opt-final-exact.json) · [隐藏控件实际回归 / Hidden-control UI](verification/biventricular/opt-hidden-final.json)

## 本轮选定范围 / Selected changes

| 项目 / Item | 实际入口、默认状态及限制 / Use, default and limits |
|---|---|
| 心包容积约束 / Pericardial restraint | **默认开。** 共同心包附加压直接参与四腔腔内压以及冠床外压，影响跨壁充盈和闭合循环，不重复叠加胸压。/ **On by default.** Extra common restraint enters chamber and coronary external pressures, and affects actual filling and circuit outputs; no double-counted thoracic pressure. |
| 室间隔机械相互作用 / Septal transfer | **默认开。** 双室虚拟容积偏移引起相反方向的压力传递，不从一室移动血液到另一室。两个机制各有高级对照开关。/ **On by default.** Opposite pressure transfer via a virtual septal volume offset, not transfer of blood between ventricles. Independent advanced controls remain. |
| 成人正常变异 / Healthy-adult contrast | 默认原参考成人。可选健康老年久坐（左室被动压力示例尺度×1.4）或健康老年长期耐力训练（保留参考顺应性示例×1.0）。保留和原参考相同的参数是有意的教学对照，并非另行校准。/ Default reference adult. Healthy older sedentary uses illustrative LV passive pressure ×1.4; lifelong-endurance older uses a preserved-reference compliance example ×1.0. This is deliberately not a separately calibrated population model. |
| 声窗遮挡衰减 / Acoustic-window teaching | **默认关。** 超声→声窗，观察预设合成胸壁/肺界面的肋骨与含气肺遮挡，修改探头和频率。仅灰阶；遮挡期间不输出未校准的彩流/PW/CW/TDI/M-mode测量。关闭恢复原显示偏好和扫描质量。/ **Off by default.** Echo → Window illustrates synthetic local rib/lung interfaces, probe direction and frequency. B-mode only; no uncalibrated color/PW/CW/TDI/M measurements through the artificial shadow. Turn off to restore the original display preferences and detail. |

此前药理十二个选项、原各显示模式、画质、定量冠脉及其他实验均保留；本轮未增加 S3/S4、独立人体生理验证或电流—钙—收缩力耦联。成人变异不包含病患数据、人体分布预测或改变个体年龄的实际过程。
The prior 12 pharmacology options, all existing view modes, visual detail, quantitative coronary experiments and other labs remain. No S3/S4, independent human physiological validation, or current–calcium–force coupling is added. Adult contrasts are not patient data, population prediction or actual changes of an individual's age.

## 用法 / How to compare

- 默认每次完整复位均恢复心包、室间隔两项开启；当前正常主循环由与该模式对应的无药静息参考开始，不将旧的无耦合静息压力误作新的反馈目标。高级设置中关闭任一项时分别更新静息参照，并重算当前待播放搏，保留原来已经发生的循环、当前边界血容量、药物和时间。/ Full reset restores both mechanisms. Neutral rest and feedback targets match the selected mode. A switch updates the reference/pending beat, not previously accumulated blood, exposure or the clock.
- 要复现原机械路径，先选成人原参考、关闭声窗（如已开），在高级设置独立关闭两个机械开关，再点「重新实验」。瞬时关闭开关并不等于已经回到过去的原循环状态。/ To replay the original path, select reference adult, disable the acoustic-window lab if on, turn both mechanics controls off, and replay. Turning a mechanism off in an ongoing trial does not rewind the old circulation.
- P–V 的灰色静息对照环来自当前机制和成人示例；条件性导线取另一心室及两心房的本搏平均容积并施加相应耦合，不是独立拟合的临床 EDPVR/ESPVR。/ The gray P–V reference loop uses the selected mechanics/adult profile. Conditional guides hold other chambers at their beat-mean volumes with the opposite ventricle passive; they are not separately fitted clinical EDPVR/ESPVR.
- 成人示例切换只改变左室被动压力尺度，并相应改变机械斜率；不改右室高低压结构、体表面积、收缩性或自主神经增益，没有捏造年龄分层的心率、体型或运动容量。可独立选稳态 A/B 的成人示例和药物，但仍以教学模型相同条件分别推演。/ Adult contrast changes only LV passive pressure and its corresponding mechanical slope, not RV parameters, BSA, contractility or neural gains. No invented age-specific heart rates, body-size distributions or exercise capacity. The A/B plateau comparison can select different adult examples while preserving the chosen comparison conditions.
- 声窗是局部、合成的灰阶遮挡与深度衰减，不是整胸真实解剖、声波传播、TGC 或 RF/IQ 重建；Q 仍是循环求解器流量，并非被遮挡的超声实测。/ Acoustic windows use local synthetic shadow and depth attenuation, not whole-chest anatomy, full sound-wave propagation, TGC or RF/IQ. Q remains the underlying circuit flow rather than an ultrasound measurement.

## 边界 / Boundaries

正常主循环新默认会改变真实模型输出。这不是主循环仍采用旧值加一个展示图层；同时，也不代表获得人体力学参数定标或独立生理验证。所有数据均为模型合成，药理单位依然归一化，不适用诊断、治疗或给药。
The normal default changes actual computed circulation, not a cosmetic overlay. It is not new human tissue calibration or independent physiology validation. All data are synthetic. Pharmacology remains normalized; not for diagnosis, treatment or dosage.

本轮实测与先前历史报告分开。之前候选的已知心音呼吸相位限制仍存在，不能因机械默认调整自动称其已解决。
New verification is separate from the historical candidate reports. The earlier respiratory S₂ phase-lag limitation is not claimed resolved merely because mechanical default behavior has changed.

## 原始数值核心的完整验收 / Frozen numerical core and verification

原核心冻结文件 / Unoptimized frozen core: **5,522,350 bytes**, SHA-256 `49ece47ff2a5b9385aabcca4b03368c7fb9e343d140d0399d60a68488380efcc`。上一药理候选的 SHA-256 是 `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1`。后续报告仅对相应文件有效。
The checks below identify this exact file. Earlier reports are historical, not automatically applicable to the new default.

### 无药静息示例 / Drug-free neutral reference examples

这里的值来自各配置实际求解的无呼吸扰动、无药静息周期参照，**不是人群生理参考区间，也不是打开呼吸联动后任意时相的实时读数**。
These are the matched computed neutral rest references without respiratory perturbation/drugs, not human reference ranges or the live value during breathing.

| 模型状态 / Model state | HR (bpm) | MAP (mmHg) | RA transmural (mmHg) | CO (L/min) | LVEDV (mL) |
|---|---:|---:|---:|---:|---:|
| 原机械0 + 原参考成人 / Legacy mechanics 0, reference adult | 80 | 94.428 | 2.952 | 5.876 | 125.906 |
| 默认机械3 + 原参考成人 / Both mechanics on, reference adult | 80 | 94.092 | 2.803 | 5.863 | 130.529 |
| 默认机械3 + 久坐健康老年示例 / Both on, older sedentary illustration | 80 | 90.515 | 2.728 | 5.638 | 125.526 |
| 默认机械3 + 长期耐力健康老年示例 / Both on, older endurance illustration | 80 | 94.092 | 2.803 | 5.863 | 130.529 |

原参考与长期训练组在模型中同曲线的事实已公开；这些差值不能作为真实年龄、久坐生活方式或训练的临床量化效应。
Reference and older endurance share the same illustrative filling curve by design. The output difference is not a calibrated human age or training effect.

### 最终数值与实际页面 / Numerical and real-entry checks

| 检查 / Check | 最终成品结果 / Result on frozen HTML |
|---|---|
| 各模式匹配静息 / Matched rest | 四机械模式×三成人示例×三冠脉解剖优势型共36组中，首搏动脉压力/跨壁填充反馈误差严格为0；原默认与耐力组同曲线，久坐曲线确实进入LV压力方程。/ The 36 neutral references give exact zero initial arterial/filling feedback error. The sedentary exemplar truly enters the pressure equation. |
| 多机制、成人及药理联合 / Coupled variant matrix | 576搏（360搏药理）、72次实时变异参照改变，42,048个Worker传输缓冲确切对照，20,449点、66,632项压力核对；冠床共同外压仅加一次；全环总量最大漂移2.274×10⁻¹²mL。本矩阵0次外推。/ 576 beats including 360 drug-exposed beats, 72 reference changes, matched 42,048 transferred buffers, 66,632 pressure checks and conservation with no extrapolation flags in this particular matrix. |
| 原机械与原六药 / Legacy equations | 显式关闭两项且原成人参考，正式 V2 630搏旧数组39,690组、402,910,056字节及232,515标量完全一致。/ Explicit uncoupled reference path matches the frozen official V2's old sampled arrays and scalars exactly. |
| 原药理扩展 / Pharmacology retained | 216搏与前期候选旧阵列268,323,000字节相同；12药384搏同步与Worker共494,299,200字节一致，612项输入、1,008极端PK样本及90,212项恒等检查通过，20搏保留原外推提示。/ Legacy shared-input and complete 12-agent regression passed, with the existing 20 extrapolation flags retained. |
| 默认入口/两开关 / Real defaults and switches | 实际离线页面冷开、复位及静息参考3；3→2→0→1→3独立对照不重置体积、药物或时间；八情境、PV条件导线、双药/冠脉、实际后台Worker均通过。当两项关闭再从原状态重放，与上一药理候选26旧模型数组、A4原组织/彩流/扫描逐字节完全相同。/ Genuine default/replay and mode switches, all scenarios, conditional P–V, drug/coronary and actual worker controls passed. Explicit matched legacy replay yielded exact 26 arrays and the three A4 buffers. |
| 成人入口 / Adult controls | 三预设切换、独立A/B、活跃时药物/体积/时间保留；两机制+定量冠脉+PIN/ISO+久坐示例一起，真实Worker接受并匹配同步解。全复位恢复默认。/ All actual preset entries, matched comparison, coupled drug/worker treatment and reset passed. |
| 声窗入口 / Acoustic lesson | 实际频率/探头/预设/增益变化有可见效果；合成遮挡深部像素不因增益恢复，离开合成接触区域不给声学测量；M/PW/CW/TDI暂停，Q明确为求解器流量。原灰阶扫描shader逐字同；启用→关闭实际扫描差0，另专项匹配默认扫描11通道各变化1/255（旧对照自身重复6通道各1/255），在预设极小浮动限内且无分辨率/算法精度降低；改探头再复位4通道各1/255。/ Real frequency, pose, window and gain guards passed. Untouched base shader; exact on/off restoration in the integrated run; the separate matched raster repeat found only 11 one-level channels versus 6 in frozen self-repeat and 4 after probe return. No reduction in image detail. |
| 页面兼容 / Offline UI | 真实 Edge 159.0.4402.78，六模块、36预设、双语、320/390及1280 CSS像素布局，完整原药理12选项及精确剂量回归通过。外部网络请求及页面异常均0（只有file/blob）。没有S3入口。/ Six views, 36 presets, preserved drug controls, bilingual desktop and narrow emulated layout passed. No external request or script error; S3 absent. |

上述软件回归不能替代人体独立验证。Mac、iPhone、iPad Safari 实机未测。
These are software checks, not independent human validation. Physical Mac, iPhone and iPad Safari were not tested.

原始报告 / Evidence: [联合压容、变异及Worker / Pressure and variants](verification/biventricular/final-adult-mechanics.json) · [真实默认/回切 / Main entry](verification/biventricular/final-mechanics-browser.json) · [声窗/成人联合页面 / Integrated optional labs](verification/biventricular/final-variant-window-browser.json) · [声窗专项 / Acoustic](verification/biventricular/final-acoustic-browser.json) · [原机械0 / Frozen V2 path](verification/biventricular/final-v2-mode0.json) · [药理回归 / Pharmacology](verification/biventricular/final-rx-regression.json) · [原六模块 / Offline entry](verification/biventricular/final-offline.json)

分项技术说明 / Module guides: [Adult physiology](ADULT_PHYSIOLOGY_VARIANTS.md) · [Acoustic window](ACOUSTIC_WINDOW_CANDIDATE.md) · [Mechanical numerical gate](DEFAULT_MECHANICS_NUMERIC_QA.md) · [Previous pharmacology release candidate](V2_PHARMACOLOGY_CANDIDATE.md) · [Historical earlier candidate](V2_IMPROVEMENT_CANDIDATE.md).
前期候选的分项说明记录其当时的默认开关，当前默认以本报告为准。 Historical notes retain their then-current defaults; this report specifies the new defaults.

### 独立数值验收 / Independent full numerical gate

另一个独立工程门槛实际读取同一冻结 HTML 的 Worker 与状态参考代码，覆盖六组成人/机械静息组合、正常默认及显式旧0、八情境、冠脉及全部十二药。135搏旧路径与冻结旧值、96搏相同初态及模式的前候选对照完全相同。54搏默认、1541搏急性情境、192搏冠脉及672搏药理（296搏单独对比打包Worker）；2,477项 VTI 对照、9,908项瓣膜关瓣/心音时钟检查、828项携带药量检查通过。全环最大误差3.866×10⁻¹²mL，局部端口误差9.309×10⁻¹³mL，右房跨壁压核对0误差；无不可比搏，60搏如实提示外推（不是正常人体结果）。默认带呼吸状态按原稳态门槛达到模拟时间40.5 s；静息无呼吸种子周期残差0.000180 mL。无新 S3 音轨或人体测量。
The independent gate read the same frozen worker/reference code, checked all six adult/rest pairs and explicit legacy path, eight scenarios, coronary and all 12 drugs. It matched 135 legacy and 96 shared-state beats; additionally checked 54 default, 1541 acute-scenario, 192 coronary, 672 drug beats and 296 worker comparisons, 2477 VTI checks, 9908 closure/sound-clock checks and 828 drug-carry checks. Maximum total volume drift was 3.866e−12 mL; port error 9.309e−13 mL; zero right-atrial transmural-pressure mismatch. No incomparable beats; 60 explicit out-of-envelope flags. The default breathing model reached the existing steady gate at 40.5 simulated seconds, with an unperturbed resting seed residual of 0.000180 mL. No added S3 recording or human validation.

[最终独立数值账本 / Independent frozen numerical report](verification/biventricular/final-independent-numerical.json)

### 原冻结核心的同机图形/性能回归 / Original-core matched device checks and performance signals

真实 Windows Edge、RTX3060 Laptop 和 AMD Radeon 核显各做 ABBA 与反序 BAAB，新进程隔离、高画质、1200×800 DPR1、按需准备。16完整轮和8真正默认首传导专项功能全部通过。采用同机制3的播放测试时，旧版 A 必须手工开启两项并额外逐搏达到其旧反馈参考下的休息状态（约多26模型秒），新版 B 使用新匹配静息参考，故它们的物理输出和准备路径不同；同GPU同版本固定状态像素一致，不把不同物理输出误判为画质差。
The real same-laptop D3D11 test used isolated fresh browsers, full detail/on-demand preparation, 1200×800 DPR1, ABBA and BAAB on each GPU. Sixteen full runs and eight separate default-first-conduction runs passed functionality. For matched mechanics mode 3, the old A requires manual switches and roughly 26 extra simulated seconds of rest settling with its legacy reference; B begins at its own matched reference. Physiological states and initialization paths therefore differ. Within each GPU/version fixed images match; differing physical states are not a visual-quality difference.

| 关键汇总 / Combined round medians (ms) | RTX 3060 Laptop A→B | AMD Radeon A→B |
|---|---:|---:|
| 真正冷开 / Actual startup (0→3) | 2569.45→2627.80 | **1825.65→2206.15** |
| 同mode3首超声 / First Echo | 402.30→428.95 | 406.30→411.50 |
| 同mode3首传导 / First conduction | 172.55→229.50 | 189.70→192.00 |
| 同mode3稳态 rAF p95 | 16.15→16.35 | **16.25→23.55** |
| 同mode3 CPU submit p95 | 12.80→14.00 | **13.05→15.65** |

**原冻结核心49ece47f的核显性能门槛未全部通过，不能称无退化或整体提速。** AMD四个候选臂有三个约24ms p95（首轮16.50→23.75ms，反序16.10→19.85ms）；阈值实际触发。冷开包含新的默认机制，不是纯同算法对照；仍需定位差异。独显先传导条件下有282/299ms异常，而先超声后传导174–177ms；旧版先手动打开并额外计算，准备路径不公平。额外真正默认冷启动直接点击的无预热专项：独显A/B中位182.10/179.20ms，核显A/B中位约178.70/182.95ms，未复现首传导退化。
**This frozen build has an unresolved iGPU performance signal; not all performance gates passed.** Three of four AMD candidate arms show ~24ms p95; the reverse repeat also triggers the threshold. Startup includes a changed default model. RTX's first-heavy-module conduction outliers occurred under the different preparation paths. The separate actual-default first-conduction test (no extra preparation) did not reproduce them. Do not claim general speedup or no performance regression. These are callback/CPU-submission measurements, not physical display FPS, thermal/power or mobile evidence.

[独立性能完整双语记录（含失败门槛及全部六份原始账本SHA）/ Complete device evidence, including threshold triggers](verification/biventricular/MECHANICS_DEFAULT_DEVICE_QA.md)
