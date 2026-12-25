# 静脉输注：从开泵到平台 / IV infusion: starting the pump versus reaching a plateau

## 结论 / Finding

持续输注不是“开泵即达最大浓度”。普通开泵只确定每分钟输入量；**Cp∞ 是维持所设泵速时的预计血浆平台，不是当前浓度，也不是药物的最大作用**。当前浓度看血浆 Cp、效应室 Ce。V2.7 只在原位标明“目标 Cp∞”，并澄清中英提示；不叠加新的分布延迟，不改任何参数或默认值。

Starting an infusion sets the input rate. **Cp∞ is the plasma plateau predicted if that rate is maintained, not the current concentration or maximum drug effect.** Plasma Cp and effect-site Ce show the present values. This change labels the existing target and clarifies the tooltip in both languages; the kinetics, pharmacodynamics and defaults are untouched.

## 实测 / Observations

已发布 V2.6（commit 39159e9）的离线静音 Edge 159，成人静息、起始无外源药物。选择去甲肾上腺素（NE），设 Cp∞ 为 1 U/L*（泵速 0.4036 U/min）。下表来自实际浏览器；“+10 s”会走完当前需要的整搏，因此记录实际模拟时间。所有数值是教学单位，不是人体血药浓度或剂量。

Released V2.6, muted offline Edge 159, resting adult, no drug initially. NE target: 1 U/L* at a model rate of 0.4036 U/min. The +10 s control finishes a whole beat; actual simulated timestamps are shown. These are model units, not human dosing or measured human concentrations.

| 操作 / Action | 开泵后时间 / Time (s) | 血浆 / Plasma Cp | 效应室 / Effect-site Ce |
|---|---:|---:|---:|
| 开泵 / Start | 0.00 | 0 | 0 |
| 首搏结束 / First beat end (worker) | 0.77 | 0.00514 | 0.00022 |
| 推进 / Advance | 10.57 | 0.0654 | 0.0282 |
| 推进 / Advance | 61.61 | 0.2901 | 0.2574 |
| 此时停泵 / Stop at this instant | 61.61 | 0.2901 | 0.2574 |
| 停泵后再推进 / Advance after stopping | 71.85 | 0.2619 | 0.2680 |

停泵使输入变成零，不会把体内药物清零；若此时 Cp 高于 Ce，Ce 可短暂继续上升。重开或调速仍保留已有浓度。另测两种不同操作：①明确选择“直达平台”（药代稳态捷径）后 Cp=Ce=1；②从无药状态单次注入 1 U，理想混合的中央室 Cp 跳为 1，Ce 保持 0。虚线是预测，不是已给药后的实测轨迹。

Stopping the pump removes the input, not the drug already distributed. Ce can continue rising briefly if Cp is higher. Restarting or changing rate preserves concentrations. In separate controls, deliberately equilibrating set both to 1; an isolated 1 U model bolus in a drug-free state immediately increased well-mixed central Cp to 1, with Ce still 0. Dashed traces are forecasts, not elapsed observations.

## 模型与证据边界 / Model and evidence limits

现有双指数解析解等价于中央室与外周室交换、从中央室清除；快、慢指数分量不是两个解剖隔室。另有一阶效应室滞后 dCe/dt = ke0(Cp − Ce)，按搏起始 Ce 计算受体占位。它不追踪穿过某一血管或器官的首过时间，不区分动脉和外周静脉的实测浓度，也没有按个体或儿童标定。外源模拟浓度为零也不意味着内源交感活动为零。

The biexponential solution is equivalent to central/peripheral exchange with central elimination; the fast and slow modes are not anatomical compartments. A separate first-order effect site follows plasma; beat-onset Ce drives modeled receptor occupancy. The model does not resolve vascular transit, sampling-site gradients, or individual/pediatric kinetics. Zero added drug does not imply zero endogenous sympathetic signaling.

- [Li 等 / Li et al., 2024](https://pubmed.ncbi.nlm.nih.gov/39465453/)：36 名健康志愿者在清醒及麻醉状态接受递增 NE 输注，共 1,219 份样本。二室加一阶清除拟合最佳，清除受体重、年龄和麻醉状态影响。 / Two-compartment disposition fit the group observations; clearance depended on weight, age and anesthesia.
- [Linares 等 / Linares et al., 1987](https://pubmed.ncbi.nlm.nih.gov/3316275/)：8 名健康人卧、立位输注示踪 NE，停泵后的血浆消退呈双指数。 / Biexponential plasma washout was observed in eight healthy subjects both supine and upright.
- [Adams 等 / Adams et al., 1982](https://pubmed.ncbi.nlm.nih.gov/7174856/)：6 名健康人静脉单次注射阿托品后，脉率增幅在 12–16 分钟达到峰值，不能从血浆浓度峰值的时刻直接推出。 / Six healthy volunteers had their peak pulse-rate rise 12–16 minutes after an IV atropine bolus; peak effect and plasma concentration were not interchangeable. 此为另一药物，不用来校准 NE 延迟。 / This is a different drug, not a numerical calibration of NE.

这些人体汇总结果支持“存在分布且作用与血浆峰值可以不同”的机制，不验证本教学模型的秒数、平台值或任何临床剂量。 / These aggregate studies support the mechanism, not the simulator's exact times, plateau values, or clinical dosing.

## 复核 / Reproduction

- [开泵、停泵、重开、调速和两室数值核验 / Pump actions and independent PK check](../../../tests/infusion_onset_browser.cjs)；[双语实际控件 / Visible labels and exact entry](../../../tests/infusion_target_label_browser.cjs)。需要 Node、Playwright 及 Edge；可设置 EDGE_EXECUTABLE 指定浏览器。 / Supply the offline HTML and output JSON as positional arguments; the onset test can also accept its expected SHA-256.
- [V2.6 基线 / Baseline](infusion-v26-onset.json)；[仅更新标签的隔离候选 / Isolated label-only candidate](infusion-label-onset.json)；[英中文与视口 / Locales and viewports](infusion-target-label.json)。18 个连续真实 Worker 求解与主线程一致；对 12 个模型药物均核对从零开泵的 0、1、10 秒及平台。独立固定步 RK4 与屏幕心搏时刻的 Cp、Ce 最大绝对差均小于 7×10⁻¹⁵ U/L*。 / 18 real worker beats matched the main-thread solver, and all 12 drugs passed the zero-state onset check. Independent RK4 agreed within 7×10⁻¹⁵ U/L* at the sampled beat boundaries.
- 标签专项在 1366×850、390×844 两种 Edge 视口通过中英文测试，非 iOS 真机。补丁前后打包 Worker 源码 SHA-256 一致：9fb548c711ea7d406e5109f10d3056924df7b87e0c7801cc24661f0a74df27e5。 / The bilingual labels fit both tested Edge viewports; this was not native iOS testing. The packed worker was byte-identical before and after this isolated UI patch.
