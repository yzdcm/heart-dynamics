# V2.7 健康人群预设：独立证据与实测 / Independent audit of healthy-population presets

**结论 / Decision.** 建议保留学龄儿童、青少年和两个人体尺寸对照，不把它们叫做经儿科验证的数字心脏。儿童和青少年分别有自己的基础心率、呼吸、压力与循环量。独立队列与仿真的静息数值相容；这不意味着准确预测个体、所有年龄、每种负荷或药物反应。 / Retain the school-age child, adolescent and two adult body-size examples as teaching subjects. They change actual resting hemodynamics rather than labels. Descriptive concordance with independent cohorts is not pediatric or clinical validation.

## 1. 预先约定的流程 / Prespecified procedure

- **开发锚点与复核分开 / Development vs external checks.** 欧洲多中心儿童心脏磁共振、学龄静息频率和上臂袖带数据用来选取代表性输入。另用中国儿童按体表面积 (BSA) 的磁共振数据、阿根廷静息中心动脉压和英国成人磁共振作对照，而非反向调参。独立复核阈据在运行本脚本前固定在 `criteria.json` (SHA-256 `328401df2fee90ca029aaa75f58302bb9fc7046eb341961159b6eb1aa48b4bb3`)；它不是临床标准、前瞻性注册研究或全盲试验。 / Design anchors and external comparators were distinct. Reference grids and interpretation were fixed before this independent numerical run; they were not tuned to the output.
- **运行 / Run.** 出厂双室耦合、仰卧静息、自动反射、相对冠脉、无药。先审查独立收敛的无呼吸周期参考，再开呼吸预热至少 30 s，随后采集至少 60 s 的完整心搏（呼吸时相不是手选的一次舒张/收缩）。从时间序列重算左右室容积、瓣口逐步流量积分、EF、动脉压力。CO 是累计主动脉前向血量除以累计秒数；MAP 为时间积分平均值，不是袖带近似式。 / At default biventricular coupling, compare the quiescent periodic reference with automated drug-free resting breathing after a 30-s warm-up and at least 60 s of recorded full beats. Compute LV/RV cavity extrema, actual valve-flow integrals, EF, central pressure peaks and sample-time MAP directly. CO is total forward aortic flow divided by total time.
- **场景语义 / Semantics.** 10 岁/142 cm/34 kg 和 15 岁/165 cm/53 kg 都是假想教学个体，不对应真实儿童，也不代表某个性别。前者演示正常出生后四腔结构和串联循环，不做胎儿/新生儿过渡、青春期生长轨迹或儿童特异性解剖重建。成人 160 cm/52 kg 与 185 cm/80 kg 隔离体型差异，不是女/男、不意味着不同训练、血压或药物剂量。 / The profiles are synthetic; grouping is not by sex. The child's postnatal circulation is established, but the model neither reconstructs an individual anatomy nor implies that growth has ended. The adult pair isolates size; it is not a prediction by sex.

## 2. 候选源版本独立实测 / Development-source measurements

以下全部为**模型**在呼吸开启时的多搏均值，不是人体研究数据。数值舍入仅为了阅读。 / Simulated breathing means, not participant observations. Independent raw-waveform calculation, rounded for display.

| 假想对象 / Example | HR / RR 每分 | 中央 SBP/DBP；MAP (mmHg) | LV EDV/ESV (mL) | LV SV (mL) | LVEF | CO / CI (L/min; L/min/m²) |
|---|---:|---:|---:|---:|---:|---:|
| 学龄 / Child · 10 | 84.1 / 18 | 102.0/61.9; 82.3 | 83.1 / 35.0 | 48.1 | 57.8% | 4.05 / 3.49 |
| 青少年 / Adolescent · 15 | 73.4 / 14 | 109.3/61.9; 85.8 | 117.6 / 47.2 | 70.4 | 59.8% | 5.17 / 3.31 |
| 较小成人 / Smaller adult | 80.2 / 14 | 120.0/71.5; 96.2 | 111.0 / 46.1 | 64.9 | 58.4% | 5.21 / 3.43 |
| 较高大成人 / Taller adult | 80.2 / 14 | 120.0/71.5; 96.2 | 148.1 / 61.5 | 86.6 | 58.4% | 6.95 / 3.43 |
| 原参考 / Existing adult | 80.2 / 14 | 120.0/71.5; 96.2 | 127.9 / 53.1 | 74.8 | 58.4% | 6.00 / 3.43 |

