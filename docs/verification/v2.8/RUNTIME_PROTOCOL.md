# V2.8 运行时回归协议 / Runtime regression protocol

比较对象是**正式 V2.7 → V2.8**。按文件内容锁定比对，不把 V2.7 内部草稿当作版本。这里检查的是教学软件的数值、传输和显示行为，不证明人体有效性。
Compare **canonical V2.7 → V2.8**, identifying each standalone artifact by its bytes. These are software integrity checks, not clinical validation.

## 检查什么 / What is tested

| 路径 / Path | 判据 / Acceptance criterion |
|---|---|
| 参考态 / Neutral seed | 独立重建 Edge 的中性成人周期解；与保存前种子再积分所得的完整曲线和标量逐项相等。仅匹配版本、数学指纹、来源及中性输入可用。损坏或不支持时走完整收敛。 / Recompute the native periodic reference and complete saved-seed cycle. Require exact arrays/scalars, strict binding, and native fallback on corruption or unsupported runtimes. |
| 预计算 / Prefetch | 真正使用产品的精简传输、Blob Worker、提交与回收，不用整份复制的主线程状态替代。七种主体各连续两搏，另含药物/冠脉及老年 β 控制；逐字段、逐字节对照同步解和十二导联。 / Exercise the actual slim message, Blob Worker, commit and acceptance paths, including two consecutive beats for each of seven presets, pump/coronary cases, and the older β control. Compare all computed fields and ECG to a synchronous solve. |
| 旧结果作废 / Stale work | 在途与已就绪时改主体、在途改 β、就绪后仅改控制签名、撤回早算、重启 Worker。无 Worker 或模拟双核能力时仍同步跨搏；这些回退是注入的能力条件，不代表两台实物。 / Reject obsolete tasks on in-flight/ready subject changes, β/signature switches, and policy changes; recreate after cancellation. Simulated two-core and missing-Worker contexts must still commit accurately. |
| 时间与静音 / Clock and mute | 正向 1 ms 跨 P 保留秒数和历史，倒退限本搏、预览不提交；80 bpm、2×、8 fps 的九次 250 ms 输入提交恰好三搏。以模拟声卡检查原有事件时序，不播放或生成新素材。 / Check actual ±1 ms controls, loop vs live history, multi-boundary and near-boundary time; verify closure/filling event ordering separately with a mock audio clock. |
| 超声和监测 / Echo and monitors | A/B 用同一参考、历史与相位，而非仅固定当前百分比。PW/Q/CW/TDI/M 各自清晰通路一致；挡住的回波留缺测，solver Q 不随遮挡改变。查看原有十项监测、全/空固定与三种布局宽度。 / Match actual beat history, phase and acquisition. Check clear/partial/absent returns, unchanged internal flow, all ten monitor entries, pin persistence and responsive layout. |

## 复现 / Reproduce

在含 Playwright 的 Node 环境用本地浏览器运行；基准和候选均取单文件本体。用系统 Python 3、Node；如用现有托管运行时依赖，请将其目录加入 `NODE_PATH`。以下占位符：`OLD` 正式 V2.7 HTML，`NEW` 待验 V2.8 HTML，`EDGE` 本地 Edge 可执行文件。
Run with Python 3, Node and an existing Playwright installation. `OLD` and `NEW` are the actual offline release files; `EDGE` is the local executable. No sign-in or network is needed.

```text
python tests/v28_release_identity.py OLD NEW
node tests/generate_neutral_reference_edge.cjs --check
python tests/check_neutral_reference_cache.py
node tests/v28_runtime_worker.cjs NEW EDGE
node tests/final_worker_cache_browser.cjs NEW EDGE
node tests/step_transport.cjs
node tests/step_transport_browser.cjs NEW EDGE
node tests/s2_clock.js
node tests/s3_marker_parity.cjs OLD NEW
node tests/s3_auto_default_browser.cjs NEW s3-default.json
node tests/s3_graph_visibility.cjs NEW s3-graph.json --fixed --default-s3=1
node tests/v27_monitor_pins.cjs NEW
node tests/v27_acoustic_spectral.cjs NEW OLD spectra.json
node tests/acoustic_color_visibility.cjs OLD NEW color.json
```

如果任一数值源码或参考构造源码变更使缓存作废，先用 `node tests/generate_neutral_reference_edge.cjs --write` 重新执行真实收敛和完整数组比较，再 `--check` 和构建。不要只换摘要。图形彩色/心音图探针在临时副本中仅将音频数组留空；Worker、静音、默认心音、PW/CW/TDI/M 和导航测试使用实际单文件。
If a bound source changes, explicitly regenerate against the real Edge engine, then check and build. Do not patch the hash alone. Dedicated color/S₃ graph probes use a temporary silent mirror; Worker, default/mute, spectrum and navigation tests use the real standalone file.

**性能 / Performance:** 在同一台机器串行交替运行正式基线与最终候选；固定硬件适配器/驱动后端、分辨率、DPR、画质与控制。报告每臂样本，不把浏览器帧回调称为屏幕实际 FPS，也不外推为 Apple 真机数据。 / Interleave baseline and final builds serially, with matched hardware and rendering configuration. Browser callback times are not measured display FPS or evidence on physical Apple devices.