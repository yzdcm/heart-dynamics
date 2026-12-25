# 扩展教学暴露范围 / Expanded model exposure range (candidate)

## 中文

**这不是人体药物剂量。** 所有值沿用原模型的 U（任意注入单位）、L*（归一化容积）和目标 Cp∞。不换算为 mg、µg、mg/kg、临床泵速或安全/有效剂量，不保证现实中的极端生理反应。原 0.1–4 的单次注入/平台设置仍可原样使用；剂量滑杆保留原 1–40 刻度，两侧添加按 1/2/5 的对数级。点击量值可精确输入范围内任何正有限值，应用设置本身不注射、不推进时间。

### 原范围的覆盖不足

以下为原模型静息神经输入下，**单药平台**的位点占有比例：最小平台 0.1 时取这支药最敏感位点，最大平台 4 时取其最弱位点。新范围同时考虑单位 bolus 的效应室峰值——仅看平台可能夸大单次给药可达到的占有。数字只用于审查既有教学模型，不表示人体受体占有。

| 药物 Drug | 旧最小平台最高占有 | 旧最大平台最低占有 | 新范围，U / 目标 Cp∞ U/L* | 新最小平台最高占有 | 新最大平台最低占有 | 新最大 bolus 效应室峰最低占有 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| EPI | 39.33% | 69.79% | 0.00001–1000 | 0.00648% | 99.83% | 99.75% |
| NE | 8.18% | 52.83% | 0.00001–1000 | 0.00089% | 99.64% | 99.52% |
| ISO | 26.55% | 88.76% | 0.00001–100 | 0.00362% | 99.50% | 99.31% |
| PE | 11.05% | 83.25% | 0.00001–100 | 0.00124% | 99.20% | 98.93% |
| ATR | 27.13% | 93.71% | 0.00001–100 | 0.00372% | 99.73% | 99.64% |
| PRO | 29.94% | 94.19% | 0.00001–100 | 0.00427% | 99.75% | 99.69% |

### 选择范围和保护机制

设本药物所有正的模型结合常数为 K_j，K_min、K_max 分别为最小/最大。以原封闭解析 PK 解在 201 个对数时间采样点估计单位注入的峰值效应室浓度 p（时间从最短相关半衰期的 1/1000 到最长半衰期的 20 倍）。下限取 10^floor(log10(K_min×10^-4))；上限取 10^ceil(log10(max(5,100 K_max/p)))。最小/最大为教学覆盖尺度，不是临床窗口；新增药物自动采用其自身 K 及动力学。单药静息占有接近饱和不保证合并竞争时某一药占有相同，也不保证部分激动药激活达到 100%。

持续输注的输入变量为目标 Cp∞，实际教学泵速等于 CL×Cp∞。令 F、S 为当前快/慢中央浓度分量，F∞、S∞ 为当前/拟设泵速下平台。共同暴露保护使用

    E = max(Ce, max(F,F∞) + max(S,S∞)) ≤ 当前药的教学上限。

每个分量单调趋向自己的平台，因此 Cp(t) 不超过中央分量上界之和；Ce 为正的一阶滤波，也不超过 E。此约束对混合 bolus、反复注射、泵速更改均适用。只靠当前 Cp 检查会漏掉活动泵后续增加的暴露。拒绝非法数值、非正注入/泵目标、超上限、重复 ID 或非法并存的药物状态；拒绝不推进心搏、也不改变泵/药量。停泵不受剂量输入值影响且保留已给药物。任何正的残留均仍能显示，不会因旧的 .0001/.001 绝对阈值而被忽略/静默移除；换同类有残留药须明确清药。原稳态判据的药代容差改成目标平台的千分之一，停泵采用该药最小教学输入的千分之一作为判定尺度（并不删除实际残留）。微量 Cp、Ce、占有和净激活使用科学计数，浓度图纵轴按实际峰值自动缩放。平台 >4 或实际 Cp/Ce >5 会标注扩展教学暴露，和原有血流动力学外推标记独立。

