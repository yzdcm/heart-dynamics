# V2.7 健康人群实例 / Healthy population examples

## 使用 / How to use

在原有**全身状态**下拉的「切换人群」分组可直接选人群，也可在**设置 → 生理实验 → 健康人群预设**选择。体位、呼吸和运动仍是独立维度。10 岁学龄儿童、15 岁青少年、较小体型成人、高大体型成人是四例新的人群；保留参考成人及两种老年对照。

Choose **Switch population** in the existing scenario selector, or **Settings → Physiology → Healthy population preset**. Posture, breathing and exercise remain independent choices. Four new subjects complement the reference, older sedentary and older lifelong-endurance examples.

切换体型不是同一人突然变小：从新实例的无药静息参考态开始，归零时间、实验记录和干预，恢复该体型的测量默认值；存在用药时先确认。三种原有同体型成人预设互切仍保留时间、暴露与循环。测量面板的「恢复示例」恢复所选体型的身高、体重和示意流出道直径；手动拖动这些测量项只改指数或流速换算。

A new body size starts a different, drug-free resting subject, clears the previous experiment and restores its measurement defaults; active drug exposure requires confirmation. Switching among the three original same-sized adult comparisons preserves live circulation, time and drugs. The measurement reset now restores the selected subject’s anthropometry/LVOT defaults. Editing the measurement sliders does not resize the circulation.

## 求解结果 / Solved examples

默认双室耦合、无药、无呼吸振荡的已收敛静息参考态；现场呼吸与压力反射从这里继续，实际搏数值会波动。不是四名实测参与者，也不是临床参考区间。RV 容积取该周期极值。/ Converged drug-free resting reference, default biventricular coupling, no respiratory oscillation. Live auto-breathing and feedback then continue. These are model outputs, not four measured people or clinical normal ranges; RV volumes are cycle extrema.

| 示例 / Example | cm / kg | BSA m² | HR / 呼吸 RR (min⁻¹) | 主动脉压 / Aortic SBP/DBP mmHg | LVEDV / ESV / SV mL | LVEF % | RV max / min mL | CO L/min | CI L/min/m² |
|---|---|---:|---:|---|---|---:|---|---:|---:|
| 学龄儿童 10 岁 / School-age, 10 y | 142 / 34 | 1.16 | 84 / 18 | 102 / 62 | 83.4 / 35.1 / 48.2 | 57.9 | 79.6 / 31.3 | 4.05 | 3.50 |
| 青少年 15 岁 / Adolescent, 15 y | 165 / 53 | 1.56 | 73 / 14 | 110 / 62 | 118.3 / 47.4 / 70.9 | 59.9 | 115.0 / 44.1 | 5.18 | 3.32 |
| 较小体型成人 / Smaller adult | 160 / 52 | 1.52 | 80 / 14 | 120 / 71 | 111.5 / 46.3 / 65.2 | 58.5 | 107.2 / 42.0 | 5.22 | 3.43 |
| 高大体型成人 / Taller adult | 185 / 80 | 2.03 | 80 / 14 | 120 / 71 | 148.7 / 61.7 / 87.0 | 58.5 | 142.9 / 56.0 | 6.96 | 3.43 |
| 原参考成人 / Unchanged reference | 170 / 65 | 1.75 | 80 / 14 | 120 / 71 | 128.5 / 53.3 / 75.1 | 58.5 | 123.5 / 48.4 | 6.01 | 3.43 |

## 怎样缩放 / Scaling and limits

- 设 k = Mosteller BSA / 参考 BSA。p 为示意压力标度（10、15 岁为 0.84、0.92，成人 1）。在参考坐标积分闭环，**在检测瓣口事件、计算搏量与绘图之前**换回物理量：V=kV*、Q=kQ*、P=pP*、R=(p/k)R*、C=(k/p)C*。外部容积种子逆变换，每搏末恢复物理量。时间不伸缩；两种年轻人群另有基础起搏、呼吸和反射工作点。仓量是模型受压容积，不是人体总血量。
- With k the Mosteller BSA ratio and p an illustrative pressure coordinate, circulating volumes, flows, pressures, resistance and compliance obey the transformations above. These precede valve-event detection, beat accounting and display; this is not multiplication of summary readouts. Time is unchanged and pacing, breathing and feedback evolve in the model. Stressed reservoir volumes are not whole-body blood volume.
- 两个成人体型用于控制其他变量。绝对 SV、CO 不同，归一后 CI 相同是模型设计，并非人群无变异。不把体型等同性别。线性 BSA 容积指数及统一压力标度不是发育生长律，也不是实测儿童组织参数。
- The body-size-only adult examples intentionally have different absolute SV/CO but the same CI. Neither represents sex or population dispersion. The linear BSA scaling and common pressure coordinate are teaching assumptions, not growth laws or measured pediatric tissue/pressure parameters.
- 学龄儿代表已经形成四腔和出生后循环，**不代表生长完成**。3D 沿用共同相对外形与相机视野，不能凭屏幕大小估测真人尺寸；超声长度按 k^(1/3)，非 LVOT 示意门面积按 k^(2/3)，LVOT 初值取整到滑条毫米。没有儿童影像重建、新生儿分流、青春期形态演进，也未对年龄特异电生理、瓣环、声窗、声学和组织重新标定。
- The schoolchild has established postnatal four-chamber circulation, not a fully grown heart. The 3D view shares relative anatomy and camera framing. Echo length/gate area scale with size; the default LVOT diameter is rounded to the nearest slider millimetre. No pediatric imaging reconstruction, neonatal shunt, pubertal remodeling or age-specific electrical, valve, acoustic-window or tissue calibration is implied.
- 儿童/青少年禁用成人给药、浓度预演和带药比较；冠脉仅有相对相位，不报告未经校准的绝对灌注/储备或定量比较臂。成人 S₃ 判据不移用；**图上不显示不等于该人没有生理性 S₃**。动态体位、运动、呼吸和睡眠反应是教学外推。
- Pediatric administration, kinetic preview and drug-bearing arms are unavailable. Coronary flow is relative only; no pediatric absolute flow or reserve is inferred. Pediatric S₃ is uncalibrated: a missing marker does not imply physiological absence. Dynamic responses to posture, activity, breathing and sleep are educational extrapolations.

