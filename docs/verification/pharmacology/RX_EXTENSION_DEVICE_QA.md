# 药理扩展候选版独立设备回归 / Independent pharmacology-extension device regression
Baseline SHA256 / 基线：`5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c`
Candidate SHA256 / 候选：`6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1`

**设备门槛通过 / Device gates passed**

每张物理 GPU 四轮 ABBA（两轮基线、两轮候选），新建浏览器进程和隔离用户目录；1200×800、DPR1、固定高画质、按需准备。冷开不代表清空操作系统/驱动缓存；rAF间隔和CPU提交时间不是实屏帧率、GPU完成耗时。其他代理在专场停止重负载测试，日常系统任务、温度和电源策略没有强行变更；样本数较小，不宣称总体加速。
Each physical GPU uses four ABBA arms from fresh isolated headless browser processes/profiles, at 1200×800, DPR1, full detail and on-demand setup. Cold does not mean OS/driver cache flushing; rAF intervals and CPU submission do not measure actual display FPS/GPU completion. Heavy peer-agent testing is paused during the session; unrelated background load, thermals and power policy are not controlled. Small sample; no claim of general speedup.

| GPU | Metric | A (ms) | B (ms) | Δ (ms) | Δ (%) |
|---|---|---:|---:|---:|---:|
| RTX 3060 Laptop | 冷开 / startup | 2562.25 | 2556.40 | -5.85 | -0.23% |
| RTX 3060 Laptop | 首超声 / first echo | 409.70 | 422.00 | +12.30 | +3.00% |
| RTX 3060 Laptop | 首传导 / first conduction | 183.75 | 176.45 | -7.30 | -3.97% |
| RTX 3060 Laptop | rAF p95 | 16.10 | 16.25 | +0.15 | +0.93% |
| RTX 3060 Laptop | CPU submit p95 | 12.35 | 12.55 | +0.20 | +1.62% |
| AMD Radeon | 冷开 / startup | 2132.60 | 2448.65 | +316.05 | +14.82% |
| AMD Radeon | 首超声 / first echo | 404.75 | 421.25 | +16.50 | +4.08% |
| AMD Radeon | 首传导 / first conduction | 184.55 | 174.25 | -10.30 | -5.58% |
| AMD Radeon | rAF p95 | 24.05 | 23.15 | -0.90 | -3.74% |
| AMD Radeon | CPU submit p95 | 16.85 | 15.30 | -1.55 | -9.20% |

预设复验线：变慢超过15%且超过对应绝对门槛（冷开100 ms、首切60 ms、帧间隔/CPU提交p95 2.5 ms）。
Predeclared recheck signal: regression >15% and absolute increase >100 ms cold, 60 ms first switch, or 2.5 ms frame/CPU p95.

## 逐项证据 / Evidence by adapter

### RTX 3060 Laptop
Status: paired_checks_passed; UTC start 2026-12-24T15:19:44.756Z; Browser: 159.0.4402.78
- A0: ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002560) Direct3D11 vs_5_0 ps_5_0, D3D11); detail high; presets 36; views [0, 1, 2, 3, 5, 4]; PW {'misses': 2027, 'goodZero': 1836, 'positive': 1853, 'gappedOutputs': 2, 'flowGaps': 669}; audio {'off': True, 'paused': True, 'context': 'running', 'level': 0.5}; requests {'file:': 1}; errors []
  - Buffers: conduction 721×412, phase 0.375, SHA-256 e75a24ca6cdcbc5cc0b4db0778252d05d82964d4d33c0a6437ff884b768b2bb8, values [84, 72.75985606823099, 96.12089024891968]; A4 924×652, phase 0.375, SHA-256 6a82f328cca51ab523e3337c83d25606cc8bfdb81b9810af0a033def05f2e758, values [84, 72.75985606823099, 96.12089024891968]
