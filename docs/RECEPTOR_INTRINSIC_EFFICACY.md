# 受体特异性内在效能 / Receptor-specific intrinsic efficacy

## 中文

本模型为正常生理教学。药物的 **亲和/竞争参数** K、**内在效能** ε、**药物所属类别** 分开定义。四个模型受体的顺序是 β₁、α₁、β₂、M₂。可选 `rxAgents[id].eff=[εβ₁, εα₁, εβ₂, εM₂]`。每个 ε 为 0～1；未建模受体（K=0）无占位贡献；旧六药无需补写 eff 字段，完全激动剂 ε=1，中性拮抗剂 ε=0 的原数值及算法保持。ISA 阻滞剂仍为 `block:true`，可和一个激动剂类药物竞争，不能另占一个激动剂类别名额。

基准激活为 b，内源权重 w₀=b/(1−b)，给药权重 wᵢ=Ceᵢ/Kᵢ。占位 θᵢ=wᵢ/(1+Σw)，游离份额 f=1/(1+Σw)。归一化保证 f+θ₀+Σθᵢ=1。总激活 A=θ₀+Σεᵢθᵢ，净改变 Δ=A−b。单药在固定内源张力下 Δ=θ(ε−b)，因此在 ε>b 时净激动，ε<b 时净拮抗，即便有非零本药激活贡献仍可降低总激活；有其他激动剂时竞争其结合。因此不能把阻滞剂占位直接当成全部失活。已有 β₂ 无药内源基准固定 0.06，不随运动增加；若要示范更强 β₂ 激动背景的竞争，应在既有激动剂环境下观察。真实内在效能可能取决于受体表达、细胞环境及信号通路；此教学模型采用静态线性占位加权，不是临床响应预测、受体储备、偏向性激动、反向激动、脱敏或多构象模型。

药理面板的受体条显示类别**占位**（灰蓝内源、彩色激动剂类、粉色斜纹阻滞剂类）；总激活列显示 A，本药占有列显示 θ，部分激动药选择对应受体后显示 ISA/ε 和该药贡献（θ × ε）。净激活百分点是总激活相对同一即时神经驱动的无药参照，不是该药独立临床药效。三维图标仍为定位示意；阻滞剂斜线示意其不激活分量，不代表所有占位均无信号。

