# V2.8 成人药理与稳态对照核验 / Adult pharmacology and steady-arm verification

**结论。** 正式 V2.7 的参考成人药理保持不变；V2.8 新增的是可以有意改变体型、给药比较口径的教学实验。以下验证公式、输入保护及显示，不是人体验证，也不把数值极端值当成疾病或临床阈值。

**Conclusion.** The reference adult retains V2.7 pharmacology. V2.8 lets learners change body size and decide whether to hold amount, concentration or pump rate constant. The checks below establish implementation consistency, not clinical validity or human extreme-value cutoffs.

## 可以复核的计算 / Reproducible calculations

设 `w = 预设体重 / 65 kg`。模型采用 `Vc,Vp ∝ w`，消除清除率与室间清除率 `CL,Q ∝ w^0.75`；分布和消除的两个指数时间尺度 `∝ w^0.25`。每种药的两指数权重、效应室平衡常数、受体亲和力与内在活性不因换体型而改动。本模型不是器官级 PBPK，也不模拟脂肪比例、肾肝清除、真实制剂或患者用量。

With `w = preset weight / 65 kg`, the illustrative equations use `Vc,Vp ∝ w`, `CL,Q ∝ w^0.75`, and fast/slow disposition times `∝ w^0.25`. Drug-specific biexponential fractions, effect-site equilibration, affinities and intrinsic efficacy are unchanged. This is not organ-level PBPK and does not estimate body composition, hepatic/renal clearance, formulation effects or patient doses.

| 操作 / Input held fixed | 预期 / Expected behavior |
|---|---|
| 单次总量 D / Bolus amount D | 初始增量 ΔCp = D/Vc；Ce 不瞬间跳高。 / Initial ΔCp = D/Vc; Ce does not jump at injection. |
| 初始 ΔCp / Initial ΔCp | 总量 D = Vc × ΔCp，体型间可不同。 / Amount adjusts with Vc. |
| 目标平台 Cp∞ / Infusion target Cp∞ | R = CL × Cp∞；启动时 Cp、Ce 从原有状态渐变，并非立即达到平台。 / The pump rate changes with clearance; Cp and Ce approach, rather than jump to, the target. |
| 泵速 R / Pump rate R | Cp∞ = Ce∞ = R/CL。80 kg 示例受试者的目标 4.00 在 52 kg 组成为 5.52554 U/L*，但泵速相同。 / The same R gives 5.52554 U/L* for the 52 kg preset when the 80 kg preset targets 4.00. |
| 停泵 / Stop infusion | R 归零，原有 Cp/Ce 不清零；该药逐步洗脱。稳态对照取洗脱极限，剩余活动泵取各自平台。 / Setting R to zero does not erase existing Cp/Ce. A limiting comparison washes out stopped/bolus agents while retaining active infusions. |