5 个参考态均收敛、逐搏双侧瓣口配对全部有效；没有非有限或负的心腔容积。逐时间步守恒误差最大 <4.4×10⁻¹⁴ mL；已建模血量合计漂移 <1.2×10⁻¹¹ mL（血管为相对未受压容积，**不是人体全血容量**）。应用读数与独立波形重算的指标各自按原单位逐项比对，最大绝对差 <3.0×10⁻¹³。呼吸窗口有限，两侧平均每搏量不强制完全相同，绝对差最大 0.104 mL/搏。 / Every periodic reference converged, and every subsequent beat retained paired valves. No invalid or negative chamber volumes. The small residuals demonstrate numerical coherence, not physiological accuracy. Respiratory sampling over a finite window allows a small difference in mean LV vs RV output.

**负对照 / Negative control.** 若只给原成人波形换上“10 岁”的标签，成人的 EDV 127.9、ESV 53.1、SV 74.8 mL 将全超出按这个儿童身表面积计算的两性各自 P95，成人中央 SBP 120.0 也超过该研究 10 岁 P95。真实候选 6 项（3 项指标 × 2 性别区间）都相容。此对照能检出“只改名字”的实现，但不证明尺寸缩放是唯一正确机制。 / As a negative control, simply relabeling the unchanged adult waveforms as “10 years” falls above both sex-specific P95s for all three CMR volume metrics and above the independently estimated age-specific P95 central SBP. The actual child passes all six volume comparisons. This discriminates real scaling from relabeling; it does not identify a unique developmental model.
## 3. 为什么相容，不是“精确复刻” / Reading the evidence

**儿童心室 / Pediatric chamber volumes.** 欧洲 3 中心健康儿童 CMR（141 人）提供年龄分组参考。所选 10/15 岁身体尺寸分别接近其 6–12 岁两性资料和 12–18 岁女孩的组中位体型；个体并非中位数组合。独立对照采用中国 191 名 4–18 岁健康儿童 3T CMR：以原论文 Du Bois 公式计算，两个例子的 BSA 是 1.169/1.573 m²（模型 Mosteller 是 1.158/1.559）；只在相邻的 0.1 m² 表格区间内线性近似论文百分位。两个例子的 LVEDV、LVESV 和 SV 全部位于男女**各自**的 P5–95；未拼成虚构的合并性别区间。 / Age/size matches to the European anchor are illustrative. The independent Chinese study provided sex-specific BSA strata rather than allowing us to infer one matched individual's values. Linear interpolation between adjacent published strata is our descriptive approximation, not a published percentile estimator. [van der Ven et al., tables 2–4](https://doi.org/10.1093/ehjci/jez164)；[Xu et al., tables 2–6](https://doi.org/10.1016/j.jocmr.2025.101885)。

