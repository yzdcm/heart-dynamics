# 心脏动力学 V2 · 药理扩展候选 / Heart Dynamics V2 · Pharmacology candidate

这是本地试用的药理扩展候选，不是正式版本，未替换 GitHub/Pages、正式 V2 或之前试用候选。单 HTML 可在支持 WebGL 2 的浏览器本地打开，无须联网。
This is a local pharmacology trial candidate, not an official release. No published V2, previous trial candidate, GitHub or Pages file has been replaced. Open its self-contained HTML in a WebGL 2-capable browser without a network.

## 本次具体新增 / What is new

| 改动 / Change | 可观察内容与边界 / How to observe and interpret |
|---|---|
| 扩展虚拟暴露 / Extended model exposure | 原 0.1–4 刻度保留，左右扩展对数刻度；点击剂量读数可精确设定。同一归一化教学单位，从几乎无占位到近饱和。/ Original 0.1–4 ticks remain; logarithmic tails and an exact input extend them. Explore near-zero through near-saturating occupancy in model units. |
| 受体内在效能 / Intrinsic efficacy | 占位不等于激活。独立 ε 系数，部分激动剂可随内源张力和竞争药改变净作用；图中分列占位、总激活、净激活及选中药贡献。/ Binding does not equal activation. Receptor-specific ε separates contribution and competition; net action can reverse with background tone. |
| β 阻滞剂类型 / Beta-blocker teaching families | 原普萘洛尔仍在。美托洛尔及艾司洛尔展示偏 β₁ 与快慢时程；卡维地洛另有 α₁ 阻滞；吲哚洛尔及醋丁洛尔展示 ISA；ICI 118,551 单列为偏 β₂ 竞争拮抗研究工具（不表示临床用药）；各参数是教学示例，不是人体药物浓度或相对临床疗效。/ Propranolol remains. Metoprolol and esmolol illustrate preferential β₁ block and different time courses; carvedilol adds α₁ blockade; pindolol and acebutolol illustrate ISA. ICI 118,551 is labeled a preferential β₂ research tool, not a clinical medicine. Example parameters are not human concentrations or clinical comparative efficacy. |

### 如何试用 / Quick experiments

1. 药理实验→任意药→点击剂量值；上下限随模型药物变化。单次注入单位 U，输注的精确设置为数学平台 Cp∞（U/L*），实际虚拟泵速 U/min 随药物模型动力学换算。/ Drug lab → choose a drug → click value to set exact input. Bounds depend on the model agent. Bolus is virtual U; infusion target is mathematical Cp∞ in U/L*, with a model-dependent U/min rate.
2. 切手动调节，给吲哚洛尔，查看受体作用中的 β₁ 净激活和 ISA；改变原交感驱动，比较低与高内源性激活；再与异丙肾上腺素并用，观察竞争。/ In Manual, give pindolol and inspect β₁ net activation and ISA. Vary the existing sympathetic drive; compare low and high endogenous activation. Then add isoproterenol to observe competition.
3. 比较原普萘洛尔与新偏 β₁、带 α₁、带 ISA 选项。一次只能保留一个激动剂和一个阻滞剂类别（ISA 仍属后者）；切另一同类前先清药或准确洗脱，不自动丢弃微量残留。/ Compare the original propranolol with preferential β₁, α₁/β and ISA variants. One agonist and one blocker class slot; ISA still occupies the blocker slot. Clear or wash out a remaining same-class agent first; trace exposure is not silently discarded.

### 数字代表什么 / Meaning of the numbers

U、U/L* 和 U/min 都是归一化教学单位，不得换算 mg、mg/kg、人体血药浓度、处方或实际给药途径。药物亲和与效能、动力学半时程及器官增益为示例；常用药物的实际强度、时间和人群差异没有校准。较大虚拟输入只扩展占位曲线，不证明极端人体血流动力学。活动泵和重复注入按保守浓度包络核验；值无效或超限时不应提交新的心搏或给药。/ U, U/L* and U/min are normalized instructional inputs, not mg, mg/kg, human concentrations, prescriptions or actual routes. Affinity, efficacy, kinetic times and organ gains are illustrative. Extreme model exposure demonstrates occupancy saturation, not extreme human physiology. Combined bolus/pump actions are guarded by a conservative concentration envelope; an invalid or over-limit operation must not advance the simulation or dose.

- 选择性并非绝对。β₁ 偏选择阻滞剂在高虚拟浓度下也可增加 β₂ 占位，不据此推断真实选择性阈值。/ Selectivity is relative, not absolute; no real selectivity threshold is asserted.
- ICI 只建模 β₂ 偏选择的竞争性中性拮抗；不建模组成性受体活性及反向激动，不推荐人体使用。/ ICI models preferential β₂ neutral competitive antagonism only; no constitutive signaling or inverse agonism, and no human use recommendation.
- β₂ 的内源性基础激活仍是原示例常数；部分激动剂不代表固定正/负性心率效应。/ Endogenous β₂ baseline remains the original illustrative constant. Partial agonism is not a fixed positive/negative chronotropic effect.
- 本次没有加入疾病、患者数据、独立生理验证、S3/S4、胸肺声窗、成人分层预设或电流—钙—收缩力耦联。/ No disease, patient data, independent physiological validation, S3/S4, chest/lung acoustic window, adult strata or current–calcium–force coupling.

