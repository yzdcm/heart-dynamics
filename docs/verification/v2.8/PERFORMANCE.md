# V2.8 性能对照 / Performance comparison

**结论 / Finding.** 默认参考成人、同画质下，两卡的综合 p95 都约 16.3 ms。自然播放中，RTX 超声 p95 从 24.40 增至 32.15 ms；AMD 为 24.50 → 24.45 ms。不能把这次 RTX 尾延迟一笔带过，也不能说普通帧都慢了。固定同一心搏、相机、声束与缓冲后的额外 RTX 重放 p95 为 **27.95 → 27.65 ms**（逐对差：+0.10 / -6.90 / +6.30 / -0.40 ms）。同轨迹复测未稳定重现 RTX 的 p95 增幅，未找到值得改动的明确热路径；AMD 首次 Worker 往返的主试验信号也未稳定重现。

Both GPUs kept approximately 16.3 ms combined-mode p95. Natural playback flagged the RTX echo tail, not its median or a cross-adapter effect. A separate exactly matched replay is reported alongside, not substituted for the initial result. The equal-trajectory check did not reproduce a consistent RTX p95 slowdown; no specific hot-path change is justified by these data. The AMD fresh-Worker result also received a separate repeat. These are browser callback/CPU submission times, not display-present FPS.

## 主试验：正式 V2.7 → 最终 V2.8 / Primary release-to-release comparison

- **A** `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e`；**B** `81493c5c4dc3b886481918da780eeacc8e9e0bb0d943fb57ce21bd543453ae9d`，真实离线单文件。每卡各 4 对，AB/BA 平衡；每臂新 Edge 159.0.4402.78 进程和临时配置。每模块预热后记录 90 个自然回调（89 个相邻间隔）；表格是各臂统计量的中位数，单位 ms。 / Four balanced pairs per real adapter, fresh isolated process/profile, 90 native callbacks per scene. Tables report medians of arm-level statistics, in milliseconds.
- AMD Ryzen 7 5800H，Windows；实际 NVIDIA RTX 3060 Laptop (0x2560) 及 AMD Radeon (0x1638)，均为 D3D11。1280×850 / DPR 1 / High；自然 1×、以按需计算控制主试验；同一人群的数值内核在第 4 搏、同相位、相同 EC 末态与容积测时。 / Real hardware renderers verified, matched resolution/detail; 1× natural play, demand policy, and strictly matched kernel anchors. CPU pre-arm samples are not continuous GPU telemetry.
- 跑法 / Runner: `tests/repair_performance.cjs --matched-kernel=1 --pairs=4 --frames=90`（需提供两文件、Edge、`--adapter-luid`、显卡及输出路径，见脚本头注）；RTX seed 1225281，AMD 1225282。阈值 / Screening: >15% and over metric-specific absolute floor in the median; slower in the majority of paired arms. An alert is a screening signal, not proof of a cause.

| 指标（ms）/ Metric | RTX 3060 · V2.7 → V2.8 | AMD Radeon · V2.7 → V2.8 |
|---|---:|---:|
| 冷开至首个可用绘制 / Cold usable draw | 2796.10 → 2721.95 | 2189.75 → 2393.20 |
| 首次超声 / First echo draw | 515.95 → 513.85 | 477.55 → 472.85 |
| 首次 E–C 绘制 / First E–C draw | 33.20 → 34.35 | 29.90 → 29.80 |
| 综合 rAF p95 / Combined rAF p95 | 16.40 → 16.35 | 16.30 → 16.35 |
| 超声 rAF p50 / Echo rAF p50 | 16.15 → 16.20 | 16.00 → 16.10 |
| 超声 rAF p95 / Echo rAF p95 | 24.40 → 32.15 | 24.50 → 24.45 |
| 超声提交 p95 / Echo submission p95 | 24.10 → 27.15 | 21.60 → 23.20 |
| E–C rAF p95 / E–C rAF p95 | 24.20 → 16.55 | 20.10 → 16.50 |
| 相同输入主线程 p50 / Matched main-thread p50 | 4.70 → 4.95 | 4.52 → 4.70 |
| 首次 Worker 往返 / First Worker round trip | 71.00 → 67.40 | 70.50 → 82.20 |
| 热 Worker 往返 p50 / Warm Worker round trip p50 | 8.67 → 7.70 | 6.93 → 6.57 |

