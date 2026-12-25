# V2.8 界面与取景回归 / UI and framing verification

**范围 / Scope.** 这是工程核验记录，不是发布日志。对用户提供的 V2.8 初稿复现问题，再测试打磨后的独立 HTML；正式发布说明应比较正式 V2.7 → V2.8。所有人群均为合成教学示例，界面与投影测试不验证人体解剖或药理的临床准确性。

This QA note is not a changelog. It tests defects reproduced on the author's V2.8 input and the revised standalone HTML. The public version comparison is final V2.7 → V2.8. These synthetic demonstrations and screen-space checks are not clinical validation.

## 可重复的修复 / Reproducible fixes

### 1. 换人群后心超定位器裁掉扇区 / Clipped echo locator after a subject change

在「超声心动图」选高大成人，深度设 26 cm，点「适配」，留在该切面直接换 10 岁儿童。初稿已按儿童厘米标尺更新扇面，但三维定位器还用上一个人的扇面来取景。在 1366 × 864、1× 视口下，使用真实摄像矩阵，投影全部 97 个扇缘点；裁切边界是相应轴的 ±1：

In Echo, select the taller adult, choose 26 cm, fit the locator, then switch to the 10-year-old without leaving the plane. The original locator still framed the prior subject even though the physical sector was already correct for the child. All 97 outer-arc points were projected using the actual camera matrices at a 1366 × 864 viewport, device scale 1. The clip limit is ±1 on each axis.

| 切面 / Plane | 比较轴 / Axis | 初稿 / Input | 修后 / Fixed |
| --- | --- | ---: | ---: |
| 心尖四腔 / Apical four-chamber | max abs(y) | 1.299 | 0.958 |
| 主动脉瓣短轴 / Aortic-valve short axis | max abs(y) | 1.111 | 0.832 |
| 乳头肌短轴 / Papillary-muscle short axis | max abs(x) | 1.172 | 0.971 |

只在改换体型时刷新定位器取景参考，保留角度、缩放及探头深度；在同一人身上自由调深，镜头不会自动追着探头移动。三维定位器根节点仍为 ×1，扇面在世界坐标的实测长度乘厘米系数等于 26 cm（3 个切面误差均小于 10⁻⁸ cm）。独立 3D 共同取景开关不改变心超厘米换算，也不改变彩色或频谱遮挡算法。这是显示修复，不是改变循环、声学系数或解剖网格。

The locator captures the new subject's sector on a body-size change. It retains the current orientation, zoom and selected depth; subsequent free depth changes on that subject do not refit the camera. The locator root stays at unit scale, so the physical sector depth is recovered once (26 cm in all three planes, absolute error below 10⁻⁸ cm). The separate main 3D framing switch does not affect echo units or attenuation. The circulation, acoustic coefficients and anatomical mesh were not changed by this fix.

### 2. 仅老年组 β 偏好不应打断另一个人 / An older-only option interrupted an unrelated subject

10 岁儿童运行至少两搏，在「心动时序」开启一个区间慢放并暂停，记下区间及稳态记录。在设置中更改「老年组 · 降低 β 增频反应」：初稿的稳态记录由 2 行变 0，区间从 1 变为 −1（退出），尽管该项不作用于儿童。修后，记录、起点、时钟、实验序列及区间均保留。仍可以为后续的老年 A/B 对照预设这个开关；当前若是老年人，则仍按更改后的偏好重新求解并重建稳态追踪。

Run a 10-year-old for at least two committed beats, start an Events interval replay, then pause. Toggling the older chronotropic option originally cleared the two tracking rows and exited the replay (interval 1 → −1), even though the child’s physiology did not change. The rows, tracking start, clock, sequence and replay now survive. The preference still applies to older A/B arms and still invalidates the live tracking window when the current subject is older.

### 3. 界面和图谱说明 / Labels and atlas

- 关闭 3D 同比例后原来仍写“×0.871”等开启比例；现在立即区分共同长度比例与各体型单独适配。心超始终保持自己的厘米标尺。 / Turning common-scale 3D off no longer leaves the preset's active-scale multiplier on display. The label immediately identifies individual fitted framing; echo retains its own physical units.
- 同频神经对照改称“同一人群预设”，不再把儿童表述成成人。儿童介绍说明“共同解剖、未独立标定”，而不是暗示儿童没有 S₃ 或冠脉血流。 / The matched-rate neural comparison refers to the *same population preset*, not an adult. The pediatric text distinguishes a shared anatomical mesh and uncalibrated outputs from absent physiology.
- 图谱中英说明：参考成人 RVOT/MV/TV 的示例有效面积是 4.3/5.4/6.4 cm²；其他体型乘预设线性系数的平方，LVOT 则使用测量直径。改测量面板身高、体重不重标这些取样面积。 / The bilingual atlas distinguishes the reference-adult RVOT/MV/TV areas (4.3/5.4/6.4 cm²) from other preset sizes, which use the squared length factor. LVOT uses the entered diameter. Editing measurement height/weight does not rescale these gates.

