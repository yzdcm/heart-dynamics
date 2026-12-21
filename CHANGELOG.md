# 心脏动力学更新日志

**简体中文** | [English](#english)

## V1.2 · 2026-12-21

- **新增设置面板**：六个模块共用齿轮入口，集中调整模型画质、资源准备、语言和窗格布局复位。
- **新增自适应低负载**：默认自动，也可锁定高画质或低负载。仅在适合的视图简化部分绘制；自动／低负载下，远离屏幕的心脏和若干监护图表不再无谓地重绘。滚回时显示当前心搏。未降低分辨率，也未改动生理求解、心音或超声。
- **验证范围**：Windows Edge 的实际 AMD 核显，390 × 760 CSS 窄屏、DPR 2。在综合联动中，滚到 Wiggers 图表时，回调间隔 p95 从 30.3 ms 降至 18.2 ms（与前一设置候选同档位对比）。宽屏不保证更快，未在手机实测。见 [V1.2 技术说明](docs/TECHNICAL_REPORT_V1.2.md)。

## V1.1 · 2026-12-19

### 显示与交互
- **综合联动**：仅显示大血管的外观视图不再误用冠脉视图的淡化规则，降主动脉和下腔静脉不再被错误地渲染为半透明。没有改动网格，也没有封闭正常管腔。
- **结构与血流**：在外观、剖面和透视间切换时保留当前转角、平移和缩放，方便用同一角度比较；仍可手动回到正面。
- **超声 M 型**：退出 M 型或超声视图后不再用回返时的一帧补画空档，未采样区保留空白。
- **图谱与教学**：再次打开图谱时保留章节和滚动位置；压力–容积环和 Wiggers 图的等容期说明对照同一搏，并改善部分控件的键盘操作和可访问标签。

### 读数解释
- 若本搏射血窗出现三尖瓣与肺动脉瓣同时前向流，且既有判据判定右室每搏量不可直接比较，提示在移开光标后仍保留。此时不能用右室容积降幅直接替代肺动脉流出量。此项只修正提示，不调整求解器或把极端模拟校准为临床状态。

### 验证与边界
- V1.1 HTML 与通过复验的 R4 字节相同。Windows Edge／RTX 3060 Laptop（D3D11）验证了六个模块、同角切换及指定 A4／IVC 对照；所测 CPU 提交中位数为 4.50 → 4.50 ms（R3 → V1.1），不代表屏显帧率或跨设备提速。
- V8 与 JavaScriptCore 各 288 搏的数值结果与 R3 一致；指定同设置、同相位的超声灰阶和彩流对照一致。上述结果不是全设备、全角度或临床验证。
- 旧截图中主动脉附近疑似透空未能按原机位和时相精确复现，本版不把它列作已修复。

## V1

首次公开发布。原版可从 [V1 固定归档](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e) 取得；原 HTML 保持不变。

<a name="english"></a>
## English

### V1.2 · 2026-12-21

- **Settings panel:** One gear across all six modules brings together model quality, resource preparation, language and viewport-layout reset.
- **Adaptive lower-load mode:** Auto by default, with manual High and Low. Only eligible rendering uses simplified meshes. Auto and Low skip unnecessary painting of the offscreen heart and selected charts, then show the current phase when they return. Canvas resolution, the solver, heart sounds and ultrasound are unchanged.
- **Evidence:** On actual AMD integrated graphics in Windows Edge at a narrow 390 × 760 CSS viewport and DPR 2, scrolling to the Wiggers diagram in the integrated view changed p95 render-callback intervals from 30.3 to 18.2 ms against the prior Settings candidate at the same quality. Wide-screen gains are not guaranteed, and no physical phone was tested. See the [V1.2 technical notes](docs/TECHNICAL_REPORT_V1.2.md#english).

### V1.1 · 2026-12-19

#### Display and interaction

- **Integrated view:** The great-vessels-only Surface view no longer inherits the coronary overlay’s fading rules. The descending aorta and inferior vena cava are no longer erroneously translucent. Neither the meshes nor normal vessel lumens were changed.
- **Structure & Flow:** Switching between Surface, Section and Transparency preserves rotation, pan and zoom for comparison at the same angle. The explicit front-view reset is still available.
- **Ultrasound M-mode:** Returning to M-mode after leaving it or the ultrasound view no longer backfills gaps using the first frame after return. Unsampled intervals stay blank.
- **Atlas and teaching:** Reopening the atlas retains the chapter and scroll position. The isovolumetric exercises in the pressure–volume loop and Wiggers diagram use the same beat. Selected keyboard interactions and accessible labels were improved.

#### Interpreting values

- If the tricuspid and pulmonary valves show simultaneous forward flow during ejection and the existing rule marks RV stroke volume as noncomparable, the explanation remains visible after moving the cursor away. Do not substitute the drop in RV volume for pulmonary outflow. This changes the explanation, not the solver or calibration of extreme scenarios.

#### Verification and limits

- The V1.1 HTML matches the retested R4 artifact byte for byte. Windows Edge with RTX 3060 Laptop GPU (D3D11) covered all six modes, pose retention and selected A4/IVC comparisons. Median CPU submission time was 4.50 → 4.50 ms (R3 → V1.1); this is not display frame rate or evidence of a cross-device speedup.
- Results across 288 beats each in V8 and JavaScriptCore matched R3. Selected matched-settings, matched-phase grayscale and color ultrasound comparisons agreed. This is not all-device, all-angle or clinical validation.
- A suspected see-through area near the aorta in an older screenshot could not be reproduced at the exact original camera pose and phase. It is not listed as fixed.

### V1

Initial public release. The original HTML remains unchanged in the [pinned V1 archive](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e).
