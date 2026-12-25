# 双心室机械耦合（可选实验） / Optional biventricular mechanical coupling

## 中文

入口：任意模块的「设置 → 生理实验 → 双心室机械耦合 → 打开实验」，或血流参数页的「测量与明细」。分别启用心包约束、室间隔传力。默认均关闭，不增加原有血流量或改变三维几何质量。关掉开关恢复 V2 原始压力方程，但保留已发生的循环变化；重新实验从共同的 V2 静息状态开始；恢复默认同时关闭两个开关。

**心包。** 四个心腔血液容积之和 (V_H=V_{RA}+V_{RV}+V_{LA}+V_{LV})（mL）作为心包内充盈的代用量，不是完整心包内解剖体积。定义 (x=[V_H-300]_+/64)，附加压力 (P_{peri}=8x^2/(1+x^2)) mmHg，给四个心腔同时加上。胸内压 (P_{thor}) 仍采用原 V2 定义；心肺反射所用右房跨壁压变为搏均 (P_{RA}-P_{thor}-P_{peri})。容量增大时附加心包压力增长，饱和上限只为示教稳定性，不描述心包疾病。300 mL、64 mL、8 mmHg 均为模型参数，未按真实成人拟合，不用于测压。

**室间隔。** 用局部压力–容积斜率 (k_L,k_R)（mmHg/mL，原有被动压力有限差分加主动弹性）与一个教学间隔刚度 (K=18) mmHg/mL。线性化平衡中，虚拟间隔容积位移 (s=(P^0_{LV}-P^0_{RV})/(K+k_L+k_R)) mL。其正值朝右室，负值朝左室；位移限制于 +/-12 mL 且不得把有效腔室容积减至 7 mL 以下。左、右室压力修正分别是 (-k_Ls,+k_Rs)。共同胸压在两侧相消；心包压力不重复加入跨隔压差。等量反向虚拟容积偏移只是线性化自由壁等效量，不改变真实左、右室容积，不产生跨室血流。修正的压力进入原瓣膜流量与闭环收支积分，故影响回流、充盈、射血和下一搏反射，不只是移动网格。

使用同一 V2 起搏、主动张力、药代/受体增益和外周阻力；无新增受体作用，允许与现有药物和生理情景并用。P–V 参考线仍来自未耦合的 V2，不将原参考当成新的耦合组织力学包络。模型位移不是测得的室间隔移动距离/应变，也不模拟心包积液或异常节律。力学原理参照 Lumens et al. [TriSeg, 2009](https://pubmed.ncbi.nlm.nih.gov/19718527/)；此实现并非 TriSeg 完整三壁曲率/能量求解，也未复现其患者实验或标定参数。

### 本分支工程验证

- 630 个无药默认心搏与冻结 V2 的受检数值联合摘要逐字节相同；关闭后相同初始状态的心搏深度相等。旧的 288 搏通用数值内核检验全部通过。
- 2,018 搏：四种开关组合，自动 8 种、手动 7 种正常生理情景；两项同开另配六种药物手动/自动，每场景 20 模拟秒。样本均有限，四瓣前向流量非负，无外推或不可比搏。八隔室累计质量收支最大漂移 1.1824e-11 mL，左室射血量最大闭合误差 3.98e-13 mL。非医学定标或临床验证。
- 90 个主动机械耦合搏，含 NE 平台、运动、呼吸，主入口与嵌入 Worker handler 数据（含诊断数组、ECG）深度相等。
- 独立 HTML 离线构建通过 JS 语法检查；Windows headless Edge 159.0.4402.78 实际打开 `file://`，分别点击两个开关、场景、药理、六模块切换（含A4超声）、中英文、恢复默认、390 CSS px 窄屏；无页面错误或外部网络请求。窄屏是模拟布局而非实体手机；未复验 iOS/Safari 或进行真实性能测量。
- 复现（本分支候选，不覆盖发布）：`python tests/run_rx.py mechanics.js`，`python tests/mechanics_worker.py`，`python tests/compare_legacy.py <frozen-V2-checkout>`，`python tests/check_engine.py`，`python build.py dist/mechanics.html --syntax-check`，`python tests/mechanics_browser.py dist/mechanics.html`（浏览器测试需 Playwright）。

## English

Open Settings → Physiology lab → Biventricular mechanics → Open lab in any module, or Measures in the flow parameters panel. Pericardial restraint and septal transfer are independent and off by default. Turning them off restores original V2 pressure equations, not historical circulation; replay begins at the common V2 resting baseline. Restore defaults turns both off. Neither mode changes geometry quality.

**Pericardium.** The sum of the four chamber blood volumes (V_H), in mL, is a proxy for cardiac filling within the pericardium, not an anatomical pericardial volume. Define (x=\max(0,V_H-300)/64). The additional pressure (P_{peri}=8x^2/(1+x^2)) mmHg is added to all four chambers. Thoracic pressure remains independent. The feedback signal uses the beat mean of (P_{RA}-P_{thor}-P_{peri}). The bounded, rising pressure is a teaching approximation; 300 mL, 64 mL and 8 mmHg are not calibrated adult properties.

**Septum.** Let (k_L,k_R) be the local V2 pressure–volume slopes in mmHg/mL (finite differences of the passive curve plus active elastance), and (K=18) mmHg/mL a teaching stiffness. A linearized pressure equilibrium gives virtual septal volume shift (s=(P^0_{LV}-P^0_{RV})/(K+k_L+k_R)) mL; positive is toward the RV. Limit the offset to +/-12 mL and preserve effective free-wall volumes of at least 7 mL when possible. Apply pressure corrections (-k_Ls,+k_Rs) to LV/RV. Common external pressure cancels across the septum. Equal and opposite virtual offsets do not move blood between ventricles. Resulting pressures drive the existing valves, filling and output in the volume-conserving closed loop.

Existing autonomic, receptor, ventricular tension and peripheral-load pathways remain intact, without a duplicate drug effect. P–V guides are uncoupled V2 references. Virtual displacement is not measured strain, septal travel, or a disease model. [Lumens et al., TriSeg (2009)](https://pubmed.ncbi.nlm.nih.gov/19718527/) supports using a ventricular interaction mechanism, not these constants. This model does not implement TriSeg's full three-wall geometry and energy balance.

### Branch-level engineering verification

- Exact digest against frozen V2 over 630 standard no-drug beats with coupling disabled, plus the existing 288-beat numerical-kernel check.
- 2,018 simulated beats across four switch combinations, eight automatic and seven manual scenarios; both switches also run with each of six V2 drugs in manual/automatic control (20 s per trial). All checked outputs were finite, valves stayed nonnegative, no extrapolated or noncomparable beats. Maximum eight-compartment mass drift 1.1824e-11 mL, maximum LV stroke-volume closure error 3.98e-13 mL.
- Exact equality of active main/embedded Worker handler results including diagnostic arrays and ECG over 90 beats with NE plateau, exercise and respiratory coupling.
- Single-file build syntax passes. Windows headless Edge 159.0.4402.78 exercised actual local file entry, two toggles, pharmacology, scenario changes, all modes including A4 echo, both languages, reset and emulated 390 CSS px layout without page errors or external requests. Not tested on physical phones, iOS/Safari, or for frame timing.
- Reproduction commands are identical to the Chinese section. These are software/model-consistency tests, not independent physiological calibration or clinical validation.