## 检查范围 / What was checked

- **三维与取样 / 3D and sampling.** 七个人群逐一测试。参考、10 岁与高大成人的同一 2 模型单位屏幕跨度在固定视窗分别约为 116.10、101.13、121.89 px，变化与预设线性因子相符。每人群在该结构视图核对 15 个变形后 SVG 锚点，坐标与显示点的舍入误差 <0.08 px。六个模块均通过真实按钮进入，实际 WebGL 绘制计数及三角形数均大于零。以真实鼠标点击心室肌后，动作电位取样点投影返回点击附近（判定限 7 px）。 / Seven presets were exercised. The fixed-view spans of a two-unit interval in the reference, 10-year-old and taller adult were 116.10, 101.13 and 121.89 px, respectively. All 15 visible anatomy anchors per preset agreed with the deformed, projected coordinates within 0.08 px. All six module buttons produced nonempty WebGL draws. A real pointer click on ventricular myocardium selected an AP site projecting back within a 7 px tolerance.
- **测量与实验隔离 / Measurement vs experiment.** 小体型成人测量体重 52 → 53 kg，显示 BSA 由 1.5202 → 1.5348 m²；预设质量比仍为 0.8，心超厘米系数、二尖瓣取样面积、HR、CO 未变。输注运行中取消换人，原泵、历史及实验时钟不动；确认后儿童无药，从静息重启。A/B 比较切换目标浓度、相同泵速及不支持的儿童药理对照均不改现场。 / Changing **measurement** weight from 52 to 53 kg changed BSA (1.5202 → 1.5348 m²), not the preset mass ratio (0.8), echo conversion, mitral area, HR or CO. Cancelling a subject switch during infusion kept the live experiment. Accepting began the child's own drug-free rest. Switching A/B pump matching methods or requesting an unsupported pediatric drug arm left the live experiment untouched.
- **保留的入口 / Preserved controls.** 默认主栏仍为 Wiggers、12 导联、压力容积、血流参数；可自选置顶。动作电位、膜电流、兴奋–收缩耦联仍可独立访问。设置保留「通用」优先，S₃ 为按充盈条件显示、声窗默认开。逐项实际访问中、英 15 章图谱，检查引导“设置”页；在 1366、768、390、320 CSS px 宽度检查人群控件的水平边界。 / The four defaults remain Wiggers, 12-lead ECG, pressure–volume and hemodynamic measures; custom pinning remains available. AP, membrane currents and ventricular E–C remain distinct. General remains the first settings tab; filling-dependent S₃ and acoustic-window simulation remain on by default. All 15 atlas chapters were visited in both languages, including the settings tour step; population controls were checked at widths 1366, 768, 390 and 320 CSS px.
- **范围边界 / Limits.** 实测 Windows 桌面版 Edge 159.0.4402.78（无界面、离线、静音），专用三维测试为 RTX 3060 Laptop / D3D11。窄视口不是 iPhone/iPad Safari 真机；此记录不做帧率、听感或人体效度结论。 / Tested offline and muted on Windows desktop Edge 159.0.4402.78 (headless), with RTX 3060 Laptop / D3D11 for the dedicated 3D suite. Narrow viewports are not hardware iOS/iPadOS Safari tests. No FPS, listening or clinical accuracy claim follows from these checks.

### 本次专测实测值 / Dedicated run

[原始检查结果 / Machine-readable results](ui-result.json)。本次实际心肌点击回投误差 **1.02 px**；与当前人群无关的切换保留三行稳态记录及区间 1；四腔切面 PW 屏幕取样点与三维定位点的中心误差 **2.1 × 10⁻¹⁵ cm 以下**。无页面异常或外部 HTTP(S) 请求。 / The actual myocardial pick reprojected within **1.02 px**. Three steady-tracking rows and interval 1 survived the unrelated preference change. In the four-chamber view the 2D PW gate and its 3D locator agreed within **2.1 × 10⁻¹⁵ cm**. No page errors or external HTTP(S) requests were observed.