参考及分项说明 / References and details: [β drugs](BETA_BLOCKER_LAB.md) · [intrinsic efficacy](RECEPTOR_INTRINSIC_EFFICACY.md) · [dose bounds](RX_DOSE_RANGE_CANDIDATE.md) · [previous candidate and its historical checks](V2_IMPROVEMENT_CANDIDATE.md)

## 最终成品核验 / Final artifact verification

冻结文件 5,497,961 字节，SHA-256：`6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1`。本轮对照是上一改进候选 `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c` 及正式 V2 `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7`。
Frozen artifact: 5,497,961 bytes with the stated SHA-256. References are the previous improvement candidate and official V2, identified separately by SHA. Historical device and physiology reports do not apply automatically to the new file.

### 十二个可选项目 / Twelve selectable examples

以下为实际成品涉药范围，**U（单次输入）或 U/L*（数学输注目标平台）**。不是药物安全范围，也不是处方。ICI 单列研究工具。
The verified bounds are model U (bolus) or model U/L* (target plateau), not safe/therapeutic doses. ICI is a research tool.

| 模拟选项 / Example | 范围 / Model range |
|---|---:|
| EPI, NE, MET, ESM, ACE | 0.00001–1000 |
| ISO, PHE, ATR, PRO, CAR, PIN | 0.00001–100 |
| ICI 118,551 (research only) | 0.000001–1000 |

实测数学范围：对所有 12 项，各自最低平台在最敏感位点的占有不超过 **0.00649%**；各自最高平台在最弱位点的占有至少 **99.20%**；最大虚拟 bolus 的采样效应室峰值在最弱位点占有至少 **98.92%**。均为原示例背景下的单药数学占位，不是实测人体。/ Across all 12 model examples, the strongest-site share at the minimum plateau is ≤0.00649%; the weakest-site share at the maximum plateau is ≥99.20%; at the sampled effect-site peak of the maximum virtual bolus the weakest-site share is ≥98.92%. These are calculated shares under the illustrative isolated-drug background, not measured human values.

ICI 示例数学 Ce=0.1→4 U/L* 时，β₂ 占有从 **70.15% 到 98.95%**，β₁ 从 **3.11% 到 56.20%**；说明选择性在较大虚拟暴露不等于专一性。/ In the ICI model, at Ce=0.1→4 U/L*, β₂ binding is 70.15→98.95%, while β₁ binding is 3.11→56.20%. Preference is not exclusivity.

分项受体对照均为 Ce=1 U/L*；PIN 的示例神经输入 s=−0.3/+0.8，ACE 为 s=−0.4/+0.8（各自的低、高背景，非同背景药效强弱比较）。PIN 的 β₁ 净激活差 +14.96/−16.30 百分点，ACE +5.56/−26.74 百分点。这是同一受体的 `A−b`，不是心率改变百分比。合用完全激动剂后，部分激动占位与其竞争，原完全激动剂激活贡献下降；并用仍不允许两个同类别活性药物。/ With model Ce=1 U/L*, PIN uses neural inputs s=−0.3/+0.8 and ACE uses s=−0.4/+0.8; these are within-agent contrasts, not a potency comparison across agents. In these fixtures, the β₁ net activation difference was +14.96/−16.30 percentage points for PIN and +5.56/−26.74 for ACE. These are receptor A−b, not percent heart-rate changes. With a competing full agonist, ISA reduces that agonist's share/contribution; same-class co-exposure remains disallowed.

### 软件实际验收 / Actual software checks

