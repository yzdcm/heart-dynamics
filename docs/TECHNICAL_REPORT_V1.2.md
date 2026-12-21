# 心脏动力学 V1.2 技术说明 | Heart Dynamics V1.2 Technical Notes

**简体中文** | [English](#english) · [更新日志 / Changelog](../CHANGELOG.md)

## 版本与教学边界

[心脏动力学 V1.2](../心脏动力学-V1.2.html) 是单个、可离线打开的 HTML（5,341,565 字节），与接受的低性能设备候选逐字节相同。[校验清单](../release.sha256)记录版本与 SHA-256。原版的循环与电活动算法见 [V1 技术报告](TECHNICAL_REPORT.md)，历史修订见 [V1.1 技术增补](TECHNICAL_REPORT_V1.1.md)。本次变更不调整八隔室动力学、瓣膜流量、导联信号、冠脉相对灌注、合成心音、超声物理近似或标注的医学解释。仍是教学模拟，不含患者或真实人体数据，不用于诊断、治疗或个体定量测量。

## 本版实现

| 部分 | 做法与边界 |
|---|---|
| 设置面板 | 六个模块使用同一齿轮入口和设置状态。支持模型画质、资源准备策略、语言和单独重置窗格布局。速度、暂停、心音与模块专用控制仍在原位置。 |
| 自适应画质 | 自动模式在原画质开始。仅对有低模路径的视图，在持续慢帧后试用较少三角面的版本。两个慢窗各至少 1.6 秒；较低开销若不能重复观察到，则恢复高画质并延后重试。有余量时再试高画质。手动高、低不受自动采样切换。 |
| 可见模型 | 低负载仅对允许的可见网格简化索引，包括部分外观心肌和用于提示的图形。不改解剖模型的定义；剖面、近看、透明结构等情形仍受保护，血管、瓣膜及超声关键结构保留。不会降低画布分辨率、采样精度或加入主动帧率上限。 |
| 离屏绘图 | 自动或手动低负载时，移出可见区且超出 144 CSS 像素预留带的三维视窗、12 导联、单搏心电或 Wiggers 图可暂停绘制。页面使用滚动、交叉和尺寸变化标记来复查矩形位置。回到预留带即用当前相位绘制，计算、播放时钟与读数不暂停。显式高画质、超声、打印和浏览器捏合缩放绕过节省路径；浏览器不支持所需观察器时保留完整绘制。 |

## 同机比较与限制

以设置面板候选（SHA-256 `88d438092cd4f1f352e403abe5d46682529bcbe4b22e27885df0897137cc1ccf`）为对照，**同档位**比较本次离屏绘图。数字不能解释为从公开 V1.1 起所有性能变动的总和。

Windows Edge 159（D3D11）、实际 AMD Radeon Graphics 核显，390 × 760 CSS 像素、DPR 2，不限制 CPU 速度。两版各测试两轮，顺序旧、新、新、旧。数值是各轮 p95 的中位，不是实际显示器帧率。

| 综合联动、全部图层 | 相邻渲染回调间隔 p95 | 主线程播放循环 p95 |
|---|---:|---:|
| 心脏画面可见 | 24.3 → 21.3 ms | 16.5 → 11.3 ms |
| 滚到 Wiggers 图表、心脏离屏 | **30.3 → 18.2 ms** | **18.1 → 8.8 ms** |
| 滚回心脏画面 | 27.3 → 21.3 ms | 17.9 → 11.0 ms |

图表可见的两个约 2.1 秒的采样窗口，离屏心脏绘图分别由 100 / 95 次降至 0 / 0 次。两次新版回屏的首幅绘图都显示正确相位，与同相位的旧版像素一致。另对六模块共 20 个固定状态做同档位抽测，20 幅模型图、6 幅右侧超声、42 幅可见二维图表逐像素一致，所比较的数值序列、机位、标签及合成心音数据相同。这不是全设备或全角度验证。

宽屏 DPR 1 的综合联动基本持平。宽屏 DPR 2 在有其他后台任务并行的探索性测试中出现变慢信号（帧间隔 p95 27.25 → 30.35 ms；拖动至主线程提交 p95 16.35 → 20.15 ms），不能归因于单一因素，也不承诺宽屏提速。窄屏是在 Windows 上调整视口，并未在手机或 macOS 实测。降低三维画布分辨率的实验未纳入本版。

<a name="english"></a>
## English

### Version and educational limits

The [V1.2 standalone HTML](../心脏动力学-V1.2.html) is 5,341,565 bytes and matches the accepted low-power candidate byte for byte. See [release checksums](../release.sha256). The [V1 technical report](TECHNICAL_REPORT.en.md) covers the underlying model, and the [V1.1 addendum](TECHNICAL_REPORT_V1.1.md#english) covers previous changes. V1.2 does not retune the eight-compartment circulation, valve flow, ECG, relative coronary perfusion, synthesized heart sounds, ultrasound approximations or anatomical interpretation. This educational simulation uses no patient or real human data and is not for diagnosis, treatment or individual quantitative measurements.

### Implementation

| Area | Behavior and safeguards |
|---|---|
| Settings panel | The same gear and settings state are available across all six modules. The panel covers model quality, resource preparation, language and viewport-layout reset. Speed, pause, heart sounds and module tools stay where they were. |
| Adaptive quality | Auto starts at full detail. On eligible views, two consecutive slow measurement windows of at least 1.6 seconds can trigger a trial of a lower-triangle rendering path. If there is no repeatable benefit, it returns to High and backs off. It also probes High again when there is headroom. Manual High and Low do not switch automatically. |
| Visible model | Low reduces only selected eligible mesh indices, such as parts of the myocardial exterior and explanatory graphics. Sections, close views and transparent structures remain protected where the simplified representation is unsuitable. Vessels, valves and key ultrasound structures are preserved. The build does not lower canvas resolution, change numerical sampling or impose a frame-rate cap. |
| Offscreen painting | Auto or manual Low can skip painting the 3D view, 12-lead ECG, single-beat ECG or Wiggers diagram when the panel is outside the viewport plus a 144 CSS-pixel margin. Scroll, intersection and resize signals invalidate the visibility decision. Panels draw the current phase on return; the solver, playback clock and readings continue. Explicit High, ultrasound, printing and browser pinch zoom bypass this path. Browsers without the required observers retain full painting. |

### Same-machine tests and limits

The prior Settings candidate (SHA-256 `88d438092cd4f1f352e403abe5d46682529bcbe4b22e27885df0897137cc1ccf`) was the like-for-like comparator for offscreen painting at the same quality setting. These results are not a cumulative speedup over public V1.1.

Windows Edge 159, Direct3D11, hardware AMD Radeon integrated graphics; CSS viewport 390 × 760 at DPR 2; no CPU throttling. Both builds ran twice in old, new, new, old order. Figures are medians of per-run p95 values, not displayed FPS.

| Integrated view, all layers | Render-callback interval p95 | Main-thread playback callback p95 |
|---|---:|---:|
| Heart visible | 24.3 → 21.3 ms | 16.5 → 11.3 ms |
| Wiggers chart visible, heart offscreen | **30.3 → 18.2 ms** | **18.1 → 8.8 ms** |
| Return to the heart | 27.3 → 21.3 ms | 17.9 → 11.0 ms |

Over the two roughly 2.1-second chart-visible sample windows, offscreen heart draws fell from 100 / 95 to 0 / 0. Both new-build returns drew the current phase in the first visible update, matching the prior build pixel for pixel at the same phase. Across 20 same-tier fixed states in six modules, all 20 main model images, six right-hand ultrasound images and 42 visible 2D chart captures matched exactly. The compared numerical traces, camera pose, labels and synthetic heart-sound data also matched. This is a sample, not proof for every device or view.

Wide DPR 1 integrated rendering was essentially unchanged. Exploratory wide DPR 2 timing worsened during concurrent background activity (render-callback p95 27.25 → 30.35 ms; drag-to-main-thread submission p95 16.35 → 20.15 ms). That does not isolate the cause and does not support a general wide-screen speedup claim. The narrow layout was emulated on Windows; there was no physical phone or macOS test. A separate experiment reducing 3D resolution was not included.