U、U/min、U/L* 都是归一化教学量，不能换算为人体的 mg、mg/h 或 mg/L。成人研究表明体型常是协变量，但本模拟的共同幂指数不是根据这 12 种药的人体数据逐药拟合的。[成人静脉对乙酰氨基酚原始合并研究](https://pubmed.ncbi.nlm.nih.gov/25342929/)的 189 名成人中，研究者采用的是脂肪贡献经估计的体型描述量；该研究不是任何本模型药物的标定。更不能直接外推肥胖：[普萘洛尔静脉给药原始研究](https://pubmed.ncbi.nlm.nih.gov/3429695/)比较 12 名肥胖与 12 名对照受试者，前者清除率更低，而不是总重量越大、清除率必然越高。

U, U/min and U/L* are normalized teaching units, not convertible to human mg, mg/h or mg/L. A [primary pooled adult IV paracetamol study](https://pubmed.ncbi.nlm.nih.gov/25342929/) used an estimated body-composition size descriptor in 189 adults; this is a modeling precedent, not calibration of any simulated drug. Likewise, a [primary propranolol study](https://pubmed.ncbi.nlm.nih.gov/3429695/) in 12 obese and 12 control subjects found *lower* clearance in the heavier group. Do not generalize the classroom power law to obesity, children, patients or a real dosing decision.

## 与 6.3 初稿的质量对照 / Checks against the initial V2.8 implementation

- **超限推注。** 52 kg 受试者按总量输入 NE 1000 U 时，对应 ΔCp=1250 U/L*，超过该药模型上限 1000。初稿禁给，但仍画出可查询的虚线。现在禁给且不画预演/游标；改按合法 ΔCp 可立即恢复；若已有真实模拟给药记录，则继续显示该段记录和延续预测，不隐去已有轨迹。  
  **Rejected bolus.** A 1000 U total amount in the 52 kg preset implies ΔCp=1250 U/L*, over the 1000 model ceiling for NE. Give was disabled but the old plot still supplied a projected curve and cursor reading. The rejected preview is now absent. A valid ΔCp restores it; existing simulated observations remain visible.
- **区分两个范围。** 超出常用教学段但仍在模型上限内，标注相应 A/B 组的“扩展教学暴露”；若同泵速换体型使 Cp∞ 超出数学上限，则指出具体组和药，不报该组生理值或两组差值。儿童未标定、成人泵速超限可分别提示，不相互遮盖。  
  **Two distinct boundaries.** A plateau above the ordinary demonstration range is labeled on the relevant arm. If a transferred fixed pump rate exceeds the model ceiling for that preset, its drug and arm are identified and neither that arm’s hemodynamics nor its difference is reported. Pediatric exclusions and adult PK limits can be shown together.
- **合用和差值。** 单药推注或停泵与另一活动泵合用时，比较窗口现在写明哪些药按完全洗脱处理。Δ 按完整精度 B−A 算完再取整，避免先取整再相减产生末位偏差。BSA 是预设输入，缺少生理结果时仍可列出；CI、SVI 及其差值须有相应的有效生理结果。  
  **Mixed interventions and deltas.** The comparison names stopped/bolus drugs assessed after complete washout even when another pump continues. Differences use full-precision B−A before rounding. BSA remains a known preset property even if a physiological result is withheld; CI, SVI and their differences need valid underlying results.
- **边界与隔离。** 新干预位于下一 P 波时，不让最接近 1 的可表示搏内相位被取模误算成 0；完整提交刚结束的一搏再施加输入。每个 A/B 任务都复制试验状态；未知受试者/无效泵状态不按参考成人代算。若求解器不前进、产生非有限量，或下一完整搏已经超过 100 秒时限，停止并保留缺失值。  
  **Boundary and isolation.** A phase one floating-point step short of the next P onset no longer wraps to zero when applying an intervention: the pending beat completes first. Trials use their own state. Unknown subjects or invalid pumps are not silently replaced by the reference adult. A stalled/non-finite solver or the first full beat beyond the 100 s deadline cannot manufacture a result.

实测例子：65 kg 与 52 kg、同 NE 泵速、无呼吸联动的静息比较中，15 个行差值有 3 个受先取整影响：SV 从 −10.0 更正为 −10.1 mL，CO 从 −0.79 更正为 −0.78 L/min，LVEF 从 −0.2 更正为 −0.1 个百分点。两组原始数据没有改变，改变的是差值计算。最后一个 P 前浮点刻度的给药在 80 bpm 原漏掉 0.75 秒，修后准确提交一搏。

Example: in a 65/52 kg, fixed-NE-pump resting comparison with breathing off, rounding the arms before subtraction changed 3 of 15 rows. Full precision gives −10.1 rather than −10.0 mL for SV, −0.78 rather than −0.79 L/min for CO, and −0.1 rather than −0.2 percentage points for LVEF. The arm values themselves did not change. The last representable phase before P at 80 bpm previously missed 0.75 s; the corrected boundary commits exactly one beat.

## 证据与复跑 / Evidence and reproduction

| 脚本 / Script | 范围、结果 / Scope and result |
|---|---|
| `tests/v28_pk_invariants.cjs` | 5 成人 × 12 药；300 个有方向的体型×药转移、24 个儿童×药排除、160 个有别于同类药重复的双药×人群组合、2,560 个受体检查。11,200 个数值对照，最大相对误差 1.18×10⁻¹³。 / 5 adult presets × 12 drugs, 300 directed preset/drug transfers, 24 pediatric exclusions, 160 permitted two-drug/preset experiments, 2,560 receptor checks. 11,200 numerical comparisons; maximum relative error 1.18×10⁻¹³. |
| `tests/v28_steady_arm_guard.cjs` | 五个成人预设在合用药下锁频 90 bpm 不变，但两个药物有受体占有；合用残余 bolus 与单泵洗脱对照数值相同，A/B/A 顺序不影响结果，源输入未变。另有 13 个合成失败/接受夹具，含 100 s 边界。 / Locked HR remained 90 bpm in all five adult presets with a two-drug infusion and nonzero occupancy. A residual bolus washes out in the limiting comparison; repeated and reordered trials preserve the source. Thirteen separately injected solver fixtures exercise numerical and time guards. |
| `tests/v28_pk_arm_ui.cjs` | 本机离线 Edge，在真实 HTML 的中/英文界面复验超限预演、已有曲线、同泵速跨体型、混合洗脱、儿童和成人不同拒绝原因、完整精度差值、干预边界和直播状态。 / Offline Edge exercises the actual Chinese and English HTML interfaces: rejected previews, retained history, cross-size pump transfer, mixed washout, per-arm reasons, deltas, intervention boundaries and live-state isolation. |
| `tests/cohort28.cjs`、`tests/run_rx.py` | 原人群测试 977 次浮点比对全过；原药物范围 2,880 搏/11,100 项检查（208 个刻意极端搏仍标外推）；原受体效能 416 搏/35,823 个检查。 / 977 original cohort checks; 2,880 beats/11,100 dose-range checks (208 deliberately extreme beats retain extrapolation flags); 416 beats/35,823 efficacy checks. |
| `tests/rx_boundary_regression.cjs` | 与**正式 V2.7** 的参考成人双版本比对：672 个常规平台搏的关键读数与完整循环末状态精确相同；另有 1,152 个端点输入搏的有限性与 HR 防护校验。 / Against **formal V2.7**: selected outputs and complete end-state vectors were identical across 672 ordinary plateau beats; 1,152 boundary-input beats also passed finite-output and HR-guard checks. |

[机器可读结果与被测 HTML 指纹 / Measured results and exact artifact fingerprints](pk-ab-results.json)。

从源码根路径运行（`<2.7.html>` 为正式 V2.7；`<2.8.html>` 为本次候选构建）。/ Run from the source root, substituting the formal V2.7 and this candidate’s offline HTML paths:

```text
python build.py --syntax-check <2.8.html>
node tests/v28_pk_invariants.cjs
node tests/v28_steady_arm_guard.cjs
node tests/cohort28.cjs
python tests/run_rx.py rx_dose_range.js
python tests/run_rx.py rx_efficacy.js
node tests/rx_boundary_regression.cjs <2.7.html> <2.8.html> --skip-perf
node tests/v28_pk_arm_ui.cjs <2.8.html> assert zh
node tests/v28_pk_arm_ui.cjs <2.8.html> assert en
```

最后两项需要 Playwright 和本地 Edge；可用 `EDGE_EXECUTABLE` 指定兼容浏览器。用 `observe` 代替 `assert` 可记录旧稿实际行为。该套件未验证临床精度、患者群体、真机 Safari/iOS 或渲染性能。/ The last two commands require Playwright and a local Edge executable (`EDGE_EXECUTABLE` overrides the path). Use `observe` instead of `assert` to record the old implementation. This suite does not establish clinical accuracy, population validation, physical Safari/iOS coverage or rendering performance.

## 最终集成包复验 / Integrated freeze rerun

冻结候选 SHA-256：

`81493c5c4dc3b886481918da780eeacc8e9e0bb0d943fb57ce21bd543453ae9d`

最终集成件以真实 Edge 159.0.4402.78 完成中英文复验：两轮 15 个差值全对，给药前处于下一 P 波前最后一个浮点相位时准确先推进 0.75 秒，A/B 推演前后现场数据完全一致，未发生页面异常。独立的 11,200 项 PK 等式检查、5 个成人预设锁频、13 个故障/验收夹具也全部通过。测试随后退出，性能测试不与它重叠。

The frozen integrated artifact passed the same Chinese and English checks in real Edge 159.0.4402.78. All 15 displayed deltas were correct in each language; applying a drug at the last representable phase before P committed exactly 0.75 s first; live-state snapshots were identical before and after A/B experiments; there were no page exceptions. The independent 11,200 PK comparisons, five locked-rate presets and thirteen solver/acceptance fixtures also passed. Test processes exited before the separate performance measurements. [机器可读结果 / Machine-readable results](pk-ab-final-integrated.json).