本文件对应界面分支单文件 SHA-256 `0ee09853f5065b12bbdbf1407f1094fa6f43f021dcfe265a402aedf5aa9d7e2e`，并非并入其他工作后的发行包校验和。 / This is the tested UI-branch HTML hash, not a claim about the final combined release.

### 扩展回归 / Retention suites

[逐组合结果 / Per-case results](ui-retention.json)：六模块 × 三宽度 × 两种语言，导航、键盘、监测切换及实验状态保护 **36/36**；六模块 × 中英两种语言中，动作电位和膜电流的双点取样、离子图、通道说明与独立 E–C 功能 **12/12**；1366、390、320 px 的完整八步引导、旧“已看过”标记与重播均通过。膜电流实验保留每侧 17 个取样选项、7 组配对、10 个指标按钮。该三组历史功能回归在修正老年开关之前的本轮 UI 构建执行；后续的专测另覆盖修正后的现场追踪、2D/3D 对位及各模块基本操作。

The 36 combinations of six modules, three widths and two languages passed navigation, keyboard, monitor switching and experiment-preservation checks. All 12 module/language combinations passed the paired AP/membrane-current and separate E–C laboratory checks (17 site options per side, seven pairs, ten metric buttons). The eight-step tour passed at 1366, 390 and 320 px, including saved skip/replay behavior. These three retained-feature suites used the preceding UI build before the older-option isolation fix; the dedicated run above exercises that final fix, spatial alignment and basic module use.

## 最终集成包复核 / Final integrated artifact

在其他分支合入并重建后，对 **5,694,395 字节**的实际独立 HTML 重新运行专测及交叉用例。SHA-256：`81493c5c4dc3b886481918da780eeacc8e9e0bb0d943fb57ce21bd543453ae9d`。此项是对该确切文件的复核，不是根据分支结果推定。 / Both dedicated suites were rerun against this exact standalone artifact after integration; these are not inferred results from the earlier UI build.

- [人群、3D、心超、测量、导航、双语布局 / Cohort, 3D, echo, measurement, navigation and localization](integrated-ui.json)：七个人群、六模块均正常绘制；心超不重复缩放，三个 26 cm 切面均在框内；儿童打开老年专属设置不干扰自身实验，泵内换人可取消，A/B 对照不变更现场。无页面异常或外部 HTTP(S) 请求。 / Passed all seven cohort and six rendering-mode checks, non-duplicated echo scaling, 26 cm clipping tests, subject-change transactions, older-only settings isolation and A/B read-only checks. No page errors or external HTTP(S) requests.
- [老年响应 × 输注匹配 × 现场保护 / Older response × infusion matching × live-state isolation](integrated-senior-ab.json)：小体型成人开 ISO 教学泵，A 为小成人、B 为老年久坐。两侧均静息。开、关、再开老年 β 增频减弱时，A 始终为 116.0 bpm；B 在同目标 Cp∞ 下为 109.5、115.2、109.5 bpm，在同泵速下为 107.0、112.3、107.0 bpm。现场的药物、历史、时钟、稳态窗口均不变。参考成人与等体型老年预设切换也保留泵记录。这是可复现的**模型输出**，不是人体药效估计。 / In a smaller-adult synthetic ISO infusion, A stayed at 116.0 bpm across all three toggle positions. The older sedentary B arm read 109.5/115.2/109.5 bpm at matched target concentration, and 107.0/112.3/107.0 bpm at matched pump rate (reduction on/off/on). Live drug state, history, clock and settling window were unchanged, and a separate same-size adult switch preserved the pump. These are **model outputs**, not measured human effects.

## 复跑 / Reproduce

需已安装 Node、Playwright 和本地 Edge；可用环境变量 `EDGE_EXECUTABLE` 指定浏览器。命令的输入是待验的单文件，不需要网络或服务端。 / Requires Node, Playwright and local Edge (set `EDGE_EXECUTABLE` if needed). Pass the built standalone artifact; no server or network is required.

```text
node tests/v28_ui_regression.cjs ENTRY.html ui-result.json
node tests/v28_senior_ab_ui.cjs ENTRY.html senior-ab-result.json
node tests/v27_monitor_navigation.cjs ENTRY.html navigation-result.json
node tests/monitor_ap_channel_recovery.cjs ENTRY.html membrane-result.json --expanded --both
node tests/v27_onboarding_browser.cjs ENTRY.html <Edge executable>
```