软件检查：原 4,460 个 PK/PD 等式及方向性断言通过；无药 630 搏与冻结 V1.2 摘要一致。与本轮冻结候选 e621d604 的六药原区间（0.1、0.5、1、4，各注射与输注，加/不加冠脉、心包）1,152 搏完整血流数组、药代与控制值联合 SHA256 摘要逐字节一致（761b36698eccf91e4d760b9a23494957a784161e11446bf8628ad65bf04da977）。新增 tests/rx_dose_range.js 对六药的 5,549 项检查及 1,440 搏包含冠脉、自主反射与机械模式的极端教学值测试完成；216 搏触发现有生理外推，所有受检状态有限，最大总容量差 2.96×10^-12 mL。真实离线 Edge 1280、390 CSS 像素，中英双语的 tests/rx_dose_browser.py 通过；无页面错误/网络请求（除 file）。未测真实移动 Safari，未进行人体定量或性能基准；药物新增分支须在合并后重新跑通用测试。

## English

**Not human drug dosing.** Values retain the existing arbitrary unit U, normalized volume L*, and target plateau Cp∞. They are not convertible to real amounts, weight-based dosing, clinical infusion rates, or safe/effective human exposures. Extreme responses are numerical teaching examples. Original settings 0.1–4 remain directly usable (slider indices 1–40); 1/2/5 logarithmic tails extend them. Click the displayed value to enter an exact finite positive setting; applying it does not administer a drug or advance time.

The table above compares static single-drug **model occupancy** at resting neural input. Old 0.1 values show each agent's most sensitive modeled binding site; old 4 values show the least-sensitive site. The final three columns show the new weak/saturating plateau and peak-after-bolus occupancy. These are model outputs, not experimental human receptor data.

### Range and bounds

For positive binding constants K_j, let K_min/K_max denote the extremes. Sample the existing exact unit-bolus PK response at 201 logarithmically spaced times between 1/1000 of the shortest kinetic half-time and 20 times the longest to estimate peak effect-site fraction p. The lower bound is 10^floor(log10(K_min×10^-4)); the upper bound is 10^ceil(log10(max(5,100 K_max/p))). These are teaching-coverage scales, not therapeutic windows. New agents inherit bounds from their own kinetics and binding constants. Near-saturation in static monotherapy does not guarantee the same occupancy when competing ligands are present, or full activation for partial agonists.

The infusion target refers to Cp∞, and modeled pump rate is CL×Cp∞. Let F/S be current fast/slow central components and F∞/S∞ their plateaus under the selected rate. The conservative combined exposure envelope is

    E = max(Ce, max(F,F∞) + max(S,S∞)) ≤ agent's model ceiling.

Each component monotonically approaches its own plateau; their sum cannot exceed the sum of those component maxima. The effect site is a positive first-order filter, so Ce cannot exceed E either. The envelope protects repeated injections, mixed ongoing pump and bolus, and changes in rate. Validation rejects nonfinite or out-of-range input, nonpositive bolus/infusion settings, duplicate IDs and illegal coexisting agents before committing a beat; rejected actions leave exposures and time unchanged. Stop ignores the prepared dose and leaves existing exposure. Even trace positive drug is not silently removed; switching within a class requires explicitly clearing residuals. PK convergence now uses one-thousandth of target plateau (or one-thousandth of that agent's smallest setting for washout); convergence does not erase residuals. Tiny nonzero Cp, Ce, occupancy and net activation use scientific notation; the kinetic ordinate scales to the actual peak. A plateau above 4 or current Cp/Ce above 5 raises an expanded-model warning independently of the previous hemodynamic extrapolation flag.

Tests: existing 4,460 PK/PD identities and directional checks passed; 630 drug-free beats match the frozen V1.2 digest. Against the frozen e621d604 candidate, 1,152 beats across the original six drugs, 0.1/0.5/1/4 bolus/pump settings and coronary/mechanical on/off give identical SHA256 digest over hemodynamic samples, PK and controls (761b36698eccf91e4d760b9a23494957a784161e11446bf8628ad65bf04da977). New tests/rx_dose_range.js completed 5,549 checks and 1,440 beats across six original agents, extreme settings, optional coronary and mechanical interaction; 216 beats triggered the existing extrapolation flag, all tested states remained finite, and maximum closed volume error was 2.96×10^-12 mL. tests/rx_dose_browser.py passed on the actual offline Edge file at CSS widths 1280 and 390 in both languages; no page errors or external requests (file only). No physical mobile Safari, clinical calibration, or performance benchmark. Rerun the generic tests once all new-agent branches are integrated.
