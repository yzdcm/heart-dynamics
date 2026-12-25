# 默认双室机械优化独立核显试验 / Default mechanics optimization: independent iGPU trial
Unoptimized A / 对照: `49ece47ff2a5b9385aabcca4b03368c7fb9e343d140d0399d60a68488380efcc`
Optimized B / 优化: `60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732`

**配对功能与预设性能门槛通过；本轮慢帧改善，但未证明冷启动或CPU普遍加速。**
**All paired functional and predeclared performance gates passed; slow-frame signal improved in this round, but no general startup/CPU speedup is established.**

同一实际 Windows AMD Radeon 0x1638 D3D11 核显，Ryzen 7 5800H，Edge 159.0.4402.78；1200×800/DPR1高画质、按需准备，两者真实默认3、成人参考及声窗关闭。四个隔离新进程ABBA，每轮90绘制回调时间戳，89间隔。其他代理暂停重负载；系统缓存、用户程序、温度、电源设置未强行干预。不是实屏FPS或GPU完成时间。
Same real Windows Radeon 0x1638 D3D11 iGPU, Ryzen 7 5800H, Edge 159.0.4402.78. 1200×800/DPR1, full quality and on-demand preparation, both actual default mode3, reference adult and acoustic-window off. ABBA four fresh processes; 90 frame timestamps/89 intervals per arm. Peer heavy workloads paused; no forced changes to OS caches/apps/thermals/power. Callback intervals are not actual display FPS or GPU completion.

| Metric | A ms | B ms | Δ ms | Δ % |
|---|---:|---:|---:|---:|
| Cold startup | 2016.85 | 2269.10 | +252.25 | +12.51% |
| First echo | 431.50 | 435.40 | +3.90 | +0.90% |
| First conduction | 166.05 | 173.60 | +7.55 | +4.55% |
| Steady rAF p95 | 19.95 | 16.35 | -3.60 | -18.05% |
| CPU submission p95 | 14.00 | 13.75 | -0.25 | -1.79% |

| Arm | Cold ms | Echo ms | Conduction ms | rAF p95 ms | Normal-frame CPU n/p50/p95/max ms | New-beat CPU n/p50/p95/max ms |
|---|---:|---:|---:|---:|---|---|
| A0 | 2277.80 | 473.90 | 167.10 | 23.60 | 88/11.15/14.80/27.00 | 2/23.90/26.10/26.10 |
| B1 | 2266.50 | 477.50 | 177.50 | 16.60 | 88/10.85/12.90/15.40 | 2/23.75/26.40/26.40 |
| B2 | 2271.70 | 393.30 | 169.70 | 16.10 | 88/11.10/13.70/24.40 | 2/19.40/21.90/21.90 |
| A3 | 1755.90 | 389.10 | 165.00 | 16.30 | 88/10.80/12.80/14.40 | 2/17.85/19.30/19.30 |

普通帧共每版176帧，中位CPU提交 A10.95→B11.00ms；换搏帧每版只有4帧，中位20.50→21.50ms。仅幅度小，样本不足以判定换搏加速。原始版两次rAF p95为23.6/16.3ms，优化版16.6/16.1ms；有改善信号但仍需跨设备和多次验证。冷开A2278/1756ms差异大，B2267/2272ms，不宣称优化加速冷启动。未触发同时>15%及绝对门槛的恶化复验线。
Each arm has 176 pooled within-beat draws, median CPU A10.95→B11.00ms. Only four beat-publish frames per variant, median20.50→21.50ms. Too few to infer beat-publish acceleration. A rAF p95 23.6/16.3ms, B16.6/16.1ms: favorable signal only. Cold A2278/1756ms varies materially, B2267/2272ms; no startup speedup claim. No metric crossed the joint >15% and absolute regression gates.

4/4六模块、36预设、固定相位三维传导与A4跨版物理值/像素逐位一致；拖动、播放、缺样、WebAudio调度、双语开关、场景/默认复位均通过；每轮仅file:请求，无JS错误。
All four arms passed six views, 36 presets, exact fixed-phase physical values and image pixels across versions, drag, playback, missing sample treatment, WebAudio scheduling, bilingual controls, scenario and reset. Only file: request; no JS exceptions.

仅本轮AMD实机；未实测优化成品独显与Apple Safari。其他GPU此前结果仅对其各自原始冻结版本有效。
One AMD round only; optimized artifact not measured on a discrete GPU or actual Apple Safari. Earlier adapter results belong to their own frozen builds.

Raw JSON / 原始数据: mechanics-optimizer-amd-abba-1.json SHA256 `12dab4d6668bc5869eab1fecc8ab384359e2a465df55f3d2a55f9cd2d7585ea6`