资料依据：[Pindolol FDA/DailyMed 说明](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b7e273a6-e810-4a03-88cd-ff3376e244c3) 与 [Acebutolol FDA/DailyMed 说明](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fe2cd5c0-ee16-4bcb-ad92-3755881dbe79) 确认这两种 β 阻滞剂具有 ISA；[Baker, 2010](https://pubmed.ncbi.nlm.nih.gov/20590599/) 在表达人体 β 受体的细胞分别测量亲和和细胞活性，支持区分机制。其细胞实验的数值不是器官内生理效能定标值。归一化 K、ε、药代和器官增益是教学近似；不用于人体选药、给药途径或临床剂量换算。

### 该独立分支的工程验证

- 原 V2 真实 HTML 对照候选实包：630 搏（无药 270、有药 360，其中原药合用 248）39690 个数组、402910056 字节和 232515 个标量逐项精确一致。保留既有 288 搏 Worker 数值核验及原药方向性测试，更新后的 PK 与受体恒等式 6652 次通过。
- ISA 模型测例（在实际药物目录尚未合并前，仅在测试进程注入对应测试参数）：24879 个受体数值恒等式/方向断言，416 搏含自动/手动、机械/冠脉开关及异丙肾上腺素竞争。均无外推标记，血量最大漂移 2.274e-12 mL，射血量闭合最大误差 3.269e-13 mL。
- ISA 测例 128 个主入口与 Worker handler 深度逐项相等的搏（含药物激活字典、诊断矩阵、ECG，开关与合用改变）；9216 个可转移缓冲。真实候选 HTML 在离线 Windows headless Edge 159.0.4402.78 通过原 PRO 阻滞剂、受体图例、语言和 390 CSS px 窄屏。实际 PIN/ACE 必须在合并完整药物目录后复跑，不能把上述临时测试参数或窄屏测试当真实药物或手机验证。
- 复现：`python tests/run_rx.py rx_efficacy.js`；`python tests/rx_efficacy_worker.py`；`python tests/run_rx.py rx_matrix.js rx_validation.js`；`python tests/check_engine.py`；`node tests/check_frozen_v2_candidate.js ORIGINAL_V2.html CANDIDATE.html`；`python tests/rx_efficacy_browser.py CANDIDATE.html`。集成版本中实际目录标记应为 true；如果为 false 则该药物的真实入口未验证。

## English

Affinity K, efficacy ε and drug class are separate. The optional `rxAgents[id].eff` contains four coefficients (β₁, α₁, β₂, M₂), each between 0 and 1. An unmodeled site (K=0) has no drug occupancy. Without an explicit array, the original full agonists use 1 and neutral antagonists use 0 as before. Blockers with ISA remain in the blocker class and share its one-agent slot; the competing agonist slot remains available.

With drug-free activation b at fixed neural drive, endogenous weight w₀=b/(1−b) and drug weight wᵢ=Ceᵢ/Kᵢ compete for binding. The denominator is 1+Σw; normalized occupancy θᵢ=wᵢ/(1+Σw) and free fraction f=1/(1+Σw) satisfy f+θ₀+Σθᵢ=1. Activation A=θ₀+Σεᵢθᵢ, so Δ=A−b. With a single drug, Δ=θ(ε−b). A partial agonist raises activation when ε exceeds the drug-free activation and lowers it when ε is below that activation; with another agonist present it also competes with the agonist. The original model's endogenous β₂ activation is fixed at 0.06; it does not increase with exercise. The mathematical representation is a linear teaching approximation, not a receptor reserve, biased agonism, inverse agonism, desensitization or multi-conformation model.

The receptor bars show binding by drug class, not activity. Read selected occupancy and total activation separately; a selected ISA agent at a modeled receptor shows ISA/ε and its activation contribution θ × ε. Net activation (percentage points) remains relative to the same current neural drive without drugs, not an isolated clinical drug response. The striped blocker portion of the binding diagram can still contribute activation.

[Pindolol's DailyMed label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b7e273a6-e810-4a03-88cd-ff3376e244c3) and [acebutolol's label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fe2cd5c0-ee16-4bcb-ad92-3755881dbe79) support intrinsic sympathomimetic activity of the two β-blocker examples. [Baker, 2010](https://pubmed.ncbi.nlm.nih.gov/20590599/) distinguishes binding affinity from cellular efficacy experimentally. The coefficients, central-compartment exposure and organ gains in this model are illustrative, not calibrated human pharmacology. Do not use for drug selection, clinical dosing or route.

### Branch-level software verification

- Real frozen V2 file versus packaged candidate: 630 beats (270 undrugged, 360 with original agents, 248 paired), 39,690 arrays, 402,910,056 array bytes and 232,515 scalar comparisons all exact. Existing 288-beat kernel test passed; the generalized PK/receptor tests checked 6,652 identities and original response directions.
- 24,879 efficacy checks and 416 circulatory beats exercised ISA fixtures (test process only before catalogue integration), manual/automatic controls, coronary/mechanical switches and subsequent isoproterenol co-exposure. No extrapolated beats; maximal drift 2.274e-12 mL and LV ejection closure error 3.269e-13 mL. Main and embedded Worker handler matched over 128 active fixture beats, including both couplings and two-agent competition (9,216 transferable buffers).
- Windows headless Edge 159.0.4402.78 opened the actual branch HTML offline. Original propranolol binding, activity legend, both languages and emulated 390 CSS px layout passed without page errors or external network requests. Actual product PIN/ACE must be checked after catalogue integration; no physical mobile or clinical test was conducted.
- Reproduction commands are in the Chinese section. The integrated checks must report actual catalogue flags as true, or actual catalogue testing is incomplete.
