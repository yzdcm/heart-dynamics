# 心脏动力学 V2 技术报告：从效应室到下一次心搏
# Heart Dynamics V2 technical report: from effect site to the next heartbeat

[English](#english) · [更新日志 / Changelog](../CHANGELOG.md) · [成品 / Offline HTML](../心脏动力学-V2.html)

## 1. 这一版要解释什么

如果一种药物既刺激心脏又使动脉压升高，最终心率会加快还是减慢？V2 把这个问题拆为三层：**效应室浓度 → 受体净激活 → 直接器官反应与下一搏反射**。读者可以在同一正常窦性节律模型里分别保留或固定自主神经输入。模型没有把血压或心率曲线预先画好。

新实验的入口是底部注射器，或「全身反应 → 药理」；它与六个既有模块共享时钟，不是第七种成像模式。可暂停操作，改变体位或切换视图后继续观察。选药或移动滑块只预演；点击注射、开泵或调速才改变状态。V1 的八隔室循环、瓣膜流量与电活动基础见[原技术报告](TECHNICAL_REPORT.md)；显示策略见 [V1.2 技术说明](TECHNICAL_REPORT_V1.2.md)。

**对象与单位。** 这是正常成人生理的教学模拟，没有患者输入。U 是模型定义的任意量，L* 是标准化容积；U/L* 不能换算为 mg、体重剂量或临床血药浓度。屏幕上的 bpm、mmHg、mL 等为合成输出，不是实测值。本版不用于选药、给药、诊断或治疗。

## 2. 从输入到浓度：解析推进，而非逐帧积分

每种药保存快分量 `F`、慢分量 `S`、效应室浓度 `Ce` 和泵速。中央浓度 `Cp = F + S`。设模型输入率为 `u`（每模拟秒），快相份额为 `f`，三个速率 `ka, kb, ke` 分别由 `ln(2) / 半衰时间` 得到：

```text
dF/dt = f·u − ka·F        dS/dt = (1−f)·u − kb·S
dCe/dt = ke·(Cp − Ce)     Cp = F + S
```

在 P 波起点执行干预；若已进入一搏，完成该搏后再施加，不重写已经显示的波段。单次归一化输入 D 使 F 和 S 分别增加 fD、(1−f)D，Ce 不瞬时跳跃。两次操作之间以恒速输入求解析解；泵速为零时浓度自行消退。持续输入的平台为 `Cp∞ = Ce∞ = f·u/ka + (1−f)·u/kb`。曲线按搏内模拟时间取样，受体与循环每搏更新；加速播放不改变推演的药代时间尺度。实线是已推演的轨迹，虚线是预演或在当前输入不变时的预测，不是实测值。

下表为源码参数，不是人的半衰期或亲和力测量。快/慢/效应室为模拟秒；K 列顺序是 β₁、α₁、β₂、M₂，“·”表示此靶点未建模。代码中的 0 表示省略，**不是零亲和常数**。六种药在此仅保留列出的通路。

| 药物 | 模型作用 | 快 / 慢 / 效应室 | 快相份额 f | 相对 K（β₁ / α₁ / β₂ / M₂） |
|---|---|---:|---:|---|
| 肾上腺素 EPI | 激动 β₁、α₁、β₂ | 19 / 180 / 8 | 0.40 | 0.64 / 1.42 / 0.145 / · |
| 去甲肾上腺素 NE | 激动 β₁、α₁ | 16 / 144 / 6 | 0.32 | 2.75 / 0.92 / · / · |
| 异丙肾上腺素 ISO | 激动 β₁、β₂ | 14 / 108 / 5 | 0.34 | 0.39 / · / 0.26 / · |
| 去氧肾上腺素 PE | 激动 α₁ | 32 / 300 / 9 | 0.43 | · / 0.66 / · / · |
| 阿托品 ATR | 竞争阻断心脏 M₂ | 205 / 10,800 / 33 | 0.78 | · / · / · / 0.18 |
| 普萘洛尔 PRO | 竞争阻断 β₁、β₂ | 420 / 12,600 / 47 | 0.80 | 0.19 / · / 0.22 / · |

一轮至多容纳一种激动剂与一种阻断剂。可追加相同成分、停泵或单独观察一个成分。停泵只是令未来输入为零，不会瞬间清除既有暴露。「清药」移除药物但保留当时的循环；「恢复默认」重置整个实验。[药代与受体实现](../src/physiology/pharmacology.js) · [输入事件、图形与操作](../src/layout/pharmacology.js)

## 3. 占有不等于激活；神经驱动不等于器官反应

对每个受体，令 b 为当前交感/迷走输入下的无药激活，内源权重 `w₀=b/(1−b)`；第 i 种外源成分的权重为 `wᵢ=Ceᵢ/Kᵢ`（未建模则置零）。以 `Z=1+w₀+Σwᵢ` 归一化后，游离份额为 1/Z，内源与各成分占有分别为 w₀/Z 与 wᵢ/Z。内源与激动剂的占有相加得到总激活 A，阻断剂有效性设为零。**净激活 A−b 是在同一神经输入下与无药比较**；它不等于某药占有，也不等于相对实验开始的生理变化。

β₁、M₂ 的净激活修正送入窦房结、房室结及心肌的有效输入；原始交感与迷走驱动另外保存。外周阻力倍率为 `clamp(1 + 1.15·Δα₁ − 0.55·Δβ₂, 0.54, 1.90)`，静脉动员增量为 `110·Δα₁`（模型内部尺度）。这些是教学增益，不是患者参数。原循环求解器随后由压力和流量求解一搏，测得的模型平均动脉压（MAP）和充盈状态再参与下一搏反射。后台预计算与主线程共用药理函数；实验修订号用于拒用干预前预备的陈旧结果。[逐搏耦合](../src/physiology/solve-next-beat.js) · [Worker 预计算](../src/core/prefetch-beat.js)

一个可核对的例子：在测试指定的无呼吸联动、静息、归一化 NE 平台 1 的末搏，无药为 **80 bpm、MAP 94.43**，自动调节下为 **73 bpm、111.64**，固定手动神经输入下为 **93 bpm、141.23**。后者被程序标记为**外推**；这里仅用于分辨正、反向作用，不能当作可信的人体反应幅度。复算程序为 [rx_matrix.js](../tests/rx_matrix.js) 和 [rx_validation.js](../tests/rx_validation.js)。

## 4. 怎样做一次可解释的对照

- **主画面 Δ**：与首剂前的一搏相比。体位、呼吸、活动和反射均可改变它，不能直接解释成纯药物效应。
- **同状态、独立 A/B**：在「稳态对比」选择相同体位，以无药对当前输注，或以单一激动剂对激动剂＋阻断剂。两臂从相同静息循环独立推演，显示末段按时间加权的均值和 B−A；不推进主实验时间，也不改变泵速。瞬态 Valsalva 不作为稳态条件；没有继续输入的成分在长期对照中按洗脱处理。
- **药代平台不等于循环收敛**：「直达平台／洗脱至稳态」先取当前泵速对应的解析长时极限，再开新观察窗检查循环，不能把中间的长时过程当作已经逐秒播放。比较运行至少 30、最多 100 模拟秒；结果未收敛或外推时不冒充稳定均值。
- **循环稳态判据**：比较连续三个不重叠时间块的均值极差，每块 6 秒；呼吸联动用两个完整呼吸周期，≤9 次/分时用一个。HR、MAP、SV 三块均值极差的限度分别为 2 bpm、2 mmHg、2 mL；CO、SVR、CVP 分别为 0.18 L/min、0.45 WU、0.45 mmHg。这些阈值用于数值显示，不定义人体正常范围。[稳态比较与区间平均](../src/charts/reference-and-steady-state.js)

## 5. 发行身份与验证证据

可直接打开的 V2 HTML 为 **5,415,362 字节**，SHA-256 `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7`。V1.2 基线为 `d9b965b578dbb14933195647453e3268724c7a624cbc217a8ba10a589867852f`。重建清单使用 73 个不同运行源片段；源码与打包入口共享一套 Worker 内核。旧成品、摘要以及适用的历史报告均保留。[校验清单](../release.sha256) · [复验命令](../README.md#从源码重建)

| 验证 | 实际比较的内容 | 结果与边界 |
|---|---|---|
| 构建及语法 | 从清单重建，并解析主脚本及内嵌 Worker | 与根目录 V2 逐字节相同；历史成品对各自摘要也一致。 |
| 无药、跨版本 | 8 自动＋7 手动状态 × 3 冠脉优势型 × 14 搏；指定电活动、时序、血流、张力及反馈输出 | 630 搏的联合摘要均为 `862a153e06257843a373a268e8567f8222f8ca32e3b20f3bffb10430592e87d6`；不是所有可能状态或图像等同性证明。 |
| 原数值内核 | V8 同步与 Worker 入口、数组与每搏量闭合 | 288/288 搏可比较，所查 LV EDV−ESV−SV 最大绝对差约 3.7×10⁻¹³ mL；数值闭合不等于医学准确。 |
| 药代与受体 | 恒速解析推进分步一致、平台与消退、占有守恒、竞争及闭环/手动方向性对照 | 4,460 项数值等式检查通过，另通过方向性断言；不验证人体药效大小。 |
| 带药压力测试 | 每种药、三种归一化暴露、15 组自动/手动状态，各 12 搏 | 3,240 搏所查指标均为有限数；其中 **372 搏被标为外推**，不能按正常范围解读。 |
| 真实页面入口 | Windows 无头 Edge，离线 `file://`；六模块、36 个超声预设入口、A4 图像、双语与键盘、药理操作 | 测试的是软件行为；不是逐个切面的医学验收。药理面板 10 个仿真宽度 360–1920 CSS 像素；不是实体手机或跨浏览器性能测量。 |

运行和复查请见 [发行验证](VALIDATION_V2.md)。本版**不主张相对 V1.2 提速**，也未检验实体 iOS/Android、Safari、所有视角或所有可能的药物组合。没有拟合个人药代参数、局部组织浓度、代谢物、脱敏、毒性、异常节律、低暴露阿托品短暂减速或药物直接结合离子通道。血管口径、血细胞动画和定位环是示意；电生理、超声和心音是同一合成教学模型的输出，不是额外的独立临床证据。[模型自带的双语实验图谱和资料入口](../src/layout/atlas-guide.html)

<a name="english"></a>

## 1. What V2 explains

If an agent stimulates the heart but also raises arterial pressure, which way does the heart rate move? V2 separates the question into **effect-site concentration → net receptor activation → direct organ response and next-beat reflex**. The user can retain or fix autonomic inputs in the same normal-sinus-rhythm model. Pressure and heart-rate traces are not prescribed outputs.

Open the bottom injector button or **Response → Drugs**. This is an experiment that shares the clock with the existing six modules, not a seventh imaging mode. Pause, change posture or switch views without losing the intervention. Selecting an agent or moving the slider previews it; an injection or a pump action changes the input. See the [V1 technical report](TECHNICAL_REPORT.en.md) for the eight-compartment circulation, valve flows and electrophysiology, and the [V1.2 supplement](TECHNICAL_REPORT_V1.2.md#english) for rendering policy.

**Scope and units.** This is a normal-adult physiology teaching model with no patient input. U is an arbitrary model quantity and L* a standardized volume. U/L* cannot be converted to mg, a body-weight dose or a clinical plasma concentration. Outputs in bpm, mmHg or mL are synthetic, not measurements. Do not use this model to select or administer drugs, diagnose, or treat anyone.

## 2. Input to concentration: an exact update, not frame integration

Each agent stores fast component `F`, slow component `S`, effect-site concentration `Ce` and pump rate. Central concentration is `Cp = F + S`. For normalized input `u` per simulated second, fast intercept fraction `f`, and `ka, kb, ke` given by `ln(2) / half-time`:

```text
dF/dt = f·u − ka·F        dS/dt = (1−f)·u − kb·S
dCe/dt = ke·(Cp − Ce)     Cp = F + S
```

Interventions take effect at P onset; a beat in progress is completed rather than rewritten. A normalized bolus D adds fD and (1−f)D to F and S, with no instantaneous jump in Ce. Between events the model uses the analytical constant-input solution; zero pump rate allows residual exposure to clear. At constant infusion, `Cp∞ = Ce∞ = f·u/ka + (1−f)·u/kb`. The concentration trace is sampled within the beat; receptor state and circulation update once per beat. Playback speed does not alter the simulated time constants. A solid trace is simulated history; a dashed trace is a preview or prediction at unchanged input, not a measurement.

These are source parameters, not measured human half-lives or affinities. Fast/slow/effect half-times are simulated seconds. Relative K columns follow β₁, α₁, β₂, M₂. “·” is an omitted target: a code value of zero means **not modeled**, not zero affinity constant. Only the pathways listed below are represented.

| Agent | Modeled action | Fast / slow / effect | Fast fraction f | Relative K (β₁ / α₁ / β₂ / M₂) |
|---|---|---:|---:|---|
| Epinephrine (EPI) | β₁, α₁, β₂ agonist | 19 / 180 / 8 | 0.40 | 0.64 / 1.42 / 0.145 / · |
| Norepinephrine (NE) | β₁, α₁ agonist | 16 / 144 / 6 | 0.32 | 2.75 / 0.92 / · / · |
| Isoproterenol (ISO) | β₁, β₂ agonist | 14 / 108 / 5 | 0.34 | 0.39 / · / 0.26 / · |
| Phenylephrine (PE) | α₁ agonist | 32 / 300 / 9 | 0.43 | · / 0.66 / · / · |
| Atropine (ATR) | Competitive cardiac M₂ antagonist | 205 / 10,800 / 33 | 0.78 | · / · / · / 0.18 |
| Propranolol (PRO) | Competitive β₁, β₂ antagonist | 420 / 12,600 / 47 | 0.80 | 0.19 / · / 0.22 / · |

A run supports at most one agonist and one antagonist. Repeat a selected agent, stop a pump, or inspect each component separately. Stopping the pump sets future input to zero; it does not erase the current concentration. **Clear drugs** removes the agents while preserving the current circulation; **Restore defaults** resets the experiment. [Kinetics and receptors](../src/physiology/pharmacology.js) · [Input events, plots and controls](../src/layout/pharmacology.js)

## 3. Occupancy is not activation; neural drive is not the organ response

For each site, let b be drug-free activation at the current sympathetic/vagal input. Endogenous weight is `w₀=b/(1−b)`; external agent i has weight `wᵢ=Ceᵢ/Kᵢ` (zero for an omitted target). With `Z=1+w₀+Σwᵢ`, free fraction is 1/Z and the respective occupied fractions are w₀/Z and wᵢ/Z. Total activation A sums the endogenous and agonist fractions; antagonist efficacy is zero. **Net activation A−b compares with no drug at the same neural drive**. It is neither an individual drug’s occupancy nor a change from the start of the experiment.

Net β₁ and M₂ signals adjust the effective input to the sinus node, AV node and myocardium; raw sympathetic and vagal drive remain available separately. The peripheral resistance multiplier is `clamp(1 + 1.15·Δα₁ − 0.55·Δβ₂, 0.54, 1.90)` and venous recruitment is shifted by `110·Δα₁` (internal scale). These are teaching gains, not patient parameters. The circulation then solves each beat from pressures and flows. Model mean arterial pressure (MAP) and filling feed the reflex calculation for the following beat. The background Worker and main thread use the same pharmacology functions. A revision number prevents a beat prepared before an intervention from being applied afterward. [Beat coupling](../src/physiology/solve-next-beat.js) · [Worker prefetch](../src/core/prefetch-beat.js)

For a reproducible example, the test’s terminal resting beat without respiratory coupling gives **80 bpm and MAP 94.43** with no drug. At normalized NE plateau 1, the automatic run gives **73 bpm and 111.64** and the fixed manual-input run **93 bpm and 141.23**. The program flags the latter as **outside the example range**. This illustrates opposing directions, not a credible magnitude for an individual. [Scenario matrix](../tests/rx_matrix.js) · [Directional assertions](../tests/rx_validation.js)

## 4. Make the comparison interpretable

- **Live Δ** is relative to the beat before the first intervention. Respiration, posture, activity and reflexes can all contribute; it does not isolate the drug effect.
- **Matched-state A/B:** In the comparison dialog keep posture fixed and compare no drug vs current infusion, or agonist alone vs agonist plus blocker. Each arm starts independently from the same resting circulation. The result is a late time-weighted mean and B−A; the live clock and pump rates are untouched. Transient Valsalva is not a steady-state arm. Agents without a running infusion are compared after washout.
- **A PK plateau is not circulatory convergence.** Equilibrate/Wash out applies the analytical long-time limit at the current pump rates and begins another observation window. It does not claim to have played the intervening long interval beat by beat. Comparison runs last at least 30 and at most 100 simulated seconds; unsettled or out-of-range results are not reported as stable means.
- **Circulatory stability:** Compare three consecutive, nonoverlapping blocks: six seconds per block without breathing, two full breaths per block with breathing, or one at ≤9 breaths/min. The maximum ranges of the three block means for HR, MAP and SV are 2 bpm, 2 mmHg and 2 mL; for CO, SVR and CVP they are 0.18 L/min, 0.45 WU and 0.45 mmHg. These are numerical display criteria, not clinical limits. [Comparator and time weighting](../src/charts/reference-and-steady-state.js)

## 5. Release identity and evidence

The standalone V2 HTML is **5,415,362 bytes**, SHA-256 `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7`. The V1.2 baseline is `d9b965b578dbb14933195647453e3268724c7a624cbc217a8ba10a589867852f`. The manifest uses 73 distinct runtime fragments and the worker kernel is assembled from shared source. Frozen artifacts, their digests and their version-scoped reports are retained. [Checksums](../release.sha256) · [Build instructions](../README.en.md#rebuild-from-source)

| Check | What was compared | Result and limit |
|---|---|---|
| Build and parse | Manifest rebuild, main scripts and embedded Worker | Byte-for-byte match to the root V2 file; historical files also match their own digests. |
| Unmedicated regression | Eight automatic plus seven manual states × three coronary dominance settings × 14 beats; selected electrical, timing, flow, tension and feedback outputs | Both 630-beat sequences hash to `862a153e06257843a373a268e8567f8222f8ca32e3b20f3bffb10430592e87d6`. Not an all-state or image-equivalence proof. |
| Existing kernel | V8 synchronous vs Worker entry, arrays and stroke-volume closure | 288/288 comparable beats; maximum absolute LV EDV−ESV−SV discrepancy ≈3.7×10⁻¹³ mL. Numerical closure is not medical validation. |
| Kinetics and binding | Split-step equality at constant input, plateaus, washout, occupancy conservation and closed-loop/manual directionality | 4,460 numerical equality checks plus separate directional assertions passed. Human effect magnitude is not tested. |
| Medicated stress | Six agents, three normalized exposures, 15 automatic/manual states, 12 beats each | Selected fields were finite in 3,240 beats; **372 were flagged outside the modeled example range**. Finite is not the same as in-range or valid in people. |
| Actual page entry | Offline `file://` in headless Windows Edge; six modes, 36 preset entries, A4 imaging, bilingual/keyboard and drug workflows | Functional checks, not a medical review of every plane. Drug panel layout: 10 emulated widths from 360 to 1920 CSS pixels. Not a real-phone or cross-browser benchmark. |

See [release verification](VALIDATION_V2.md#english) for commands. This release **claims no speedup over V1.2**. Physical iOS/Android devices, Safari, all camera angles and every possible drug combination were not tested. The model does not fit individual pharmacokinetics, local tissue concentrations, metabolites, desensitization, toxicity, arrhythmia, transient low-exposure atropine slowing or direct channel binding. Vessel caliber, blood-cell motion and localization rings are schematic. Electrical traces, ultrasound and heart sounds are outputs of the same synthetic model, not independent clinical evidence. [In-app bilingual atlas and linked references](../src/layout/atlas-guide.html)
