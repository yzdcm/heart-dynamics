# 心脏动力学更新日志 / Heart Dynamics changelog

## V2.7 · 2026-12-25 · 正式修订 / Revised release

V2.7 正式修订：通用设置置首，语言放进通用；默认仅 Wiggers、12 导联、压力容积、血流参数外显，10项监测均可自定义固定、恢复默认或放入其他监测。旧动作电位、膜电流与离子通道，以及心室兴奋–收缩耦联独立保留。默认 S₃ 随充盈、声窗开启；彩色多普勒、PW、CW、TDI、M 型依据局部声束是否可观测，不再全局关闭。无回波不等于零速度。独立58,343采样核验通过，原数值内核与 V2.7 初版一致。双卡小样本实测持续超声及综合基本持平，首次默认超声增加约0.12秒；不宣称所有场景无性能退化。

V2.7 revised release: General first with language inside; only Wiggers, 12-lead, pressure–volume and flow metrics are pinned by default. All ten monitors can be pinned, restored to defaults or accessed under More. Separate action potentials, legacy membrane-current/ion-channel teaching and ventricular E–C coupling remain available. Filling-dependent S₃ and acoustic windows are on by default. Color, PW, CW, TDI and M-mode now use locally available beam returns, rather than global disabling; missing echoes do not mean zero velocity. Independent verification covered 58,343 samples; the original V2.7 numerical worker is unchanged. In a small paired two-GPU sanity check, sustained echo and integrated callbacks were close, with about 0.12 s added to first default echo. No claim of universally unchanged performance.

[修订技术报告 / Revised release verification](docs/ACOUSTIC_MONITOR_FOLLOWUP_VERIFICATION.md) · SHA-256: `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e`