## 人体资料核对 / Human aggregate cross-checks

1. [van der Ven et al., multicentre pediatric CMR, Tables 2–4](https://pmc.ncbi.nlm.nih.gov/articles/PMC6923680/): 10 岁模型 LVEDV 83 mL 接近 6–12 岁女/男中位 77/86 mL；SV 48 mL 接近女组 49、低于男组 57。15 岁模型 LVEDV 118、SV 71 接近相似体型女组 112/74 mL。两例 EF 低于欧洲年龄组中位（约 65–69%）。不为追中位数把儿童收缩性调强。/ The height/weight/rate examples reflect aggregate demographics. Absolute LV volumes and SV are near group values, especially the comparable adolescent female body size. EF is lower than the European cohort medians. A group median is not a target for every individual.
2. [Xu et al., healthy Chinese children, Tables 2–3](https://pmc.ncbi.nlm.nih.gov/articles/PMC12182818/): 同一队列、不同描边法产生不同 EF。乳头肌/小梁计入血池时，9–13 岁女/男 EF 均值约 61–62%，14–18 岁约 60–61%；模拟的 57.9/59.9% 更接近这套规约。模型不是实际影像分割。/ Smooth contours including papillary muscles/trabeculations within the blood pool yield different EF from excluding them. The lower model EF is closer to this contour-specific range, not clinical validation.
3. [Wallis et al., 1,109 resting schoolchildren](https://pubmed.ncbi.nlm.nih.gov/16049061/): 10、15 岁静息呼吸中位分别 18、14 次/分，心率中位约 81、74。/ These age-specific breathing rates anchor rest. Group pulse medians are close to, but do not dictate, each modeled beat.
4. [Flynn et al., AAP BP, Tables 4–5](https://doi.org/10.1542/peds.2017-1904)；[Cattermole et al., healthy hemodynamics](https://doi.org/10.14814/phy2.13195)：参考资料包括上臂血压、超声心排量及宽年龄组汇总；不等于模型主动脉压和瓣口流积分，不做逐值硬拟合或儿童血压诊断。/ Brachial cuff pressure is not an aortic pressure trace. Age-group Doppler CO/CI differs in method and body-size mix from modeled valve integration. No diagnostic thresholds or subject-specific values are inferred.
5. [Luu et al., Canadian healthy adult CMR cohort, n=3,206](https://doi.org/10.1186/s12968-021-00819-z)：健康成人身高、体重及心腔大小有差异且存在重叠。本项目成人体型非该队列实测分位。/ The two adult examples illustrate overlapping real-world body sizes and do not represent measured percentiles or individual cohort records.

## 复核 / Reproduction

- **node tests/population_v27_numeric.cjs**：冻结 V2.6 三种成人、机械模式 0/3、含静息/呼吸/体位/药物与冠床的 54 个逐搏指纹全部一致；四个新人群共 152 动态搏，在体位、运动、手动、机械模式切换中最大闭环储血误差 < 8.5×10⁻¹² mL，已配对 EDV−ESV−SV 绝对误差 < 3.3×10⁻¹³ mL；另测两成人冠床重放与儿童的模块保护。/ All 54 legacy fingerprints agree bit-for-bit. 152 dynamic beats exercise both new subjects and control changes, physical-volume conservation, event/flow accounting, coronary replay and pediatric guards.
- **python build.py --syntax-check dist/population.html**；**node tests/population_v27_browser.cjs dist/population.html --edge**：Windows Edge 159、离线、静音。实际测试场景/设置入口、两例真实 Worker 与同步逐样本相等、身高体重和超声标尺、取消换人/清药/恢复成人给药、390 px 与中英。未实测 Apple 真机。/ Real offline, muted Edge in desktop and narrow viewport, including two transferred Web Worker results versus synchronous traces. This is not a physical iPhone/iPad/Safari test.