超声回调 >33.33 ms：RTX 2.25% → 3.37%，AMD 2.25% → 2.25%。三个模块的模拟时间/墙钟比两版均约 1.000。首测 RTX 超声 p95 逐对差 +6.80 / +7.20 / +8.50 / -0.10 ms；上述 4 对中有两对 B 多提交一个自然搏。 / The main echo signal is a tail, not a median-rate collapse. A different callback schedule can also cross a different number of beat boundaries.

## 两个信号的追查 / Independent signal checks

**RTX 超声。** 每臂 20 个暖机回调后，240 个连续回调重放**同一串** 60 Hz 模拟时刻，并非强行让真实 GPU 以 60 fps 显示。4 对均验证始末电活动、容积、心搏序号一致；器官尺度 [1, 1, 1]、相机、波束、定位缓冲 [359, 261]、扫描缓冲 [924, 652] 均匹配。每臂跨 6 搏，频谱缓存对象替换 6 次，参考缓存计数未增加。初次预检查发现切入时定位缓冲由 359×277 变为 359×261，因此不把变更布局的预检当结果；正式重放锚定 20 个暖机回调后的尺寸。 / In this controlled replay the simulated trajectory, drawing buffers, beam/organ/camera and spectral rebuild counts were matched. A layout-settling pilot was rejected before comparison. Neither model features nor rendering quality were reduced.

| 固定输入 / Matched inputs (ms) | RTX V2.7 → V2.8 |
|---|---:|
| 回调 p50 / Callback p50 | 16.20 → 16.10 |
| 回调 p95 / Callback p95 | 27.95 → 27.65 |
| 回调 p99 / Callback p99 | 48.25 → 47.50 |
| 应用提交 p95 / Submission p95 | 22.50 → 23.15 |

重放期间每秒硬件读数范围（低 → 高；系统级）：V2.7 CPU [10.6, 25.7]%、GPU [0.0, 19.0]%、核心频率 [1425.0, 1425.0] MHz、温度 [77.0, 77.6] °C；V2.8 CPU [10.3, 22.3]%、GPU [0.0, 19.0]%、频率 [1425.0, 1425.0] MHz、温度 [77.0, 77.5] °C。频谱和缓存没有额外失效证据；采样不能证明没有调度噪声或短时尖峰。 / Sampled system loads, clocks and temperatures are recorded, not per-function profiling or proof that no transient spikes occurred.

**AMD 首次 Worker。** 主试验 70.50 → 82.20 ms。以相同第 4 搏、4 对新进程、每臂 6 个真正新建的 Worker 复测；自然首往返包含解析、求解、排队和克隆，不等于 UI 阻塞。每进程第一个 Worker：63.90 → 63.80 ms；六个新 Worker 各自首请求的臂内中位数：51.82 → 52.27 ms；同 Worker 的立即第二请求：27.15 → 27.53 ms。 / The primary startup alert did not repeat consistently in 48 fresh Workers (96 requests); the speculative path never needs to block the UI.

## 输入稿 → 打磨候选 / Author-input to polished candidate

这是同一开发版的内部性能对照，并非额外正式版本。RTX 两对 AB/BA、同画质和同数值锚点，原始 V2.8 SHA `b24310741abaefa1d48ddbfbd7f239ff2b4cb96617546fbcb6b0eca6fe08ed63`。冷启动 2719.95 → 2647.30 ms、综合 p95 16.20 → 16.10、超声 p95 24.30 → 27.75（逐对差 0.00 / +6.90 ms）、E–C p95 23.35 → 16.35、同步内核 p50 4.85 → 5.08 ms。 / Two pairs are a sanity check, not an equivalence study or a claim that polishing made every path faster.

**范围 / Limits:** 一台机器，两块实际 GPU，同一版离线 Edge；未清驱动/系统文件缓存，独立临时进程不等于冷机。未测试真实 iPhone/iPad 或 Safari；不能据此推断临床有效性、平台普适性或平均可呈现 FPS。 / Single machine, two real adapters, one offline browser version. No physical Apple hardware, driver-cache flush or universal frame-rate claim.

原始数据 / Raw: [RTX 主对照](perf-rtx.json) · [AMD 主对照](perf-amd.json) · [原稿对照](perf-raw-rtx.json) · [同轨迹超声](echo-rtx-settled.json) · [冷 Worker 重复](worker-amd.json). 复测 / Follow-up scripts: `tests/v28_echo_replay_perf.cjs`, `tests/v28_worker_startup_perf.cjs`（输入正式基线、最终版、本地 Edge、DXGI LUID、显卡名称、输出 JSON；可用 `tests/windows_adapters.py` 查 LUID）。
