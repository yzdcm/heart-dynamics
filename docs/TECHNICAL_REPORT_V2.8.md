# 心脏动力学 V2.8 技术报告 / Heart Dynamics V2.8 technical report

**比较基线 / Comparison baseline:** [正式 V2.7 / V2.7 release](https://github.com/yzdcm/heart-dynamics/releases/tag/v2.7) · [V2.8 更新说明 / Release notes](RELEASE_NOTES_V2.8.md) · [完整版本历史 / Changelog](../CHANGELOG.md)

**问题与范围。** 两个心脏每搏量不同，是因为体型、发育阶段、心脏反应，还是因为给的药物暴露并不相同？V2.8 在既有七个健康示例、闭环循环和两室药代的基础上，把这些比较条件分开。它没有建立人口分布、诊断阈值或个体给药模型。下表是计算快照，后文引用的人体研究另列；两者不是同一类数据。

**Question and scope.** If two hearts eject different amounts per beat, is the difference due to size, maturation, cardiac response or unequal drug exposure? V2.8 separates these comparison conditions within the existing seven presets, closed circulation and two-compartment PK model. It does not model population distributions, diagnostic thresholds or individual dosing. The table below contains computed snapshots; human observations are identified separately.

## 1. 可复核的静息截面 / Reproducible resting snapshots

条件：仰卧静息、无药、呼吸扰动关、心包与室间隔耦合开（机械模式 3）、相对冠脉模式。主动脉压是求解器产生的中心压力，不是袖带臂压；表中呼吸频率是预设值，关闭的是逐搏扰动。页面默认开启呼吸联动，所以刚打开时读数不必和表完全相同。

Conditions: supine rest, no drug, respiratory modulation off, coupled pericardial/septal mechanics (mode 3), relative coronary mode. Aortic pressure comes from the central model compartment, not a brachial cuff. Respiratory rate is the preset setting even with the modulation disabled. Respiratory coupling is on by default in the app, so the first live reading can differ.

| 教学主体 / Subject | cm / kg | BSA m² | HR / RR min⁻¹ | PR / QRS ms | Ao systolic/diastolic mmHg | LVEDV / SV mL | CO L/min | CI L/min/m² |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 参考成人 / Reference | 170 / 65 | 1.75 | 80 / 14 | 161.1 / 87.5 | 120.2 / 71.4 | 128.5 / 75.1 | 6.01 | 3.43 |
| 老年久坐 / Older sedentary | 170 / 65 | 1.75 | 80 / 14 | 161.1 / 87.5 | 115.9 / 68.9 | 123.9 / 72.4 | 5.79 | 3.31 |
| 老年长期耐力训练 / Older lifelong endurance | 170 / 65 | 1.75 | 80 / 14 | 161.1 / 87.5 | 120.2 / 71.4 | 128.5 / 75.1 | 6.01 | 3.43 |
| 10 岁 / Age 10 | 142 / 34 | 1.16 | 84 / 18 | 136.6 / 82.3 | 99.2 / 62.8 | 81.1 / 47.2 | 3.96 | 3.42 |
| 15 岁 / Age 15 | 165 / 53 | 1.56 | 73 / 14 | 147.6 / 86.9 | 106.6 / 63.9 | 115.6 / 69.9 | 5.10 | 3.27 |
| 较小成人 / Smaller adult | 160 / 52 | 1.52 | 80 / 14 | 161.1 / 87.5 | 120.2 / 71.4 | 111.5 / 65.2 | 5.22 | 3.43 |
| 高大成人 / Taller adult | 185 / 80 | 2.03 | 80 / 14 | 161.1 / 87.5 | 120.2 / 71.4 | 148.7 / 87.0 | 6.96 | 3.43 |

SV = 左室每搏量 / LV stroke volume；LVEDV = 左室舒张末期容积 / LV end-diastolic volume；CO = 心排血量 / cardiac output；CI = 心指数 / cardiac index。数值取自 V2.8 原始构建的静息回归；是离散设置下的近似读数，非预期人群均值。 / Values are rounded results from the input V2.8 resting fixture, not expected population means.

## 2. 体型、量尺与指数 / Body size, framing and indexing

设预设身高为 H（cm）、体重为 M（kg）；参考成人 170 cm、65 kg，BSA₀ ≈ 1.752 m²。区分**体表面积比** k 与后文的**体重比** w。已有的循环缩放和超声长度规则没有在本版重新发明：

Let H be preset stature in centimetres and M preset mass in kilograms. The reference adult is 170 cm and 65 kg, BSA₀ ≈ 1.752 m². The **surface-area ratio** k is not the **mass ratio** w used for PK. The following circulation and echo scaling rules predate V2.8:

| 量 / Quantity | 规则 / Rule |
|---|---|
| 体表面积与长度因子 / Surface area and geometric length factor | BSA = √(H × M / 3600); k = BSA / BSA₀; s = ∛k |
| 容积、流量、压力 / Volume, flow and pressure | V = k V₀; Q = k Q₀; P = p P₀; p = 1 for the adult size examples, 0.84 at age 10, 0.92 at age 15 |
| 阻力、顺应性 / Resistance and compliance | R = (p/k) R₀; C = (k/p) C₀, before any age-specific reservoir multiplier |
| 超声几何 / Echo geometry | Length × s; area × s²; nominal LVOT diameter = round(22s) mm |
| 指数 / Indexed outputs | CI = CO / BSA; SVI = SV / BSA |

压力规则描述的是基础尺度；发育期的时序、储器和搏间反馈会重新决定整条压力波形，不能把 V2.8 儿童读数由成人 SBP/DBP 直接乘 p 得出。V2.8 将同一 s 用于三维心脏的共同父节点，并提供两种观察方式：同距离保留相对大小，或每个主体各自适配。超声已有厘米换算，不再从三维父节点重复乘 s。它展示相似形状，不是患者的心脏重建。儿童的多中心 [CMR 数据](https://pubmed.ncbi.nlm.nih.gov/31280290/)与[结构尺寸研究](https://pubmed.ncbi.nlm.nih.gov/10476831/)支持按体型解读的必要性，并未为这里所有结构验证一种统一几何律。

The pressure rule is a base scale. Pediatric timing, the reservoir and beat-to-beat feedback determine the resulting waveform; multiplying adult systolic/diastolic pressures by p does not reproduce the final pediatric pressures. V2.8 uses the same s on the shared 3D heart group and offers common-distance or subject-fitted framing. Echo already converts to centimetres and must not inherit a second factor. The geometry is schematic, not a patient reconstruction. Pediatric [multicentre CMR](https://pubmed.ncbi.nlm.nih.gov/31280290/) and [cardiac structure measurements](https://pubmed.ncbi.nlm.nih.gov/10476831/) motivate body-size-aware interpretation, not a single validated shape law for every structure.

**编辑分母 ≠ 改变主体。** 「测量」页手填 H、M 只改该页指数。实验主体保持预设体重，A/B 分别用自己预设的 BSA。较小/高大成人在相同无药静息设置下 CO 为 5.22/6.96 L/min，但 CI 均约 3.43；这是对规则的内部核对，不是两组人群的临床等效性。切换到不同体型会重置试验和药物；同体型的参考/老年对照可以隔离单项机制。

**Changing the denominator is not changing the subject.** Height and weight edits in Measurements affect that page’s indices only. The experimental subject keeps its preset mass; each A/B denominator comes from its own preset. Smaller/taller adult CO is 5.22/6.96 L/min at matched drug-free rest, but both CI values are about 3.43. This checks the scaling rule; it does not establish clinical equivalence. A switch to a different-size subject restarts the experiment and clears drug state. The matched-size reference/older settings allow a mechanism to be isolated.

## 3. 发育、老年与第三心音 / Development, aging and S₃

### 3.1 年龄作用在计算中，不在绘图末端 / Development enters the solver, not the plotting scale

10 岁和 15 岁原有 H、M、静息 HR/RR 和 p 保持不变。V2.8 只对下表的传导段与主动脉储器另给参数；心电与机械事件仍共用本搏时钟，保留右房先激动、左室略早于右室的顺序。

Preset H, M, resting HR/RR and pressure scale p are unchanged at ages 10 and 15. V2.8 adds developmental settings for the conduction segments and aortic reservoir below. Electrical and mechanical events share the beat clock; the right atrium activates first, and the left ventricle still precedes the right slightly.

| 教学参数 / Illustrative parameter | 10 岁 / Age 10 | 15 岁 / Age 15 |
|---|---:|---:|
| 右房起始至左房起始 / RA-to-LA onset | 23 ms | 25 ms |
| 到达房室结入口，相对成人公式 / Arrival at AV node vs adult rule | −5 ms | −3 ms |
| 结内延迟 / AV nodal delay offset | −14 ms | −10 ms |
| 希氏束至心室起始 / His-to-ventricle offset | −4 ms | −3 ms |
| QRS 时限 / QRS duration offset | −5 ms | −1 ms |
| 主动脉顺应性，叠加于体型和负荷设定 / Aortic compliance, on top of size and load settings | ×1.16 | ×1.20 |

**与 V2.7 的直接差值 / Direct comparison with V2.7.** 同预设、同模式 3、无药、关闭呼吸扰动，箭头左侧为正式 V2.7、右侧为 V2.8。 / Same preset, mode 3, no drug, respiratory modulation off; arrows run from the released V2.7 to V2.8.

| 预设 / Preset | PR (ms) | QRS (ms) | 中心主动脉压 / Central aortic pressure (mmHg) |
|---|---:|---:|---:|
| 10 岁 / Age 10 | 159.64 → 136.64 | 87.32 → 82.32 | 102.27/61.97 → 99.20/62.79 |
| 15 岁 / Age 15 | 163.64 → 147.64 | 87.94 → 86.94 | 109.79/61.80 → 106.60/63.95 |

**对照健康儿童数据，而不是把系数当实测。** [Rijnbeek 等，表 2](https://pubmed.ncbi.nlm.nih.gov/11286528/)中，8–12 岁男/女 PR 中位数 134/129 ms，QRS 85/82 ms；12–16 岁 PR 139/135 ms，QRS 91/87 ms。两个示例的 PR/QRS 位于相应男女组第 2 至 98 百分位内，但不等于逐性别拟合，也不能据此倒推出模型的房室分段时间。V2.7 较长的 PR 也可能位于健康分布中，此处不是在纠正一种疾病。

**Comparison with healthy children, not measured coefficients.** In [Rijnbeek et al., Table 2](https://pubmed.ncbi.nlm.nih.gov/11286528/), male/female median PR intervals were 134/129 ms and QRS 85/82 ms at ages 8–12; at ages 12–16, PR was 139/135 ms and QRS 91/87 ms. The two model examples fall within the corresponding sex-specific 2nd–98th percentile intervals. They were not fitted separately to either sex, and an observed surface PR interval cannot identify the model’s component delays. The longer PR intervals in V2.7 could also occur in healthy children.

[Díaz 等，表 4](https://doi.org/10.1155/2018/1469651)研究 1,038 名 5–21 岁阿根廷受试者，仰卧休息后由上臂示波信号推导中心收缩压。10 岁 P50/P75/P90 为 94.9/100.2/105.1 mmHg，15 岁为 98.7/104.5/109.9 mmHg。模型的 99.2、106.6 分别高于该来源中位数约 4.3、7.9 mmHg，处于 P50–75、P75–90 之间。导出的中心压不是袖带臂压或导管实测；这里只比较了收缩压，不能宣称舒张压、顺应性倍率或特定儿童已经验证。静息频率的年龄语境另见[学龄人群原始观察](https://pubmed.ncbi.nlm.nih.gov/16049061/)。

[Díaz et al., Table 4](https://doi.org/10.1155/2018/1469651) reports central systolic pressure derived from upper-arm oscillometry after supine rest in 1,038 Argentinian participants aged 5–21. P50/P75/P90 were 94.9/100.2/105.1 mmHg at age 10 and 98.7/104.5/109.9 at age 15. The model outputs (99.2 and 106.6) are about 4.3 and 7.9 mmHg above those medians, respectively, between P50–75 and P75–90. Estimated central systolic pressure is neither brachial cuff pressure nor an invasive aortic measurement. This comparison does not validate diastolic pressure, the compliance multipliers or an individual child. For resting rate context see the [school-age observational study](https://pubmed.ncbi.nlm.nih.gov/16049061/).

两组都是离散示例，不插值到婴幼儿、胎儿或任意年龄。没有年龄专属离子通道、导联形态、器官成熟或儿科 PK。未成年组不输出给药对照、成人定量冠脉和 S₃ 事件；这是缺少标定，不是这些生理现象不存在。

The two presets are discrete examples, not an age interpolation or a fetal/infant model. Age-specific ion-channel kinetics, lead morphologies, organ maturation and pediatric PK are not provided. Pediatric drug comparisons, adult quantitative coronary flow and the S₃ event are unavailable because these modules lack calibration, not because the corresponding phenomena are absent.


### 3.2 把充盈与增频分开 / Separating filling from chronotropy

沿用老年久坐的左室被动压力 ×1.40、老年长期耐力训练 ×1.00；[Arbab-Zadeh 等](https://pubmed.ncbi.nlm.nih.gov/15364801/)比较的是健康受试者的充盈压–容积关系，不是此模型倍率的测量。新增开关默认开启，只把两个老年示例的**正向窦房结 β 驱动**乘 0.80。设 s 为神经与受体作用合并后的窦房结输入；正向时 s′=0.8s，非正时 s′=s。基础增频项使用 s′，并和迷走项交互；不把实际心率、负向驱动、房室传导、直接心肌收缩力或受体占有率整体乘 0.80。锁定心率可隔离其他改变，自动反馈仍能间接影响多项读数。

The older sedentary and lifelong-endurance settings retain passive LV pressure multipliers of 1.40 and 1.00. [Arbab-Zadeh et al.](https://pubmed.ncbi.nlm.nih.gov/15364801/) measured filling pressure–volume relations in healthy groups, not these model multipliers. A new switch, on by default, multiplies only **positive sinus beta drive** by 0.80 in both older presets. For combined autonomic/receptor drive s, s′=0.8s when s>0 and s′=s otherwise. The rate formula uses s′ and its interaction with vagal drive; it does not multiply heart rate itself, negative drive, AV conduction, direct inotropy or occupancy by 0.80. A rate lock isolates other changes; closed-loop feedback can still alter several outputs indirectly.

同体型、手动、ISO 平台 0.5 的固定测试中，开/关修正时老年示例为 104/110 bpm，参考成人均为 110；两次受体状态相同。这不是固定的 6 bpm 年龄差。[Stratton 等](https://pubmed.ncbi.nlm.nih.gov/1638718/)在分级刺激中观察到老年组反应较弱；[White 与 Leenen](https://pubmed.ncbi.nlm.nih.gov/7955819/)发现未阻断自主神经节时组间增频可以相近，阻断后峰值增幅才见年轻 29 ± 2、老年 20 ± 3 bpm（每组 8 人）。因此 0.80 是敏感性实验选择，不是从人群数据拟合的年龄常数。模型没有据此改变肾清除或所有 β 作用。

With matched size, manual control and an ISO plateau of 0.5 in the test fixture, switching attenuation on/off gave 104/110 bpm in both older examples and 110/110 in the reference adult, at identical receptor state. This is not a fixed six-beat age effect. [Stratton et al.](https://pubmed.ncbi.nlm.nih.gov/1638718/) observed an attenuated response to graded stimulation in older men. [White and Leenen](https://pubmed.ncbi.nlm.nih.gov/7955819/) found similar rate changes without ganglionic blockade; during blockade, peak increases were 29 ± 2 bpm in younger and 20 ± 3 in older participants (eight per group). The model’s 0.80 is a sensitivity assumption, not a fitted aging constant. It is not applied to renal clearance or to all beta effects.

### 3.3 第三心音的适用主体 / Subjects eligible for S₃ teaching

V2.7 已有 S₃ 跟随充盈和默认关闭的扬声器；V2.8 改的是**谁可以出现标记、如何比较不同体型**。参考成人、较小与高大成人在满足可比较瓣膜事件和舒张期时间窗后，从二尖瓣正向流中寻找 E 峰 q 和其后减速度 d。分别按 k 归一到 q/k 与 d/k，分数 S=(q/k)(d/k)；波形中的原始峰值和斜率不改。相同的单位体表面积充盈不会仅因总流量不同而改变门槛判断。条件不足就不显示，不为老年或未成年示例推算结果。

V2.7 already offered filling-triggered S₃ and muted audio by default. V2.8 changes **which subjects are eligible and how size is compared**. For the reference, smaller and taller adult, paired valve events and diastolic time windows are required. The rule locates peak forward mitral E flow q and subsequent deceleration d, then scores S=(q/k)(d/k). Raw waveform peak and slope are unchanged. Identical indexed filling is therefore not separated solely by raw flow amplitude. No eligible event means no marker; the older and pediatric presets do not extrapolate this rule.

[Downes 等](https://pubmed.ncbi.nlm.nih.gov/1622610/)在健康年轻运动员等受试者的心音图与多普勒记录中观察到 S₃ 与早期充盈减速的时间关系；该研究没有验证本模型的门槛、归一方式或胸壁传声。标记和扬声器都不是临床听诊。

[Downes et al.](https://pubmed.ncbi.nlm.nih.gov/1622610/) related phonocardiographic S₃ to early filling deceleration in groups including healthy young athletes. It does not validate this score, its size normalization or chest-wall audibility. Neither the marker nor the speaker is a clinical auscultation measurement.

## 4. 成人药代与比较约束 / Adult pharmacokinetics and comparison conditions

### 4.1 质量决定容积，不替代体表面积 / Mass controls PK volume; BSA does not

V2.7 已有两室分布、效应室延迟及受体占有/内在效能。V2.8 不增加药物或受体；改变的是 **PK 常数与给药输入如何联系预设体型**。对五个成人预设，令 w = M / 65 kg。较小/高大成人 w=0.80/1.231；两个老年示例与参考均为 1。测量页输入不进入 w；未成年组不会套用成人异速关系。

Two-compartment distribution, effect-site delay and receptor occupancy/intrinsic efficacy already existed in V2.7. V2.8 adds neither drugs nor receptors; it changes **how PK constants and input conditions relate to preset size**. For the five adult presets let w=M/65 kg. The smaller and taller adult have w=0.80 and 1.231; both older presets and the reference have w=1. Measurement edits do not enter w, and adult allometry is not applied to the pediatric presets.

| 项目 / Quantity | 体型规则 / Size rule | 不变或含义 / Interpretation |
|---|---|---|
| 中央及外周分布容积 / Central and peripheral volumes | × w; Vc₀ = 1 L* | 绝对分布量按体型缩放，L* 是模型容积 / Absolute volume scales with mass; L* is model volume |
| 清除与室间清除 / Elimination and intercompartmental clearance | × w^0.75 | 给定输入率时平台随 CL 改变 / At a fixed input rate, plateau varies with CL |
| 快/慢两指数的半时间 / Fast and slow plasma half-times | × w^0.25 | 时间常数随 V/CL 缩放；两指数占比 f 不变 / V/CL scaling; component fraction f unchanged |
| 效应室 / Effect site | dCe/dt = ke(Cp − Ce) | ke、受体亲和力、内在效能不按体型改变 / ke, affinity and intrinsic efficacy are not size-adjusted |

对瞬时单次注入量 D、初始空室，Cp(t) = (D/Vc)[f·exp(−ka·t)+(1−f)·exp(−kb·t)]。ka=ln(2)/(ta·w^0.25)，kb=ln(2)/(tb·w^0.25)，ta、tb 为参考快慢半时间。克服直接观察误区的关键是：**ΔCp(0⁺)=D/Vc，而 Ce 不会在同一瞬间跳至新峰**。恒泵速度 R、系统达到平台后 Cp∞=Ce∞=R/CL。参数形式中 k21=f·kb+(1−f)·ka，k10=ka·kb/k21，CL=60·k10·Vc（时间常数按秒，泵速按每分钟）。U、L* 不是 mg、临床升或给药单位。

For a bolus amount D into initially empty compartments, Cp(t)=(D/Vc)[f·exp(−ka·t)+(1−f)·exp(−kb·t)], with ka=ln(2)/(ta·w^0.25) and kb=ln(2)/(tb·w^0.25); ta and tb are reference half-times. **ΔCp(0⁺)=D/Vc, but Ce does not jump to its new peak**. At equilibrium with a constant pump rate R, Cp∞=Ce∞=R/CL. In this parameterization, k21=f·kb+(1−f)·ka, k10=ka·kb/k21 and CL=60·k10·Vc (time constants in seconds, pump rates per minute). Neither U nor L* is a clinical dosing unit.

所有十二个条目都用于**同一建模假设**的敏感性实验，不是十二套有临床数据支持的体型药代。它不模拟体成分、个别药物代谢器官、年龄成熟或肝肾功能改变。[EMA 模型与仿真问答](https://www.ema.europa.eu/en/scientific-guidelines/modelling-simulation-questions-answers)说明这类外推需结合药物与人群证据，不是对本模型或所有药物的验证。

All twelve entries use **one shared sensitivity assumption**, not twelve clinically fitted size-specific PK models. There is no body-composition, organ-specific metabolism, maturation or renal/hepatic impairment model. The [EMA modelling and simulation Q&A](https://www.ema.europa.eu/en/scientific-guidelines/modelling-simulation-questions-answers) explains why extrapolation needs drug- and population-specific evidence; it is not validation of this simulator.

### 4.2 一次注入与持续输注保持的不是同一个量 / Bolus and infusion comparisons hold different quantities fixed

- **单次注入 / Bolus.** 固定总量 D，则 ΔCp 随 Vc 变；固定期望 ΔCp，则 D=Vc·ΔCp。匹配开始时的增量并不匹配随后的 AUC 或 Ce。 / Fix amount D and ΔCp varies with Vc. Fix initial ΔCp and the required amount is Vc·ΔCp. Matching the increment does not match later AUC or Ce.
- **同平台 A/B（默认）/ Matched plateau (default).** 保留现有持续泵对应的目标平台，为每臂按本身 CL 算 R。 / Keep the active pump’s target plateau and recalculate R using each arm’s clearance.
- **同泵速 A/B / Fixed pump rate.** 将当前实际 R 不变地施于各臂，按每臂 CL 得到各自平台。不把一个主体的血药室直接移到另一个主体。 / Apply the live R to each arm and calculate its plateau using that arm’s CL; live compartment contents are not transferred.
- **独立推演 / Separate simulation.** A/B 从各自的参考态计算长期状态，不推进直播时钟。单次注入或停泵后的残余暴露在长期比较中洗脱；它不是过渡态回放。越界或未收敛的比较不得解读为一个有效结果。 / A/B starts each arm from its own reference state without advancing live time. Residual exposure from a bolus or stopped pump washes out in the long-run comparison; this is not a transient replay. An out-of-range or unsettled arm is not an interpretable result.

示例：较小和高大成人都以 NE 的 Cp∞=0.50 U/L* 为目标，需要的模型泵速约 0.171、0.236 U/min。若都保持前者泵速，平台约 0.500、0.362 U/L*。此差别来自 CL；并非在建议较高大者如何用药。所有输入上限是模型域保护，不是人用药物的安全界限。

Example: targeting NE Cp∞=0.50 U/L* requires model rates of about 0.171 U/min in the smaller adult and 0.236 in the taller adult. At the smaller adult’s rate, the plateaus are about 0.500 and 0.362 U/L*. The difference follows from CL; it is not a dosing recommendation. Input ceilings guard the model’s numeric domain, not human safety limits.


## 5. 代码、证据与已知边界 / Implementation, verification and limits

可从这些模块追踪本版行为。 / Trace the V2.8 changes through these modules:

| 模块 / Module | 对应问题 / Question |
|---|---|
| [人群与负荷 / Population and load](../src/physiology/adult-variants.js) · [搏时序 / Beat timing](../src/physiology/beat-timing.js) · [跨搏 / Next beat](../src/physiology/solve-next-beat.js) | 哪些年龄参数进了求解器？ / Which age terms actually reach the solver? |
| [三维 / 3D](../src/render/surface-materials.js) · [主体切换 / Subject controls](../src/layout/adult-variants.js) | 相同标尺和切换主体影响什么？ / What do common framing and changing subject affect? |
| [快速充盈 / Rapid filling](../src/physiology/rapid-filling.js) | 标记用的时间窗和体型归一是什么？ / Which timing windows and normalization govern S₃? |
| [药代核心 / PK core](../src/physiology/pharmacology.js) · [药理输入 / PK controls](../src/layout/pharmacology.js) · [稳态试验 / Steady runs](../src/charts/reference-and-steady-state.js) | 哪里定义了 ΔCp、平台、实际泵速和 A/B 分母？ / Where are ΔCp, plateau, delivered rate and A/B denominators defined? |

### 5.1 原始 V2.8 构建的核验 / Verification recorded for the input V2.8 build

该组结果对应 HTML SHA-256 `b24310741abaefa1d48ddbfbd7f239ff2b4cb96617546fbcb6b0eca6fe08ed63`。数值基线是正式 V2.7 单文件 `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e`。它们是同一 V2.8 开发过程的原始证据，不是两个 V2.8 版本或对任何后来修改的自动背书。

These records belong to input HTML SHA-256 `b24310741abaefa1d48ddbfbd7f239ff2b4cb96617546fbcb6b0eca6fe08ed63`. The numerical comparator is the released V2.7 HTML, `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e`. These are provenance records, not separate V2.8 releases. A successful input-build check does not automatically verify later edits.

| 核对 / Check | 实测结果及适用范围 / Result and scope |
|---|---|
| [旧成人路径与人群动态 / Adult compatibility and population dynamics](../tests/population_v28_numeric.cjs) | 参考及两组老年 × 机械 0/3 × 每支 9 个快照，共 54 个完整数值指纹在不启用新增老年 β 项时与正式 V2.7 一致；四个独立体型共 152 搏，封闭容积最大误差 8.413 × 10⁻¹² mL，每搏量账差 3.269 × 10⁻¹³ mL。 / 54 complete fingerprints (three legacy adults, modes 0/3, nine snapshots each) matched released V2.7 without the new age-dependent beta term. Across 152 dynamic beats for four independent subjects, max closed-volume residual was 8.413 × 10⁻¹² mL and SV accounting error 3.269 × 10⁻¹³ mL. |
| [主体与药代 / Subjects and PK](../tests/cohort28.cjs) | 12 项 × 5 成人＝60 个药物–主体组合；12 × 2＝24 个未成年禁用组合。另查分段推进、洗脱、泵速/平台、手动 ISO 与锁率，脚本记录 977 次数值近似检查。 / 60 adult drug–subject combinations, 24 blocked pediatric combinations; split-step continuity, washout, rate/plateau comparisons, manual ISO and rate locks; 977 numerical closeness checks. |
| [药理范围 / Input range](../tests/rx_dose_range.js) · [受体效能 / Receptor efficacy](../tests/rx_efficacy.js) | 既有回归分别运行 2,880 搏/11,100 项（刻意极端的 208 搏被标为外推），以及 416 搏/35,823 项。它们不是新增的人体观测。 / Existing regression suites recorded 2,880 beats / 11,100 checks (208 deliberate extrapolation beats flagged) and 416 beats / 35,823 checks. These are not new human observations. |
| [浏览器与 Worker / Browser and worker](../tests/browser28.py) | Windows Edge 159.0.4402.78：七个主体在抽查的时序、压力容积、心肌耦联、药理及心电输出上主线程与 Worker 一致；1366、768、390 像素视口，切换确认/取消、语言、复位与超声不重复缩放。无记录的页面异常。 / In Windows Edge 159.0.4402.78, sampled timing, haemodynamic, coupling, PK and ECG outputs agreed between main thread and worker for all seven presets. The test exercised 1366-, 768- and 390-pixel viewports, switch confirmation/cancellation, language, reset and echo scaling; no page errors were recorded in those runs. |

### 5.2 跨模块打磨：复现、修正、复测 / Cross-module review: reproduction and retest

本节把「能稳定复现的问题」和「刻意保留的生理差异」分开。这里记录各专项分支已复现/复测的结果，不将原稿或专项分支的文件指纹冒作最终集成文件。各专项计数存在重叠，不相加。

This section separates reproducible defects from deliberately retained physiological differences. These results were reproduced on the individual review branches; their artifact digests are not presented as the final integrated digest. Counts from overlapping suites must not be added.

**生理与参考态。** 独立时序参考的缓存原先未区分正向 β 增益和药物相关心率护栏：按顺序查询增益 1、0.8 可能重复显示 111/111 bpm。缓存区分这两项后，同一固定测试（与 §3.2 的 ISO 检查条件不同）返回 111/105；有/无护栏的高端对照为 180/185、低端 32/19 bpm。这里只纠正参考态复用，不把无药直播心率截在这些示例值，也不更改已匹配的 54 个成人指纹。

**Physiology and reference states.** A standalone timing-reference cache did not distinguish positive beta gain and the drug-related HR guard. Querying gain 1 then 0.8 could return 111/111 bpm. With separate cache entries the same fixture (different from the ISO protocol in §3.2) returns 111/105. Guarded/unguarded extreme references produce 180/185 and 32/19 bpm. This corrects reference reuse; it does not impose those limits on drug-free live rates or change the 54 matched legacy fingerprints.

7 个预设共 700 搏、1,123,684 个时间步、9,081,534 次单舱转移：最大单步容积误差 4.77 × 10⁻¹³ mL、最大总量漂移 1.4211 × 10⁻¹¹ mL、右室可比较前向射血窗残差 3.98 × 10⁻¹³ mL。700 搏中左室 47、右室 80 搏时间窗不可比较，保留空值而非伪造零。224 个组合覆盖 7 人群、4 种机械模式、4 个呼吸场景与两端频率；中途改变呼吸不改已提交的胸压样本。136 组 S₃ 体型配对判断一致，事件时间差 0 ms；另有 72 个儿童传导顺序及 112 个年龄开关组合。见[生理测试](../tests/v28-physiology-audit.cjs)、[机读输出](verification/V2.8-physiology-audit.json)和[专项条件](verification/V2.8-physiology-notes.md)。

Across 700 beats in seven subjects (1,123,684 time steps; 9,081,534 per-compartment transitions), maximum single-step volume error was 4.77 × 10⁻¹³ mL, total drift 1.4211 × 10⁻¹¹ mL and net RV forward-ejection accounting error 3.98 × 10⁻¹³ mL for comparable windows. Of 700 beats, 47 LV and 80 RV windows were not comparable and remained null, not zero. In 224 subject/mechanics/respiratory-scenario/rate-endpoint combinations, changing breathing mid-beat did not rewrite earlier thoracic-pressure samples. All 136 size-matched S₃ comparisons agreed, with zero event-time difference; 72 pediatric conduction-order and 112 age-switch combinations were also checked. See the [physiology test](../tests/v28-physiology-audit.cjs), [machine-readable output](verification/V2.8-physiology-audit.json) and [test conditions](verification/V2.8-physiology-notes.md).

**药理与 A/B。** 对于较小成人，超过模型浓度上限的总量曾被禁止注入，但仍显示一条可查询的预测浓度曲线。现在无效假设不再生成预测或数值，已施加给药的模拟轨迹保留。两臂分别按自己的容积、清除率与约束判定，越界或进入教学外推区时只标对应臂/药；儿童不可计算与成人超界可以同时说明。持续泵与一项已停泵/单次药并存时，A/B 明示后者在平台洗脱。差值先按未经四舍五入的 B−A 算，再格式化。

**PK and A/B.** For a smaller adult, a bolus above the model concentration ceiling could be blocked for delivery while still showing a readable projected curve. An invalid hypothetical input no longer generates a projection or value; previously delivered simulated exposure remains visible. Each arm is evaluated against its own volume, clearance and bounds; an extension warning or invalid arm identifies the subject/drug, independently of any pediatric prohibition in the other arm. If a live pump coexists with a stopped or bolus-only agent, the latter is explicitly shown as washing out. Differences are calculated from unrounded B−A before formatting.

例如，以 80 kg 成人 NE 目标 4.00 U/L* 的泵速固定给 52 kg 成人，其平台为 5.52554 U/L*，界面显示 5.53，仅该臂标扩展；这与超过硬上限而没有结果不同。数值脚本覆盖 300 个有向人群–药物组合、24 个未成年禁用、160 个合法双药–成人组合、2,560 个受体检查、11,200 次数值比对，最大相对误差 1.18 × 10⁻¹³。与正式 V2.7 比，672 个中等教学输入的参考成人搏关键输出及完整末状态一致；另查 1,152 搏端点/神经/锁率组合。前者为 12 药 × 4 背景 × 14 搏，后者为 12 × 6 × 2 剂量端点 × 8 搏，来自[跨版本药理边界回归](../tests/rx_boundary_regression.cjs)，不是 1,824 名受试者。真实 Edge 在下一 P 波前最后一个可表示的相位给药：先前漏提交已走完的搏，修后先提交该搏的 0.75 秒、保持历史，再记录给药。15 项 A/B 指标的差值均与未舍入的 B−A 一致。见[数值](../tests/v28_pk_invariants.cjs)、[实际页面](../tests/v28_pk_arm_ui.cjs)、[完整药理核验条件](verification/v2.8/PK_AB.md)与[机读结果](verification/v2.8/pk-ab-results.json)。

For example, fixing the 80 kg adult’s rate at an NE target of 4.00 U/L* gives the 52 kg adult a plateau of 5.52554 U/L* (displayed as 5.53); only that arm is flagged as an extension. A hard ceiling instead yields no result for that arm. Numerical coverage includes 300 directed subject–drug transfers, 24 pediatric exclusions, 160 valid adult drug-pair combinations, 2,560 receptor checks and 11,200 numerical comparisons (max relative error 1.18 × 10⁻¹³). On 672 reference-adult beats with moderate inputs, key outputs and full end states matched released V2.7; another 1,152 beats covered input and autonomic extremes and rate locks. These are 12 drugs × 4 backgrounds × 14 beats, and 12 × 6 × 2 input endpoints × 8 beats, in the [cross-version boundary regression](../tests/rx_boundary_regression.cjs), not 1,824 human subjects. A real Edge test delivered a dose at the last representable phase before the next P wave: the completed beat had been skipped; the fix commits the 0.75 s beat and its history before dosing. All 15 A/B metric differences now agreed with unrounded B−A. See the [numerical](../tests/v28_pk_invariants.cjs) and [actual-page](../tests/v28_pk_arm_ui.cjs) tests, [full PK protocol](verification/v2.8/PK_AB.md) and [machine-readable results](verification/v2.8/pk-ab-results.json).

**测量与心超视窗。** 修复跨体型后把上一人的超声镜头尺寸带进新主体的问题，保留普通调深和自由扫查的取景。以 26 cm、成人切儿童为例，1366 × 864 的 Edge/RTX 3060 中，四腔扇缘归一化纵坐标绝对值从 1.299 降到 0.958（视窗边缘为 1）；主动脉短轴从 1.111 降到 0.832，乳头肌短轴横向从 1.172 降到 0.971。心超三维定位层不重复乘体型系数。关闭统一标尺后标签同步恢复各自适配；同频参考不会把儿童误称成人，图谱也不把成人参考面积写成人人通用。

**Measurements and echo framing.** Switching body size no longer carries the former subject’s echo-camera fit into the new one. Ordinary depth changes and free scanning do not force a reframe. At 26 cm after switching from adult to child on Edge/RTX 3060 at 1366 × 864, the absolute normalized edge coordinate in the four-chamber view changed from 1.299 to 0.958 (viewport boundary 1); aortic short-axis changed from 1.111 to 0.832 and transverse papillary short-axis from 1.172 to 0.971. The echo locator does not apply the body-size factor twice. Turning off common scale updates the framing label; the same-rate reference and atlas text no longer describe adult values as universal.

实操将较小成人的测量体重 52→53 kg，使该页 BSA 1.520→1.535 m²；实验 PK 质量比仍为 0.80，厘米换算、面积、HR、CO 不变。带药换人两次取消保留现场，确认才将新儿童重置为无药静息。只切老年 β 偏好时，非老年主体不再丢失稳态追踪和区间回放。六个模块 × 三种宽度 × 中英文共 36/36 次导航通过；六模块 × 两语言的 12/12 次实验检查保留动作电位、膜电流和兴奋–收缩耦联的独立读数；三宽度下均走完八步引导。PW 的二维取样与三维点位换算误差约 2 × 10⁻¹⁵ cm，实际点击回投约 1.02 像素。这是坐标一致性，不是实际超声空间分辨率。见[交互回归](../tests/v28_ui_regression.cjs)、[双语记录](verification/v2.8/UI.zh-en.md)与[原始读数](verification/v2.8/ui-result.json)。

In a real interaction, editing the smaller adult’s measurement mass from 52 to 53 kg changed that page’s BSA from 1.520 to 1.535 m². Experimental PK mass ratio stayed 0.80; centimetre conversion, area, HR and CO did not change. Cancelling the drug-exposed switch twice preserved the session; only confirmation restarted the new pediatric subject at drug-free rest. Changing only the older-adult beta preference no longer discards a non-older subject’s steady-state tracking or loop preview. Navigation passed 36/36 cases (six modules, three widths, two languages); 12/12 module/language experiments kept the action-potential, membrane-current and E–C readouts distinct. The full eight-step tour worked at all three widths. Mapping a 2D PW sample to its 3D location differed by about 2 × 10⁻¹⁵ cm; an actual pointer click reprojected to within about 1.02 pixels. This is coordinate consistency, not the spatial resolution of a physical ultrasound system. See the [UI regression](../tests/v28_ui_regression.cjs), [bilingual record](verification/v2.8/UI.zh-en.md) and [raw readings](verification/v2.8/ui-result.json).

**离线运行、声音与观测。** 原始 V2.8 的谱线、采样和线程调度由独立用例重核：7 个主体及给药状态下实际创建 Blob Worker，18 次接纳、对比 19,042,136 字节，与相同输入的主线程输出一致；另模拟过时任务、仅签名改变及能力不足时的回退。默认成人中性参考与 V2.7 都在 30 个循环后达到相同残差 0.00013991162416004954。固定主体、第 4 搏、相同相位下，无声窗时 PW、求解器流量 Q、CW、TDI、M 的指纹相同。给定心尖四腔视角和遮挡模式，384 条声束中 309 条可通、75 条遮挡；这不是总体声窗可视率。

**Offline runtime, sounds and observations.** Separate checks exercised original V2.8 sampling and scheduling. Real offline Blob Workers on seven presets and drug-exposed states matched main-thread results across 18 accepted results (19,042,136 bytes compared). Stale jobs, signature-only changes and capability fallbacks were also exercised. The default neutral adult converged in 30 cycles in both releases at residual 0.00013991162416004954. With subject, fourth beat and phase fixed and the acoustic window off, PW, solver flow Q, CW, TDI and M-mode fingerprints matched. In one specified apical four-chamber view with masking, 309/384 beam rays were unobstructed and 75 blocked; this is not an overall visibility rate.

S₃ 输入音样未更换；420 对事件一致。额外静音时钟回归覆盖 672 搏、13,440 个关瓣事件及 207,495 个心音图抽样点。这是事件时序和绘图/调度测试，不是临床录音或听感评测。[运行协议 / Runtime protocol](verification/v2.8/RUNTIME_PROTOCOL.md) · [Worker 测试 / Worker checks](../tests/v28_runtime_worker.cjs)。

The S₃ source sample did not change; 420 event pairs matched. Additional silent-clock checks covered 672 beats, 13,440 valve-closure events and 207,495 PCG samples. These are timing, plotting and scheduling checks, not clinical recordings or listening tests. See the [runtime protocol](verification/v2.8/RUNTIME_PROTOCOL.md) and [worker checks](../tests/v28_runtime_worker.cjs).

### 5.3 集成件的身份 / Identity of the integrated build

| 对照物 / Artifact identity | 大小 / Size | HTML SHA-256 |
|---|---:|---|
| 正式 V2.7 对照 / Released V2.7 comparator | 5,672,080 B | `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e` |
| 本轮提供的 V2.8 原稿 / Input V2.8 build | 5,689,646 B | `b24310741abaefa1d48ddbfbd7f239ff2b4cb96617546fbcb6b0eca6fe08ed63` |
| 本报告的打磨后集成件 / Polished integrated V2.8 build | 5,694,395 B | `81493c5c4dc3b886481918da780eeacc8e9e0bb0d943fb57ce21bd543453ae9d` |

这是同一 V2.8 的输入与交付件追溯，不是另开版本号。打磨后体积比原稿多 4,749 B（约 0.083%）；文件大小变化不是帧率变化。整合源码的独立 Worker 摘要为 `28e4a210886ce72413a0c9b3fff0f90c2e153b1dfb364569e38acb42fb3aa371`；中性参考构造来源的摘要为 `18466d67572807c3194f72303a11d9fa562a46d7badb8e09c61eda2b7363039d`。Edge 159.0.4402.78 重新收敛，在 30 周期达到残差 0.00013991162416004954；跨正式 V2.7 逐项相同的是循环数、残差、12 维初始种子、12 维终态、45 项数学探针和两项整曲线指纹。另在本版内部，将从头周期收敛与从保存种子执行最后一个原生周期比较，1,009,192 字节数组和 547 个标量逐项一致；不是把两版所有波形直接相减。另查 19 项非中性、损坏或不支持的输入回退。这验证中性参考与当前源码配套，不是所有人群或状态的误差估计。

This table identifies input and delivered artifacts of a single V2.8, not additional release numbers. The polished HTML is 4,749 B (about 0.083%) larger than the input; file-size change is not a frame-rate measurement. The integrated worker source hashes to `28e4a210886ce72413a0c9b3fff0f90c2e153b1dfb364569e38acb42fb3aa371` and reference-construction source to `18466d67572807c3194f72303a11d9fa562a46d7badb8e09c61eda2b7363039d`. Edge 159.0.4402.78 recomputed the neutral adult in 30 cycles at residual 0.00013991162416004954; Compared directly with released V2.7, cycle count, residual, the 12-element initial seed and end state, 45 mathematical probes and two curve fingerprints matched. Separately, within final V2.8, a full native periodic solve matched a native final cycle from the stored seed across 1,009,192 array bytes and 547 scalars. This is not a direct cross-release comparison of every waveform. Nineteen non-neutral, corrupted or unsupported cases checked the fallback path. This verifies the neutral reference against this source, not numerical error for all subjects or states.

**冻结件复跑 / Reruns against the frozen HTML.** `tests/check_release.py --syntax-check` 核对 87 个运行时源文件、清单及缓存，5,694,395 B 单文件可逐字节重建。用实际冻结 HTML 打开较小成人 ISO 的模拟泵，A 保持较小成人、B 选老年久坐：按目标平台匹配，切换老年 β 开→关→开，B 心率 109.5→115.2→109.5 bpm；按同泵速，B 为 107.0→112.3→107.0。A 始终 116.0 bpm，直播暴露、稳态追踪及历史不变，未记录页面异常。记录见[最终 UI 交叉试验](verification/v2.8/UI.zh-en.md)。这是模型内的选择性与状态隔离，不是人体药效。

The release checker verified 87 runtime source files, manifest and cache, then rebuilt the 5,694,395-byte file byte for byte with syntax checks. In the frozen HTML, a simulated ISO pump ran in the smaller adult; A remained that adult and B was older sedentary. With older beta attenuation on→off→on, B heart rate was 109.5→115.2→109.5 bpm at matched plasma plateau and 107.0→112.3→107.0 at the same pump rate. A stayed at 116.0 bpm; live exposure, steady tracking and history did not change, and no page errors were recorded. See the [final UI cross-check](verification/v2.8/UI.zh-en.md). This tests selectivity and state isolation within the model, not a human drug effect.

| 冻结件专项 / Frozen-file checks | 结果及证据 / Result and evidence |
|---|---|
| 生理 / Physiology | Windows Node v24.22.3 直接读取打包后的求解器、主线程参考态；7 主体/700 搏逐舱账本重现 §5.2 的误差量级，136 组 S₃ 判定与时刻一致。双室/定量冠脉 216 搏，冠脉优势型切换 2,148 搏，心率及压力负荷 1,522 搏；这四项实际执行的数值门全部通过。 / On Windows Node v24.22.3 the packed solver and reference logic reproduced the seven-subject/700-beat ledger and 136 matched S₃ cases. The other three gates covered 216 biventricular/coronary beats, 2,148 dominance-transition beats and 1,522 rate/load beats. All four executed gates passed. [完整条件与四份原始结果 / Protocol and four raw records](verification/V2.8-physiology-final-report.md). |
| 药理 / PK | 300 个有向体型–药物对照、160 个合法双药–成人组合、11,200 次数值比对（最大相对误差 1.1785 × 10⁻¹³ 以内）。5 个成人锁 90 bpm 均保留药物占有，13 个接受/拒绝数值夹具通过；中/英文真实 Edge 的 A/B 全部 15 格差值与给药时钟通过，无页面异常。 / 300 directed size/drug contrasts, 160 adult drug-pair combinations, 11,200 numerical comparisons (max relative error ≤1.1785 × 10⁻¹³); 5 locked-rate adult cases retained occupancy at 90 bpm and 13 acceptance/rejection fixtures passed. In English and Chinese on real Edge, all 15 A/B differences and the dose-boundary clock passed, with no page errors. [最终 JSON / Frozen-file JSON](verification/v2.8/pk-ab-final-integrated.json). |
| 离线运行时 / Offline runtime | Windows 离线测试环境（浏览器用 Edge 159.0.4402.78）对最终文件执行 11 个归档脚本，均通过；需要跨版对照的项目使用正式 V2.7。七主体等状态中实际接纳 18 个 Worker 结果，19,042,136 字节数值数组与主线程无差；另有自然播放验收 4 搏。两次不等帧间隔均累计 5.176 模拟秒，儿童站立跨 8 搏、老年运动加输注跨 9 搏，与独立绝对时钟的最大相位差 <1.2 × 10⁻¹² ms；EC、药代及心室终态相同。预设无声窗五类谱/流量指纹跨版一致，声窗开启后缺失回声不填零。十项既有监测均可访问，膜电流不与 E–C 合并。 / Eleven archived scripts passed against frozen V2.8 in the offline Windows test environment (Edge 159.0.4402.78 for browser checks), using released V2.7 wherever a cross-version comparison was specified. The product scheduler accepted 18 worker results matching 19,042,136 numeric array bytes on the main thread; a separate natural-playback case accepted four beats. Irregular-frame runs each accumulated 5.176 simulated seconds: 8 beats for a standing child and 9 for an exercising older adult with a pump, within 1.2 × 10⁻¹² ms of an independent phase clock, with matching final ventricular, EC and PK states. Five unmasked echo/flow fingerprints matched between releases; missing masked returns remained missing. All ten monitors remained accessible, with membrane currents separate from E–C. [运行结果 / Runtime results](verification/v2.8/RUNTIME_RESULTS.md) · [机读记录 / JSON](verification/v2.8/runtime-acceptance.json) · [协议与复现 / Protocol](verification/v2.8/RUNTIME_PROTOCOL.md). |

#### 同机性能：自然播放与同轨迹复测 / Performance: natural playback versus a matched trajectory

Windows Edge 159.0.4402.78；主批在 RTX 3060 和 AMD 核显各做 4 对正式 V2.7 → 最终 V2.8 对照。下表是同一整机上的配对读数摘要（ms）；p95 是计入播放与浏览器调度的第 95 百分位帧间隔，不等同于 GPU 独占耗时。共 36 个有效新进程：主批 16、V2.8 原稿对打磨件 4、同轨迹超声 8、Worker 复测 8。各批关注的问题不同，不能将 36 当成同一个项目的重复次数。

Windows Edge 159.0.4402.78; the main comparison used four released-V2.7 versus final-V2.8 pairs each on RTX 3060 and AMD integrated graphics. The table summarizes paired measurements on the same computer (ms). Frame-interval p95 includes playback and browser scheduling; it is not an isolated GPU timer. There were 36 eligible fresh processes: 16 main, 4 input-V2.8 versus polished V2.8, 8 matched-trajectory echo and 8 worker retests. They test different questions, not 36 replications of one metric.

| 设备与指标 / Device and metric | 正式 V2.7 | 最终 V2.8 |
|---|---:|---:|
| RTX · 综合联动帧间隔 p95 / Integrated-view frame interval p95 | 16.40 | 16.35 |
| RTX · 首次切换心超 / First switch to echo | 515.95 | 513.85 |
| RTX · 自然持续心超帧间隔 p95 / Sustained natural echo frame interval p95 | 24.40 | **32.15** |
| AMD · 综合联动帧间隔 p95 / Integrated-view frame interval p95 | 16.30 | 16.35 |
| AMD · 自然持续心超帧间隔 p95 / Sustained natural echo frame interval p95 | 24.50 | 24.45 |
| AMD · 首个 Worker，主批 / First worker, main batch | 70.50 | **82.20** |

**为什么不把慢的一批删掉？** 自然播放时 RTX 心超 p95 增加 7.75 ms；这次测到的长帧值得保留。严格复测用相同器官、相机、声束及 359×261 / 924×652 光栅，4 对共 8 个独立进程，每臂 240 个回调，两版都是 6 搏、6 次频谱重建。此时 p95 为 27.95→27.65 ms（逐对差 +0.10、−6.90、+6.30、−0.40），p99 为 48.25→47.50 ms；CPU 提交 p95 为 22.50→23.15 ms。仅比 V2.8 原稿与打磨件的 RTX 两对自然播放，p95 为 24.30→27.75 ms，逐对差 0、+6.90 ms。原稿样本尤其少。不能把首批长帧归因于已知渲染路径，也不能据此保证完全没有性能差异。

**Why keep the slower first result?** Natural RTX echo p95 rose by 7.75 ms. That observed tail remains in the record. The strict retest held organ, camera, beam and both rasters (359×261 / 924×652) fixed: four pairs/eight fresh processes, 240 callbacks per arm, six beats and six spectrum rebuilds in each version. Here p95 was 27.95→27.65 ms (pairwise differences +0.10, −6.90, +6.30, −0.40), p99 was 48.25→47.50 ms and CPU submission p95 was 22.50→23.15 ms. In the smaller, two-pair natural-playback comparison of input versus polished V2.8 on RTX, p95 was 24.30→27.75 ms (pairwise 0, +6.90). The small input-build comparison cannot establish equivalence. The first-batch tail cannot be attributed to a specific rendering path, nor ruled out under other conditions.

AMD 主批首 Worker 增加 11.70 ms。另 4 对、共 48 个新 Worker 的独立复测，每进程首个为 63.90→63.80 ms，每进程内 6 个 Worker 耗时的中位汇总为 51.82→52.27 ms；未稳定重现主批信号。主批的模拟时间/墙钟时间均约 1.000，这不消除局部长帧。以上不是对 Apple 设备的测试，也不是所有硬件均无回退的证明。[完整方法、逐对读数与五份 JSON / Full protocol, paired results and five raw JSON files](verification/v2.8/PERFORMANCE.md)。

The AMD first-worker metric rose by 11.70 ms in the main batch. An independent four-pair, 48-fresh-worker retest gave 63.90→63.80 ms for the first worker in each process and 51.82→52.27 ms for the summarized within-process six-worker median; the initial signal was not stable. Simulated/wall-clock time was about 1.000 in the main runs, which does not eliminate frame-time tails. These are not Apple-device tests or evidence that every configuration is regression-free. See the [full protocol, paired results and five raw JSON files](verification/v2.8/PERFORMANCE.md).

### 5.4 如何读这些证据 / What the evidence can support

- **数值一致性与外部生理吻合是两件事。** 单步容积守恒、指纹相同、跨线程一致或界面通过，只说明相应实现和场景；不能据此给出临床准确度、诊断准确率或人群置信区间。 / Conservation, matching fingerprints, cross-thread parity and UI passes verify implementation behavior for the tested cases, not clinical accuracy, diagnostic performance or population confidence intervals.
- **一个不完全吻合的例子。** 模型 10/15 岁 LV EF 为 58.2/60.4%。[van der Ven 等 CMR 表 3](https://repub.eur.nl/pub/123062/Repub_123062_O-A.pdf#page=6)中，6–12 岁女/男 EF 中位数 [IQR] 为 65 [60–68] / 69 [65–73]%，12–18 岁为 66 [62–69] / 66 [63–71]%。两模型值都低于相应组的第一四分位。CMR cine 分割的舒张/收缩末容积，与本模型按主动脉瓣前向射血窗取的容积并非同一测量；IQR 也不是临床正常范围。不为追平一个汇总值而调低所有阻力或改写容积。 / **A mismatch worth retaining:** model LV EF at ages 10/15 is 58.2/60.4%. [CMR Table 3, van der Ven et al.](https://repub.eur.nl/pub/123062/Repub_123062_O-A.pdf#page=6) gives median [IQR] female/male values of 65 [60–68] / 69 [65–73]% at ages 6–12 and 66 [62–69] / 66 [63–71]% at ages 12–18. Both model values are below the respective first quartiles. Cine CMR end-volume segmentation differs from the model’s forward aortic ejection window. An IQR is not a clinical normal range, and a single group statistic does not justify retuning the whole circulation.
- **旧断言未通过，不算通过。** 历史 V2.5 `check_engine.py` 在 125 bpm 的不完整心搏上要求数字，而正式 V2.7 和本版都返回空值。缺失的观测不等于零；这一旧脚本不能作为 V2.8 的通过项，也不能仅凭它判定新增回归。 / **A legacy assertion is not a pass:** the old V2.5 `check_engine.py` expects a number on an incomplete 125 bpm beat; both released V2.7 and V2.8 return null there. A missing observation is not zero. That script is neither a passing V2.8 check nor evidence on its own of a new regression.
- **平台与速度。** 窄视口的桌面 Edge 不是实体 iPhone/iPad，不证明原生 Safari、Metal 或全部 GPU 的功能/帧率。不将测试次数解读为性能改善；不同硬件、场景与采样窗口不得合并比较。 / A narrow desktop Edge viewport does not establish behavior or frame rate on physical iPhone/iPad, native Safari, Metal or all GPUs. Test counts are not performance gains. Timings from unmatched hardware, workloads or windows are not interchangeable.
- **复现。** 在源码仓库根目录运行；构建需 Python 3，数值测试需 Node.js；浏览器用例另需 Python Playwright 与桌面 Edge。`心脏动力学-V2.7.html` 是兼容性测试读取的旧版文件。 / Run from the source root with Python 3, Node.js and, for browser checks, Python Playwright plus desktop Edge. On Windows, `py -3` can replace `python` / Windows 可用 `py -3` 代替 `python`。 The compatibility fixture reads `心脏动力学-V2.7.html`.

```sh
python tests/check_release.py --syntax-check
node tests/population_v28_numeric.cjs
node tests/cohort28.cjs
python tests/run_rx.py rx_dose_range.js
python tests/run_rx.py rx_efficacy.js
python tests/browser28.py
```

[返回 V2.8 使用说明 / Back to release notes](RELEASE_NOTES_V2.8.md)