| 检查 / Check | 结果 / Result |
|---|---|
| 原六药及冻结 V2 / Original V2 | 630搏，270无药、360有原药（248搏合用），39,690旧数组共402,910,056字节，232,515旧标量全部完全一致。/ 630 beats: all legacy arrays and scalars matched, including old single and paired drug exposure. |
| 上一试用版兼容 / Previous candidate compatibility | 上一候选包含心包/室间隔、冠脉实验；216 搏跨同参数原六药试验，共268,323,000旧数组字节完全一致。/ Same six legacy drugs across prior optional mechanical/coronary configurations: exact old array bytes in 216 beats. |
| 全药跨模块与 Worker / All agents and couplings | 384 搏涵盖12项、冠脉开关、双室力学、自动/手动、双药、停泵/撤药；打包 Worker 与同步求解494,299,200数组字节完全一致。最大总量漂移2.27374×10⁻¹²mL。20搏保留超出旧教学循环范围提示。/ Exact synchronous/packed Worker agreement with 20 explicit extrapolation flags, not clinical accuracy. |
| 暴露边界 / Exposure bounds | 612个输入动作、1,008次分段极端PK采样、90,212条恒等式；重复/非法/超限和同类残余被拒绝且不改原状态。另11,100项/2,880搏大范围运算，216搏明确标记外推；最大总量漂移2.95586×10⁻¹²mL。/ Pure admission checks and exact kinetic tests passed; a wider 2,880-beat stress matrix reported 216 out-of-envelope flags, not evidence of physiologic safety. |
| 内在效能 / Efficacy | 实际 PIN 和 ACE 条目35,823项及416搏通过，128搏打包 Worker（9,216 transferable buffers）一致；包含低高背景、全激动剂并用、机械冠脉开关。/ Actual catalogue flags true, including partial efficacy with agonist competition and both couplings. |
| 原八/十储库 / Original loop gates | 288搏默认及432搏机械/冠脉组合，双室可比窗口与质量守恒门槛通过；最大漂移4.32010×10⁻¹²mL；72次启用/72次退出冠脉支路无额外净血量。/ Original gates passed on the exact final HTML, including topology changes; convergence and mass balance are software tests. |
| 本地离线主页面 / Genuine local UI | 12项实际选择、最小和最大精确设置、反复最大 bolus 拒绝且不推进、微量同类残余限制、ISA + ISO 与冠脉双室同时启用，后台 Worker 实际接收并与同步相同；两语言，320/390 CSS px 对话框，原六模块/药理/超声联动，停泵、清药和全复位等通过。无外网请求/脚本异常。/ Real offline Edge controls with live worker acceptance and original six views; 320/390 are CSS viewport simulations, not physical mobile testing. |

本轮采用归一化教学示例和软件回归，并未校准真实受体效能、药代或临床疗效；极大暴露虽有界，仍可能触发循环外推提示。保留这些提示而非调参使极端表现看似正常。实体 Mac/iPhone/iPad 的 Safari 未测。
These checks cover mathematical and software consistency, not human efficacy/PK or clinical outcomes. High bounded model exposures may still trigger hemodynamic extrapolation; those flags remain visible. Physical Mac/iPhone/iPad Safari remains untested.

原始记录 / Raw evidence: [实际打包 Worker 对照 / Packed Worker gate](verification/pharmacology/final-rx-gate.json) · [暴露全范围 / Dose range](verification/pharmacology/final-dose.json) · [原版 V2 / Frozen V2](verification/pharmacology/final-rx-frozen-v2.json) · [实际类型 / Blocker UI](verification/pharmacology/final-blockers-browser.json) · [全药真实 UI / Integrated UI](verification/pharmacology/final-rx-browser.json) · [真实效能 / Efficacy](verification/pharmacology/final-efficacy.json) · [原机制组合 / Circuit ledger](verification/pharmacology/final-rx-old-circuit.json) · [默认算法 / Default kernel](verification/pharmacology/final-rx-default-kernel.json)

### 同机双 GPU 回归 / Matched dual-GPU regression

独立 QA 对上一候选与最终药理候选各执行两次（ABBA），在 Windows Edge 159.0.4402.78、真实 Direct3D11、高画质、1200×800 DPR1、按需准备。两卡各四轮在相同机位/相位下的 A4 和传导图像逐字节一致；六模块、36预设、离线请求、拖动播放及音频调度均通过。每轮只是 90 个绘制时间戳；不同 GPU 图像未强制相同。/ Four ABBA runs per physical GPU against the previous trial (two per arm), full detail/on demand at 1200×800 DPR1. Within each GPU, matched A4 and conduction buffers were byte-identical. All six views, 36 presets, offline request gates, pointer/playback and muted audio scheduling passed. Only 90 drawing timestamps per run; not physical display FPS.

| 指标 / Metric (ms) | RTX 3060 Laptop：A → B | AMD Radeon：A → B |
|---|---:|---:|
| 冷开 / Startup | 2562.25 → 2556.40 | **2132.60 → 2448.65** |
| 首次超声 / First echo | 409.70 → 422.00 | 404.75 → 421.25 |
| 首次传导 / First conduction | 183.75 → 176.45 | 184.55 → 174.25 |
| rAF p95 | 16.10 → 16.25 | 24.05 → 23.15 |
| CPU 提交 p95 / Submit | 12.35 → 12.55 | 16.85 → 15.30 |

两卡均通过预设门槛；AMD 冷开 +316.05ms/+14.82%，非常接近 15% 的观察阈值；两次 AMD 对照基线本身波动约2537/1718ms，不归因、不声称整体提速或无任何退化。/ Both predefined gates passed. AMD cold startup was +316.05 ms / +14.82%, near the 15% signal threshold; its baseline runs themselves varied substantially (approximately 2537/1718 ms). No causal attribution, overall speedup or no-slowdown guarantee. OS/driver caches, unrelated tasks, temperatures and power were not controlled.

[独立设备 QA 双语报告 / Independent device QA](verification/pharmacology/RX_EXTENSION_DEVICE_QA.md) · [RTX raw](verification/pharmacology/rx-extension-nvidia-abba.json) · [AMD raw](verification/pharmacology/rx-extension-amd-abba.json)