- B1: ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002560) Direct3D11 vs_5_0 ps_5_0, D3D11); detail high; presets 36; views [0, 1, 2, 3, 5, 4]; PW {'misses': 2027, 'goodZero': 1836, 'positive': 1853, 'gappedOutputs': 2, 'flowGaps': 669}; audio {'off': True, 'paused': True, 'context': 'running', 'level': 0.5}; requests {'file:': 1}; errors []
  - Buffers: conduction 721×412, phase 0.375, SHA-256 e75a24ca6cdcbc5cc0b4db0778252d05d82964d4d33c0a6437ff884b768b2bb8, values [84, 72.75985606823099, 96.12089024891968]; A4 924×652, phase 0.375, SHA-256 6a82f328cca51ab523e3337c83d25606cc8bfdb81b9810af0a033def05f2e758, values [84, 72.75985606823099, 96.12089024891968]
- B2: ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002560) Direct3D11 vs_5_0 ps_5_0, D3D11); detail high; presets 36; views [0, 1, 2, 3, 5, 4]; PW {'misses': 2027, 'goodZero': 1836, 'positive': 1853, 'gappedOutputs': 2, 'flowGaps': 669}; audio {'off': True, 'paused': True, 'context': 'running', 'level': 0.5}; requests {'file:': 1}; errors []
  - Buffers: conduction 721×412, phase 0.375, SHA-256 e75a24ca6cdcbc5cc0b4db0778252d05d82964d4d33c0a6437ff884b768b2bb8, values [84, 72.75985606823099, 96.12089024891968]; A4 924×652, phase 0.375, SHA-256 6a82f328cca51ab523e3337c83d25606cc8bfdb81b9810af0a033def05f2e758, values [84, 72.75985606823099, 96.12089024891968]
- A3: ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002560) Direct3D11 vs_5_0 ps_5_0, D3D11); detail high; presets 36; views [0, 1, 2, 3, 5, 4]; PW {'misses': 2027, 'goodZero': 1836, 'positive': 1853, 'gappedOutputs': 2, 'flowGaps': 669}; audio {'off': True, 'paused': True, 'context': 'running', 'level': 0.5}; requests {'file:': 1}; errors []
  - Buffers: conduction 721×412, phase 0.375, SHA-256 e75a24ca6cdcbc5cc0b4db0778252d05d82964d4d33c0a6437ff884b768b2bb8, values [84, 72.75985606823099, 96.12089024891968]; A4 924×652, phase 0.375, SHA-256 6a82f328cca51ab523e3337c83d25606cc8bfdb81b9810af0a033def05f2e758, values [84, 72.75985606823099, 96.12089024891968]

### AMD Radeon
Status: paired_checks_passed; UTC start 2026-12-24T15:20:29.542Z; Browser: 159.0.4402.78
- A0: ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11); detail high; presets 36; views [0, 1, 2, 3, 5, 4]; PW {'misses': 2027, 'goodZero': 1836, 'positive': 1853, 'gappedOutputs': 2, 'flowGaps': 669}; audio {'off': True, 'paused': True, 'context': 'running', 'level': 0.5}; requests {'file:': 1}; errors []
  - Buffers: conduction 721×412, phase 0.375, SHA-256 f8958421a17d385fe4e6823457232356dafa1e50a9f43082501b9fa3053c4040, values [84, 72.75985606823099, 96.12089024891968]; A4 924×652, phase 0.375, SHA-256 1848c2efa5da8dc483d95762dbc2e535998fb42f16bfc0e7824ef14a136369c9, values [84, 72.75985606823099, 96.12089024891968]
- B1: ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11); detail high; presets 36; views [0, 1, 2, 3, 5, 4]; PW {'misses': 2027, 'goodZero': 1836, 'positive': 1853, 'gappedOutputs': 2, 'flowGaps': 669}; audio {'off': True, 'paused': True, 'context': 'running', 'level': 0.5}; requests {'file:': 1}; errors []
  - Buffers: conduction 721×412, phase 0.375, SHA-256 f8958421a17d385fe4e6823457232356dafa1e50a9f43082501b9fa3053c4040, values [84, 72.75985606823099, 96.12089024891968]; A4 924×652, phase 0.375, SHA-256 1848c2efa5da8dc483d95762dbc2e535998fb42f16bfc0e7824ef14a136369c9, values [84, 72.75985606823099, 96.12089024891968]