初版 V2.7 保留在 [v2.7-original](https://github.com/yzdcm/heart-dynamics/tree/v2.7-original)。 / Initial V2.7 archived.

## V2.7 初版 / Initial release · 2026-12-25

V2.7 重整设置、监测和说明图谱：生理、心超、通用三类设置；常用监测直接切换，Wiggers 保留外显；八页新手引导新增设置介绍，15章图谱分四组。新增10岁学龄儿童、15岁青少年、较小体型和高大体型健康成人四个教学实例。澄清静脉输注目标浓度并修复手机 S₃ 定位，不改既有药代与心音事件算法。原成人预设54组数值指纹一致，152动态搏守恒验收通过；儿童药理、绝对冠脉和年龄特异解剖/电生理仍未标定。既有双GPU配对测试中 RTX 基本持平，AMD E–C p95 尾部延迟增加且复现，随后引导图谱增补未再做完整性能对照。仅供教学。

V2.7 reorganizes settings, monitoring and the atlas: Physiology, Echo and General settings; direct core monitors with Wiggers retained; eight onboarding steps including Settings; 15 atlas chapters in four groups. Adds four educational healthy-population examples (age 10, age 15, smaller adult, taller adult). Clarifies the infusion target and fixes narrow-screen S₃ navigation without changing existing PK or S₃ event algorithms. All 54 legacy adult numerical fingerprints matched; 152 dynamic beats passed conservation checks. Pediatric pharmacology, absolute coronary flow, age-specific anatomy and electrophysiology remain uncalibrated. Earlier paired GPU tests found near-stable RTX performance but a reproducible AMD E–C callback-tail increase; the later onboarding/atlas addendum was not independently rebenchmarked end to end. Educational only.

[技术报告与验收 / Technical report and verification](docs/V2.7_INTEGRATED_VERIFICATION.md) · SHA-256: `95abea1eb1c85b20b6e772b2100f7037dc0247a8eb1134d2ea963ada6d9a8330`

## V2.6 · 2026-12-25

正式编号更正为 V2.6；短暂发布的 V2.5.1 已废止。仅界面版本号变化，算法与原验收修复版相同。 / Official numbering corrected to V2.6; brief V2.5.1 designation superseded. Only the visible version label changed; algorithms are identical to the tested repair release.

V2.6 是 V2.5 的修复发行版，修复15项确认问题（另有2项相邻程序问题），包括变频历史、力–频响应、参考搏收敛、药理基准、冠脉切换守恒、超声切面及心音事件调度。233组血流动力学场景、13,202搏、18,807,499采样点完成数值验收。双GPU配对实测三个主要界面 rAF p95 变化不超过0.10ms；103 bpm 冷参考因严格收敛检查增加约35–37ms。保留安静呼吸S2及极端组合右室瓣口时相的校准局限，不强行钳制生理极端值。仅教学用。

V2.6 is the V2.5 maintenance release, addressing 15 confirmed findings plus two adjacent software issues: pacing history, force–frequency response, periodic reference convergence, drug baselines, coronary-switch conservation, ultrasound plane selection and heart-sound event scheduling. Numerical checks cover 233 hemodynamic scenarios, 13,202 beats and 18,807,499 samples. Paired tests across two GPUs found changes of no more than 0.10 ms in rAF p95 for three main views; the stricter 103 bpm cold reference adds about 35–37 ms. Quiet-breathing S2 and extreme-combination RV valve timing remain calibration limitations; physiological extremes are not forcibly clamped. Educational use only.

[修复技术报告 / Maintenance technical report](docs/V2.5_REPAIR_VERIFICATION.md) · SHA-256: `75a20dfb8cb582c9812a03e7dc7e7e6a04f6aea85a6959f80538417919dd7b88`

## V2.5 · 2026-12-25

V2.5 新增代表性心室肌细胞的兴奋–收缩耦联、膜电流/钙循环/肌丝可视化、主动应力驱动双室压力，以及条件性第三心音示教。保留 V2.3 及历史版本。该版本已进行数值与交互测试，但独立审查发现快速变频、力–频关系、部分参考搏与交互/超声问题，修复正在进行；不用于临床。

V2.5 adds representative ventricular-cell excitation–contraction coupling, current/calcium/myofilament visualization, active-stress-driven biventricular pressure, and a conditional third-heart-sound demonstration. V2.3 and older versions remain available. Numerical and interaction tests have been run, but independent review identified rapid rate transitions, force–frequency behavior, some reference-beat, UI and ultrasound issues; fixes are underway. Not for clinical use.

[技术报告 / Technical report](docs/TECHNICAL_REPORT_V2.5.md) · SHA-256: `c1ac1694ff0ab47300d6090f9dce28a2013e175129851af331b3a9e6d93eb9ba`

## V2.3 · 2026-12-25

心包与室间隔双室机械耦合默认启用，保留旧对照；增加成人变异与可选超声声窗。整合重复 DOM 更新优化和受严密门控的精确中性参考缓存。核显复验有慢帧改善信号，冷开未证实提速，最终优化未复测 RTX 或真实苹果设备。

Enables pericardial and septal coupling by default, retaining the legacy comparison; adds adult variants and optional acoustic windows. Reduces repeated DOM updates and adds a strictly guarded exact neutral-reference cache. Integrated GPU retesting suggests improved slow frames, not faster cold startup; final optimization not retested on RTX or real Apple devices.

[技术报告 / Technical report](docs/V2_BIVENTRICULAR_CANDIDATE.md) · SHA-256: `60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732`

## V2.2 · 2026-12-25

扩展归一化剂量范围、竞争占有与内在效能（包括部分激动）、12种教学药物选项（含非临床 β2 研究工具）。模型单位不可换算临床剂量。

Extends normalized exposure ranges, competitive occupancy and intrinsic efficacy (including partial agonism), and 12 educational drug options (including a non-clinical beta-2 research tool). Model units cannot be converted to clinical doses.

[技术报告 / Technical report](docs/V2_PHARMACOLOGY_CANDIDATE.md) · SHA-256: `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1`

## V2.1 · 2026-12-25

增加定量闭环冠脉流量、需求调节与储备、双室压力–容积外功与相对耗氧需求；双室心包约束和室间隔耦合可选；呼吸性第二心音、PW/彩流 PRF 混叠、CW 与瓣环 TDI。定量为教学模型，非临床测量。

Adds quantitative closed-loop coronary flow, demand regulation and reserve, biventricular external PV work and relative oxygen demand; optional pericardial and septal coupling; respiratory S2, PW/color PRF aliasing, CW and annular TDI. Model values are educational, not clinical measurements.

[技术报告 / Technical report](docs/V2_IMPROVEMENT_CANDIDATE.md) · SHA-256: `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c`

# 心脏动力学更新日志

**简体中文** | [English](#english)

## V2 · 2026-12-24

**新增功能**
- **药理实验**：在既有六模块旁加入一套共享时钟的实验面板，而不是新增成像模块。六种药支持归一化单次注射、持续输注、调速、停泵、洗脱；每轮至多一种激动剂与一种阻断剂。浓度图区分血浆/效应室及历史/预测。
- **受体与反馈**：对照 β₁、α₁、β₂、M₂ 的内源/外源占有、总激活和竞争阻断。观察直接心脏/血管作用与下一搏反射如何共同影响心率、PR、MAP、CO、SVR；定位环和外周管径为示意。
- **同状态 A/B 与图谱**：将无药、单药或两种在泵成分放入独立稳态对照。读数为末段时间加权均值，不改动主实验的时钟或泵速。双语图谱由 13 章增至 14 章，补入实验步骤、参考资料与边界。

**集成与兼容**：主线程和 Worker 共用药代/受体内核，并把干预修订号纳入预计算检查。保持单文件离线运行，原 V1、V1.1、V1.2 版本身份不变。**性能与修复**：不把原 V1.2 的性能成果算作 V2 新功能；本次没有独立确认的旧版缺陷修复清单，也没有测得可宣传的 V2 帧率提升。

**复验与边界**：73 个源片段重建成品逐字节一致；630 搏无药对照、288 搏既有内核、4,460 项药代/受体等式检查及方向性对照通过。3,240 个带药心搏所查值均有限，372 搏被模型标为外推。Windows Edge 离线验证六模块及 A4、双语药理操作和仿真窄屏。教学模型，不提供临床剂量换算。见 [V2 技术报告](docs/TECHNICAL_REPORT_V2.md)及[复验记录](docs/VALIDATION_V2.md)。

## V1.2 · 2026-12-21

- **新增设置面板**：六个模块共用齿轮入口，集中调整模型画质、资源准备、语言和窗格布局复位。
- **新增自适应低负载**：默认自动，也可锁定高画质或低负载。仅在适合的视图简化部分绘制；自动／低负载下，远离屏幕的心脏和若干监护图表不再无谓地重绘。滚回时显示当前心搏。未降低分辨率，也未改动生理求解、心音或超声。
- **验证范围**：Windows Edge 的实际 AMD 核显，390 × 760 CSS 窄屏、DPR 2。在综合联动中，滚到 Wiggers 图表时，回调间隔 p95 从 30.3 ms 降至 18.2 ms（与前一设置候选同档位对比）。宽屏不保证更快，未在手机实测。见 [V1.2 技术说明](docs/TECHNICAL_REPORT_V1.2.md)。

## V1.1 · 2026-12-19

### 显示与交互
- **综合联动**：仅显示大血管的外观视图不再误用冠脉视图的淡化规则，降主动脉和下腔静脉不再被错误地渲染为半透明。没有改动网格，也没有封闭正常管腔。
- **结构与血流**：在外观、剖面和透视间切换时保留当前转角、平移和缩放，方便用同一角度比较；仍可手动回到正面。
- **超声 M 型**：退出 M 型或超声视图后不再用回返时的一帧补画空档，未采样区保留空白。
- **图谱与教学**：再次打开图谱时保留章节和滚动位置；压力–容积环和 Wiggers 图的等容期说明对照同一搏，并改善部分控件的键盘操作和可访问标签。

### 读数解释
- 若本搏射血窗出现三尖瓣与肺动脉瓣同时前向流，且既有判据判定右室每搏量不可直接比较，提示在移开光标后仍保留。此时不能用右室容积降幅直接替代肺动脉流出量。此项只修正提示，不调整求解器或把极端模拟校准为临床状态。

### 验证与边界
- V1.1 HTML 与通过复验的 R4 字节相同。Windows Edge／RTX 3060 Laptop（D3D11）验证了六个模块、同角切换及指定 A4／IVC 对照；所测 CPU 提交中位数为 4.50 → 4.50 ms（R3 → V1.1），不代表屏显帧率或跨设备提速。
- V8 与 JavaScriptCore 各 288 搏的数值结果与 R3 一致；指定同设置、同相位的超声灰阶和彩流对照一致。上述结果不是全设备、全角度或临床验证。
- 旧截图中主动脉附近疑似透空未能按原机位和时相精确复现，本版不把它列作已修复。

## V1

首次公开发布。原版可从 [V1 固定归档](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) 取得；原 HTML 保持不变。

<a name="english"></a>
## English

### V2 · 2026-12-24

**New functionality**
- **Drug lab:** A shared-clock experiment pane alongside the six existing modes, not a seventh imaging mode. Six agents support a normalized bolus, continuous infusion, rate changes, stopping the pump and washout. Each trial supports at most one agonist and one antagonist. The plot distinguishes plasma from effect-site concentration and history from prediction.
- **Receptors and feedback:** Inspect endogenous and external occupancy, total activation and competitive block at β₁, α₁, β₂ and M₂. Direct cardiac/vascular action and next-beat feedback affect HR, PR, MAP, CO and SVR together; the site rings and peripheral lumen are schematic.
- **Matched-state A/B and atlas:** Compare no drug, one infusion or both running components in independent steady-state arms. Late time-weighted means do not advance the live clock or change its pumps. The bilingual atlas grows from 13 to 14 chapters, adding the experiment, references and limits.

**Integration and compatibility:** The main thread and Worker share kinetics and binding code; prefetch accounts for intervention revisions. Offline single-file use and the identities of V1, V1.1 and V1.2 are retained. **Performance and fixes:** V1.2 optimizations are not counted as new V2 features. No separate confirmed legacy bug fix or measured V2 frame-rate gain is claimed.

**Verification and limits:** 73 runtime fragments rebuild the exact artifact; the 630-beat unmedicated comparison, 288-beat existing kernel, 4,460 kinetic/receptor equalities and directional assertions passed. Selected values were finite in 3,240 medicated beats, 372 flagged outside the example range. Offline Windows Edge checks covered all six modes, A4, the bilingual drug workflow and emulated narrow layouts. Teaching model only, with no clinical dose conversion. See the [V2 technical report](docs/TECHNICAL_REPORT_V2.md#english) and [verification record](docs/VALIDATION_V2.md#english).

### V1.2 · 2026-12-21

- **Settings panel:** One gear across all six modules brings together model quality, resource preparation, language and viewport-layout reset.
- **Adaptive lower-load mode:** Auto by default, with manual High and Low. Only eligible rendering uses simplified meshes. Auto and Low skip unnecessary painting of the offscreen heart and selected charts, then show the current phase when they return. Canvas resolution, the solver, heart sounds and ultrasound are unchanged.
- **Evidence:** On actual AMD integrated graphics in Windows Edge at a narrow 390 × 760 CSS viewport and DPR 2, scrolling to the Wiggers diagram in the integrated view changed p95 render-callback intervals from 30.3 to 18.2 ms against the prior Settings candidate at the same quality. Wide-screen gains are not guaranteed, and no physical phone was tested. See the [V1.2 technical notes](docs/TECHNICAL_REPORT_V1.2.md#english).

### V1.1 · 2026-12-19

#### Display and interaction

- **Integrated view:** The great-vessels-only Surface view no longer inherits the coronary overlay’s fading rules. The descending aorta and inferior vena cava are no longer erroneously translucent. Neither the meshes nor normal vessel lumens were changed.
- **Structure & Flow:** Switching between Surface, Section and Transparency preserves rotation, pan and zoom for comparison at the same angle. The explicit front-view reset is still available.
- **Ultrasound M-mode:** Returning to M-mode after leaving it or the ultrasound view no longer backfills gaps using the first frame after return. Unsampled intervals stay blank.
- **Atlas and teaching:** Reopening the atlas retains the chapter and scroll position. The isovolumetric exercises in the pressure–volume loop and Wiggers diagram use the same beat. Selected keyboard interactions and accessible labels were improved.

#### Interpreting values

- If the tricuspid and pulmonary valves show simultaneous forward flow during ejection and the existing rule marks RV stroke volume as noncomparable, the explanation remains visible after moving the cursor away. Do not substitute the drop in RV volume for pulmonary outflow. This changes the explanation, not the solver or calibration of extreme scenarios.

#### Verification and limits

- The V1.1 HTML matches the retested R4 artifact byte for byte. Windows Edge with RTX 3060 Laptop GPU (D3D11) covered all six modes, pose retention and selected A4/IVC comparisons. Median CPU submission time was 4.50 → 4.50 ms (R3 → V1.1); this is not display frame rate or evidence of a cross-device speedup.
- Results across 288 beats each in V8 and JavaScriptCore matched R3. Selected matched-settings, matched-phase grayscale and color ultrasound comparisons agreed. This is not all-device, all-angle or clinical validation.
- A suspected see-through area near the aorta in an older screenshot could not be reproduced at the exact original camera pose and phase. It is not listed as fixed.

### V1

Initial public release. The original HTML remains unchanged in the [pinned V1 archive](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e).
