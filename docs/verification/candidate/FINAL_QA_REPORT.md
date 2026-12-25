# 改进候选版独立 QA / Independent candidate QA
冻结成品 / Candidate SHA256: `5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c`
V2 对照 / Baseline SHA256: `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7`
测试于 2026-12-24 22:43–22:45 (UTC+8), 实际笔记本 / Actual laptop: AMD Ryzen 7 5800H, Edge 159.0.4402.78.

## 判定 / Verdict
**软件数值、默认状态像素、同机双 GPU 功能及预设性能门槛通过。** 未做临床/独立外部生理验证；真实 Safari（Mac/iPhone/iPad）未测。
**Software numerical checks, matched default image buffers, functionality and predeclared performance gates passed on both actual laptop GPUs.** No clinical/external physiology claim. Physical Safari on Mac/iPhone/iPad not tested.

## 专场性能 / Serial matched performance (ms)
每张卡 A-B-B-A，四次新建浏览器和隔离数据目录；1200×800 DPR 1；实际 Direct3D11；高画质按需；每轮取固定 90 个播放绘制时间戳（89 个间隔），表中为各版本两轮指标中位。没有清空 OS 文件/驱动缓存。先后交错执行同一脚本，其他代理在专场停下测试，用户日常后台程序仍未干预；未固定温度、电源或逐项背景负载，不宣传总体加速。
For each GPU: ABBA, four isolated headless browser processes/profiles; 1200×800 DPR 1; actual D3D11, full detail/on demand. 90 captured drawing timestamps (89 intervals) per arm, with median of the two per-variant observations. OS/driver caches not purged. Other agents paused heavy work; unrelated background tasks and thermals/power were not controlled. Do not claim a global speedup. rAF and CPU submission are not physical display FPS or GPU completion.

| GPU | Metric | V2 A | Candidate B | B−A | Relative |
|---|---|---:|---:|---:|---:|
| RTX 3060 Laptop | 冷开 / Startup | 2474.20 | 2221.20 | -253.00 | -10.2% |
| RTX 3060 Laptop | 首超声 / First echo | 398.10 | 457.35 | +59.25 | +14.9% |
| RTX 3060 Laptop | 首传导 / First conduction | 174.00 | 173.55 | -0.45 | -0.3% |
| RTX 3060 Laptop | 稳态 rAF p95 | 23.80 | 16.10 | -7.70 | -32.4% |
| RTX 3060 Laptop | CPU submit p95 | 17.35 | 13.55 | -3.80 | -21.9% |
| AMD Radeon 0x1638 | 冷开 / Startup | 2145.65 | 2075.10 | -70.55 | -3.3% |
| AMD Radeon 0x1638 | 首超声 / First echo | 421.55 | 399.35 | -22.20 | -5.3% |
| AMD Radeon 0x1638 | 首传导 / First conduction | 174.80 | 174.40 | -0.40 | -0.2% |
| AMD Radeon 0x1638 | 稳态 rAF p95 | 20.35 | 16.35 | -4.00 | -19.7% |
| AMD Radeon 0x1638 | CPU submit p95 | 14.85 | 14.05 | -0.80 | -5.4% |

预设阈值为相对恶化超过15%且绝对恶化大于给定值（冷开100ms、首切60ms、稳态/提交p95 2.5ms）才需复测。在这两组均未触发。独显首超声约+59.25ms/+14.88%，接近门槛，建议后续持续观察，不描述为无任何变慢。没有低端手机/实屏 FPS 证据。
The predeclared recheck thresholds require both >15% regression and an absolute increase over the relevant floor (100 ms startup, 60 ms first switch, 2.5 ms steady/submit p95). Neither GPU crossed them. Discrete-GPU first echo was ~59.25 ms / +14.88% slower, near the threshold; keep monitoring. No low-end phone/display-present evidence.

## Functional scope / 功能范围
每张卡四轮各含全部六模块、36预设计数、A4 924×652 灰阶、传导 721×412 实际 GL buffer；两种固定相位0.375、同机位及生理值在同一卡的所有四轮逐字节相同。两卡渲染器不同，不要求跨GPU图像bit一致。仅针对默认为旧模型/新功能关闭，此证据不替代新功能物理正确性。8/8 均完成真实旋转指针输入，暂停/恢复播放、独立进程静音条件下WebAudio上下文和心音调度开关、无JS异常、每轮一个 file: 请求，无HTTP、HTTPS、WS等。PW默认原始失窗2027样本保持缺测（其中669正流）；有效零1836、非零1853；两个失窗射血窗不报告VTI。
All eight arms passed six-mode loads, atlas count 36, A4 gray 924×652 and conduction 721×412. For each GPU separately, the two fixed buffers at phase 0.375 matched exactly across all four runs, along with pose and physical outputs. Different GPU families need not share identical pixels. This covers default/opt-in-off behavior, not every enabled mode. Actual pointer drag, playback resume, WebAudio scheduling and switch logic in a muted isolated test browser, no JS errors; one file: request per arm and no HTTP(S)/WS(S). PW missing samples: 2027 (669 underlying positive flow); 1836 valid zeros, 1853 valid nonzeros, and two gapped ejection windows had no VTI.

## Exact built-worker numerical gates / 成品数值门槛
默认 288 搏/441,860 步，左右净收支最大误差分别 3.695e-13/2.842e-13 mL；左288、右262搏可直接比较射血量，另26搏同期三尖流入而返回null。八室全环最大漂移 4.320e-12 mL。55/80/125 bpm h→h/2→h/4 均收敛，最后细化最大终末容积差 0.010965 mL，平均主动脉压力最大差 0.002688 mmHg。
Default 288 beats / 441,860 steps: LV/RV net closure ≤3.695e-13/2.842e-13 mL; 288 left and 262 right outlet-only windows, remaining 26 RV cases null owing to concurrent filling. Eight-store drift ≤4.320e-12 mL. At 55/80/125 bpm two successive refinements contract; max finest-grid endpoint delta 0.010965 mL, mean Ao pressure delta 0.002688 mmHg.
组合 432 搏/597,200 步：冠脉288搏、双室力学324搏、药理360搏，三者同时180搏；72次启用与72次退出冠脉守恒支路；最大十储库总量误差 4.320e-12 mL。最小冠床储血 -1.321e-18 mL（浮点舍入）；同压储备3次及阻力调节方向144次通过。0 次外推标志，限于这个测试矩阵。
Combined exact HTML: 432 beats / 597,200 steps; coronary 288, mechanics 324, drugs 360, all simultaneously active 180; 72 coronary enable and 72 disable events. Max ten-store drift 4.320e-12 mL. Minimum storage -1.321e-18 mL (floating-point roundoff); 3 matched reserve and 144 regulator direction checks. 0 extrapolation flags in this specific matrix.

## Raw files / 原始证据
| File | SHA-256 |
|---|---|
| final-nvidia-abba-1.json | `44cf98217ab7b7341d77757ec7f759ea614d7a96adf059e74a4182c6edca053f` |
| final-amd-abba-1.json | `53c107b852e8f6256ab9bd651734f726d938646c71649543db55a3d8bcdc52d2` |
| final-combined-circuit.json | `05a105d58fb42e61673b6d16721ecbfdbfbadba0c8293af6fe558a27de0f46af` |
| final-default-kernel.json | `d1be85a54691c8a0fcf39a29ce8b9d0a2d56cbcd08ef37c854a3668698cdba17` |
