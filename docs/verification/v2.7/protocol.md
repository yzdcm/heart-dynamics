# V2.7 独立性能验证协议 / Independent V2.7 performance-verification protocol

冻结 V2.6 正式入口（SHA256: 75a20dfb8cb582c9812a03e7dc7e7e6a04f6aea85a6959f80538417919dd7b88）与最终 V2.7 单文件入口。最终候选路径及哈希必须在受测之前记录；所有同机专项测试结束后再跑，不同时启动其他 GPU 基准。
Freeze the official V2.6 entry and the final V2.7 offline entry, recording hashes before and after. Wait for other browser/rendering tests on this laptop to finish.

- 每卡四对 A/B、八个独立进程及浏览器配置，按固定种子平衡随机；同一对子模块与 rAF 测量顺序相同。1280×850 CSS px, DPR 1, high, demand, resting state, 1×. 4 paired trials/8 fresh processes and profiles per hardware adapter.
- RTX 3060 D3D11: seed 251225, gpu=high, DXGI LUID 0,65798, renderer substring RTX 3060. AMD 0x1638 D3D11: seed 251226, gpu=integrated, LUID 0,62468, substring AMD Radeon. Verify actual renderer, not just requested preference; reject software render and cross-arm mismatch.
- 离线 file://，不开音频，不上网，不更改桌面、驱动或全局设置。开始与结束 GPU 引擎计数仅为空闲抽查，非逐臂遥测。每臂 CPU idleProbe 自带预采样，CPU >20% 忙碌臂需标注。 / Offline file://, muted with audio disabled; no machine configuration changes. CPU sampled before each arm. GPU idle snapshots are not continuous telemetry.
- 冷开、可信按钮首切、E-C 菜单打开（V2.6 null）、E-C 实际进入首绘、综合/超声/E-C 的去预热 120 帧回调，主线程 12 次暖解，真实 Worker 12 次暖往返及首往返，61/79/103 bpm 冷参考，JS 堆 3 个阶段。浏览器回调延迟不等于硬件实际屏幕呈现。 / Cold draw, first real-control entry, separate menu click, 120-frame callback sample, main-kernel and worker costs, exact reference tests, JS heap before/after/after GC.
- 回归信号：中位数相对恶化 >15%，超过绝对门槛（冷开100ms、首切50ms、参考40ms、计算/绘制2ms、堆8MiB，或模拟倍率下降15%），超过半数配对同向；不代表统计等效性。 / Predefined practical signal, not a formal equivalence test. Menu-open cost reported separately and cannot be a latency comparison against missing data.
- 若模型基线 cache 因新默认人口参数改变等导致有效工作负载改变，应明确报告，不能以编造或关闭生产验证方式给出“可比”。质量、绘制缓冲区、实际 renderer、稳态参考收敛及有限输出需要确认。 / Explain changed physiological workloads, cache, reference convergence and renderer/quality; do not suppress correctness checks merely to improve timings.
- 使用集成候选中的 tests/repair_performance.cjs 与 windows_adapters.py。JSON 仅放此验证目录，不覆盖历史证据。发生错误保留该次报告；需要重测时使用新文件名并记录原因。 / Preserve failed runs and report rerun reasons. Raw per-arm samples, hashes, selected menu timings, references, worker and integrity results remain in JSON.