**EF 是测量定义敏感的量 / EF depends on contouring.** 儿童示例 LVEF 低于欧洲 CMR 的分组中位数；不应为了把它抬到某个中位数硬改儿童心肌收缩性。上述独立中国研究在同批人的同一检查上，计入乳头肌/小梁为血池时，9–13 岁组两性平均 LVEF 约 61%，14–18 岁约 60–61%；若将这些组织从血池剔除，组均值约 66–68%。当前低龄示例低于第一种方法的均值约 1.3 个相应组 SD；青少年靠近第一种均值。模型的集总容积本身不等于任何一种描边，也不据此宣称具有测量等效性。 / Measured EF differs materially under two segmentation conventions applied to the same scans. The model is closer to smooth-contour measurements and lower than anatomical-contour medians; this is not grounds to invent age-specific contractile gains. [Xu et al., tables 2–3](https://doi.org/10.1016/j.jocmr.2025.101885)。

**循环与呼吸 / Flow, pressure, respiration.** 香港健康人静息仰卧 Doppler 队列的 6–11.9 与 12–17.9 岁组 CO 分别以 4.82、6.23 L/min 为中位（2.5–97.5 百分位 3.10–7.84、3.61–9.73）；模型在其内，低于混合体型年龄组中位，不能说完美复现。Doppler 使用身高估算流出道面积，不等于模型流量积分。英国在校儿童拟合呼吸中位数 10 岁 18/min、15 岁 14/min；学校到校并非严格医学筛选。 / Supine Doppler cardiac-output intervals are independent of CMR but broader by age and method. The school-based respiratory-frequency study is not a strictly disease-free, fasting, supine cohort. [Cattermole et al., table 2](https://doi.org/10.14814/phy2.13195)；[Wallis et al., table 2](https://doi.org/10.1136/adc.2004.068718)。

**上臂与主动脉不可混为一谈 / Brachial ≠ central.** AAP 资料为安静坐位上臂听诊值：10 岁、约 142 cm 的中位水平约 99–100/60–62；15 岁、约 165 cm 的女孩约 108–109/65–66 mmHg。这不是模型中央主动脉压力，也不能把两个研究的中位数相减当作校正量。独立阿根廷研究在至少 10 min 仰卧休息后，从上臂振荡法波形重建中央收缩压，并非有创导管：10/15 岁中位 94.9/98.7 mmHg，P5–95 分别 82.9–108.2/85.6–113.2。两例的仿真值比其中位数高 7.1/10.6 mmHg；尤其青少年处于该组较高一侧，不硬压回中位，**不据此保证血压模型已验证**。 / The AAP cuff medians are not aortic waveforms; the Argentine estimates are noninvasively reconstructed central systolic pressures. The synthetic subjects are toward the higher side of that cohort, especially the adolescent; sampling, body size, method and simplified afterload matter. No numerical median-matching or clinical threshold follows from this. [Flynn et al., tables 4–5](https://doi.org/10.1542/peds.2017-1904)；[Diaz et al., table 4](https://doi.org/10.1155/2018/1469651)。

**两个人体尺寸例 / Adult size pair.** 健康加拿大成人 CMR（3,206 人）支持这些身高/体重在常见成人尺寸跨度内，并不提供个体联合百分位。独立英国 CMR 全队列 804 人；取 45–54 岁 240 人的男女分别报告的预测区间对照，两例的 BSA 指数化 LVEDV、ESV、SV 和 RVEDV、ESV 都在两性各自的区间内。模拟成人未指定年龄，这仅为跨人群的参照。体型放大时 CO 变大而 CI 数值相同是模型的**受控体型缩放**，不是真人都具有恒定 CI 的人体证据。 / The body sizes are plausible examples within aggregate Canadian adult data. UK CMR intervals support a contextual check, not identification of the simulated subject's age/sex. Equal indexed output and EF are the result of an isolated mathematical scaling experiment. [Luu et al., tables 1–3](https://doi.org/10.1186/s12968-021-00819-z)；[Petersen et al., tables 1, 6–7](https://doi.org/10.1186/s12968-017-0327-9)。

## 4. 不在证据覆盖范围内 / Explicit nonclaims

- 原 V2.6 只有成人左室被动充盈压力倍率对照（既不是身体尺寸也不是在每场景复制真实老人）。保留其与心肌收缩性、年龄本身、当下运动的区别。少量健康人压力–容积研究支持方向，而非精确的教学倍率。 / Pre-existing older sedentary/endurance presets isolate a compliance contrast; the human experiment supports the direction, not a literal multiplier. [Arbab-Zadeh et al.](https://doi.org/10.1161/01.CIR.0000142863.71285.74)。
- 共同四腔拓扑、体型与压力的相似性缩放不代表儿科组织物性、选定年龄的精准形态或发育史。健康儿童冠脉近端管径与 BSA 的联系不能证明冠脉总流量、微循环阻力、冠脉储备或各支分流按同一公式变化。 / A similarity transform is not a pediatric anatomy/material model. The body-size relationship for measured coronary dimensions does not validate myocardial perfusion, branch flow or reserve. [Dallaire & Dahdah, 1,033 healthy children](https://doi.org/10.1016/j.echo.2010.10.004)。
- 本轮未验证儿童体位/运动极值、个体化超声探查距离或 Doppler 标定、12 导联心电图、儿童心肌动作电位/钙处理、S3 出现率或药代/药效。V2.6 心肌内核以成人工作心肌为基础；教学药物单位不等于年龄或体重给药。S3 不可用只能表示模板未标定，不是儿童没有生理性 S3。 / No validation of posture/exercise extremes, anatomical echo beam calibration, pediatric ECG, myocyte kinetics, S3 frequency or drug disposition. No clinical decisions or dosing are supported.

## 5. 复跑 / Reproduction

`node audit.cjs <项目检出目录> [最终单文件HTML]`。无 HTML 时读取 manifest 中的同一 worker 源文件；提供 HTML 时解析成品内的 worker，并结合该检出对应的基线/实验初始化函数。在 Node 的本地计算中独立重算波形；它不是桌面/iPhone UI 或渲染测试。保存软件证据时要保留结果中 worker/源版本、HTML 和 criteria 的哈希。 / With a built artifact, the audit extracts its packed numerical worker and uses the matching checkout's product reference/initialization helpers. See the JSON provenance; this audit is not a device or visual test.

文件 / Files: `criteria.json` (frozen external references); `audit.cjs` (independent calculator); `candidate-source-audit.json` (development-source run); `packed-audit.json` and `packed-verification.md` are only supplied after the assembled artifact is tested.