- B2: ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11); detail high; presets 36; views [0, 1, 2, 3, 5, 4]; PW {'misses': 2027, 'goodZero': 1836, 'positive': 1853, 'gappedOutputs': 2, 'flowGaps': 669}; audio {'off': True, 'paused': True, 'context': 'running', 'level': 0.5}; requests {'file:': 1}; errors []
  - Buffers: conduction 721×412, phase 0.375, SHA-256 f8958421a17d385fe4e6823457232356dafa1e50a9f43082501b9fa3053c4040, values [84, 72.75985606823099, 96.12089024891968]; A4 924×652, phase 0.375, SHA-256 1848c2efa5da8dc483d95762dbc2e535998fb42f16bfc0e7824ef14a136369c9, values [84, 72.75985606823099, 96.12089024891968]
- A3: ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11); detail high; presets 36; views [0, 1, 2, 3, 5, 4]; PW {'misses': 2027, 'goodZero': 1836, 'positive': 1853, 'gappedOutputs': 2, 'flowGaps': 669}; audio {'off': True, 'paused': True, 'context': 'running', 'level': 0.5}; requests {'file:': 1}; errors []
  - Buffers: conduction 721×412, phase 0.375, SHA-256 f8958421a17d385fe4e6823457232356dafa1e50a9f43082501b9fa3053c4040, values [84, 72.75985606823099, 96.12089024891968]; A4 924×652, phase 0.375, SHA-256 1848c2efa5da8dc483d95762dbc2e535998fb42f16bfc0e7824ef14a136369c9, values [84, 72.75985606823099, 96.12089024891968]

## Scope / 范围
所有成功轮均检验默认关闭新药理实验时的老功能六模块、36预设、固定相位传导及A4逐字节渲染和数值、真实拖动、暂停后恢复播放、隔离静音浏览器WebAudio上下文及调度、PW缺样处理、无页面JS错误/无网络请求。A/B固定态相等是每张卡内检验，不要求不同卡的像素相等。不包括服药状态的视觉/数值标定（另外功能测试）、系统扬声器听感或医学有效性。
Every completed arm checks legacy six modules with the drug lab closed, 36 presets, exact fixed-phase conduction/A4 images and numerical values, pointer drag, playback resume, WebAudio context and scheduling in an isolated muted browser, PW missing-data handling, no page exceptions or remote requests. Exact pixels are compared within each adapter, not across GPU families. Active pharmacology scenarios are tested separately; no claim of auditory, clinical or physiological validation.

Mac、iPhone、iPad 实际 Safari：未测试；没有用 Windows 窄屏或浏览器引擎模拟冒充实体设备。
Physical Safari on Mac/iPhone/iPad: not tested; no emulation substituted.

| Raw report | SHA-256 |
|---|---|
| rx-extension-nvidia-abba.json | `10b005e8510cb1eb8b8656101031f0921310e520a00ac0845e080595d6767577` |
| rx-extension-amd-abba.json | `fd5745e02acb7839bc403ce9320f4aa93e800ee042955b6871e3ff7f14f2a988` |

### Observation near the recheck line / 接近复验线的观察
AMD iGPU cold startup median increased 316.05 ms (+14.82%); the two baseline observations were approximately 2547 and 1718 ms. This substantial run-to-run variation prevents attributing the median increase to the candidate. The predeclared dual threshold was not crossed; repeat cold-start checks in later tests.
AMD 核显冷启动中位值增加316.05 ms（+14.82%），两次基线观测约2547和1718 ms；轮次间变化明显，不能据此归因于候选。尚未越过“双阈值”复验线，后续仍建议观察冷启动。
