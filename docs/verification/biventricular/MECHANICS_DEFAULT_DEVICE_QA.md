# 默认双室机械整合：独立双显卡验收 / Default biventricular mechanics: independent dual-GPU QA
Previous / 基线: `6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1`
Candidate / 候选: `49ece47ff2a5b9385aabcca4b03368c7fb9e343d140d0399d60a68488380efcc`

**功能全部通过；同 mode3 性能部分门槛触发，真实默认启动直接进传导的专项未复现。**
**All functionality passed. Some same-mode performance gates triggered; the targeted real-default first-conduction check did not reproduce the delay.**

测试在 2026-12-25 同一 Windows 笔记本（Ryzen 7 5800H，Edge 159.0.4402.78，NVIDIA RTX 3060 Laptop D3D11 / AMD Radeon 0x1638 D3D11）上顺序完成。其他代理按约停下重负载；没有强制关闭用户其他程序、改变电源/显示/音量、固定热状态或清系统缓存。1200×800、DPR1、固定高画质、按需准备；音频仅隔离浏览器进程静音。
Tests on 2026-12-25 used the same Windows laptop (Ryzen 7 5800H, Edge 159.0.4402.78, real RTX 3060 Laptop and AMD Radeon 0x1638 D3D11). Peer agents paused heavy tests. Other user processes, power/display/volume settings, OS caches and thermals were not forcibly changed. Full detail, on-demand preparation, 1200×800 DPR1; audio muted inside test processes only.

## 1. Full paired protocol / 完整同机制协议
每个GPU先ABBA后反序BAAB，一共8个新浏览器进程（4个A、4个B），各取90帧绘制时间戳（89间隔）。冷开比较旧默认mode0与新默认mode3，是实际默认产品路径，并非同机制算法性能。重模块首切/稳态使用实际mode3：A经真实开关启用两项、使用原按钮逐搏到各自休息稳态；B本身已默认开启及稳定。两版休息参考与过去状态不同，固定帧要求机位/相位/画质/尺寸一致；同GPU同版本结果逐臂图像哈希和数值一致。rAF是绘制回调间隔而非实屏FPS；CPU提交时间也不代表GPU完成。每轮中位汇总，不把异常删掉。
Each GPU runs four fresh browsers per round, ABBA then BAAB (four A and four B total; 90 timestamps, 89 playback intervals per arm). Startup compares actual defaults 0→3 and is not an equal-mechanism algorithm comparison. Heavy-module switching/playback uses actual mode3 after settling each version by its native controls. The old A needs additional beats to settle after switching; B starts from its own mode3 reference. Compare camera/phase/detail/buffer dimensions across A/B; demand exact hashes and values only within each version/GPU. rAF and CPU draw-submission are not display FPS or GPU-completion measurements. Preserve all raw runs.

| GPU/round | Metric | A ms | B ms | Δ ms | Δ % | Trigger |
|---|---|---:|---:|---:|---:|:---:|
| nvidia ABBA | Startup (different actual defaults) | 2524.70 | 2655.10 | +130.40 | +5.16% | no |
| nvidia ABBA | First echo | 396.10 | 401.30 | +5.20 | +1.31% | no |
| nvidia ABBA | First conduction | 171.00 | 236.50 | +65.50 | +38.30% | YES |
| nvidia ABBA | Steady rAF p95 | 16.10 | 16.20 | +0.10 | +0.62% | no |
| nvidia ABBA | CPU submit p95 | 12.25 | 12.60 | +0.35 | +2.86% | no |
| nvidia BAAB | Startup (different actual defaults) | 2604.35 | 2292.35 | -312.00 | -11.98% | no |
| nvidia BAAB | First echo | 407.40 | 459.95 | +52.55 | +12.90% | no |
| nvidia BAAB | First conduction | 173.50 | 229.50 | +56.00 | +32.28% | no |
| nvidia BAAB | Steady rAF p95 | 16.30 | 16.45 | +0.15 | +0.92% | no |
| nvidia BAAB | CPU submit p95 | 12.80 | 15.15 | +2.35 | +18.36% | no |
| nvidia all | Startup (0→3) | 2569.45 | 2627.80 | +58.35 | +2.27% | no |
| nvidia all | First echo | 402.30 | 428.95 | +26.65 | +6.62% | no |
| nvidia all | First conduction | 172.55 | 229.50 | +56.95 | +33.00% | no |
| nvidia all | Steady rAF p95 | 16.15 | 16.35 | +0.20 | +1.24% | no |
| nvidia all | CPU submit p95 | 12.80 | 14.00 | +1.20 | +9.37% | no |
| amd ABBA | Startup (different actual defaults) | 2110.65 | 2206.50 | +95.85 | +4.54% | no |
| amd ABBA | First echo | 389.75 | 411.50 | +21.75 | +5.58% | no |
| amd ABBA | First conduction | 178.70 | 175.45 | -3.25 | -1.82% | no |
| amd ABBA | Steady rAF p95 | 16.50 | 23.75 | +7.25 | +43.94% | YES |
| amd ABBA | CPU submit p95 | 13.30 | 15.75 | +2.45 | +18.42% | no |
| amd BAAB | Startup (different actual defaults) | 1825.65 | 2154.70 | +329.05 | +18.02% | YES |
| amd BAAB | First echo | 417.50 | 443.40 | +25.90 | +6.20% | no |
| amd BAAB | First conduction | 199.85 | 264.90 | +65.05 | +32.55% | YES |
| amd BAAB | Steady rAF p95 | 16.10 | 19.85 | +3.75 | +23.29% | YES |
| amd BAAB | CPU submit p95 | 13.05 | 14.95 | +1.90 | +14.56% | no |
| amd all | Startup (0→3) | 1825.65 | 2206.15 | +380.50 | +20.84% | YES |
| amd all | First echo | 406.30 | 411.50 | +5.20 | +1.28% | no |
| amd all | First conduction | 189.70 | 192.00 | +2.30 | +1.21% | no |
| amd all | Steady rAF p95 | 16.25 | 23.55 | +7.30 | +44.92% | YES |
| amd all | CPU submit p95 | 13.05 | 15.65 | +2.60 | +19.92% | YES |

触发线：恶化同时超过15%与绝对门槛（冷开100ms、首切60ms、稳态/提交p95 2.5ms）。所有第一轮和反序轮均保留，不仅看复验。
Predeclared recheck thresholds: both >15% and absolute increase >100ms cold, >60ms first switch or >2.5ms steady/submission p95. Report first and reversal rounds, not only successful repeats.

### Individual observations / 逐轮数据
| GPU/round | arm | Default mode | settle seconds start | conduction order | cold ms | echo ms | conduction ms | rAF p95 ms | submission p95 ms |
|---|---|---:|---:|---|---:|---:|---:|---:|---:|
| nvidia ABBA | A | 0 | 53.73 | after echo | 2492.70 | 388.90 | 173.10 | 16.10 | 13.20 |
| nvidia ABBA | B | 3 | 27.64 | after echo | 2712.10 | 378.50 | 174.40 | 16.30 | 13.20 |
| nvidia ABBA | B | 3 | 26.90 | first | 2598.10 | 424.10 | 298.60 | 16.10 | 12.00 |
| nvidia ABBA | A | 0 | 52.99 | first | 2556.70 | 403.30 | 168.90 | 16.10 | 11.30 |
| nvidia BAAB | B | 3 | 27.64 | after echo | 1927.20 | 486.10 | 176.80 | 16.40 | 14.80 |
| nvidia BAAB | A | 0 | 52.99 | after echo | 2582.20 | 401.30 | 175.00 | 16.40 | 12.60 |
| nvidia BAAB | A | 0 | 52.99 | first | 2626.50 | 413.50 | 172.00 | 16.20 | 13.00 |
| nvidia BAAB | B | 3 | 26.90 | first | 2657.50 | 433.80 | 282.20 | 16.50 | 15.50 |
| amd ABBA | A | 0 | 53.73 | after echo | 2432.90 | 383.60 | 180.90 | 16.40 | 13.70 |
| amd ABBA | B | 3 | 27.64 | after echo | 1924.40 | 412.30 | 178.30 | 23.50 | 15.60 |
| amd ABBA | B | 3 | 27.64 | first | 2488.60 | 410.70 | 172.60 | 24.00 | 15.90 |
| amd ABBA | A | 0 | 53.73 | first | 1788.40 | 395.90 | 176.50 | 16.60 | 12.90 |
| amd BAAB | B | 3 | 27.64 | after echo | 1821.50 | 397.50 | 205.70 | 23.60 | 15.70 |
| amd BAAB | A | 0 | 53.73 | after echo | 1801.60 | 418.30 | 201.20 | 16.10 | 13.20 |
| amd BAAB | A | 0 | 53.73 | first | 1849.70 | 416.70 | 198.50 | 16.10 | 12.90 |
| amd BAAB | B | 3 | 27.64 | first | 2487.90 | 489.30 | 324.10 | 16.10 | 14.20 |

核显持续警示：首轮A rAF p95 16.4/16.6ms，B23.5/24.0ms；反序A16.1/16.1，B23.6/16.1。四个B中3个有约24ms慢帧，而A四轮都约16ms。故不能报告所有性能门槛通过，也不能由这些少量样本证明算法因果。请保持功能/完整画质，后续针对核显图形/提交负载继续分析。
Persistent iGPU signal: first A 16.4/16.6ms versus B23.5/24.0ms; reversal A16.1/16.1 versus B23.6/16.1. Three of four B runs show ~24ms p95 while all A runs are ~16ms. Do not claim every performance gate passed or assign causality from a small sample. Keep functionality/image quality and investigate iGPU render/submission load.

## 2. Actual first-launch conduction test / 真正默认冷启动首传导
同机制协议另发现独显B【传导为首个重模块】282/299ms，B【此前先超声】174/177ms；A两组169–175ms。A经开关需额外跳稳态约26模拟秒，B无需该过程；旧A可能因额外求解/绘制发生不同初始化、JIT和缓存准备。该诊断不能直接外推普通用户首次点击，也不证明某特定代码是病因。故另外进行最小独立ABBA，只按默认启动后直接点击传导，不进入高级设置、不跳稳态、不先进入超声或插入人工预热。
Separate diagnostic flagged RTX B when conduction was the first heavy module (~282/299ms) versus B after echo (~174/177ms), with A ~169–175ms in both orders. A needs about 26 additional simulated seconds to settle after its toggle, while B does not; different initialization/JIT/cache preparation may explain the asymmetry. It does not establish a specific cause or represent ordinary first launch. We separately repeated fresh actual-default ABBA, clicking conduction directly without settings, jump-to-steady, echo, or artificial prewarming.

| GPU | A default 0 first conduction ms | B default 3 first conduction ms | A median | B median |
|---|---|---|---:|---:|
| nvidia | 181.50, 182.70 | 179.00, 179.40 | 182.10 | 179.20 |
| amd | 181.70, 175.70 | 178.50, 187.40 | 178.70 | 182.95 |

真实默认点击在两GPU均约180ms，没有重现同机制准备路径中的约280–324ms，不能因此牺牲默认按需策略增加预热。核显稳态信号仍待定位。
Both actual-default adapters are near 180ms. The ~280–324ms same-mechanism-preparation delay did not reproduce on direct first-launch clicks. Do not add speculative prewarming purely to improve that metric. The iGPU steady-playback signal remains.

## 3. Functional and rendering gates / 功能与画质
完整16/16轮同GPU、同版本固定相位传导及A4图像哈希/生理值严格一致；均验证6模块、36预设、924×652 A4、真实拖动、暂停及恢复、WebAudio调度/静音测试、PW缺测、站立/抬腿/运动/静息、心包/室间隔独立开关及中英界面与默认复位，无JS错误且每轮仅一个 file: 请求。不同版本休息参考不同，合法的生理变化及随之联动的像素变化不能判作退化。另8个短专项均传导合法绘制，无外网请求。Mode0严格旧数值/像素回归由其他组的同初态测试提供。
All 16 full arms passed every functional gate; fixed-phase conduction/A4 hashes and physical values repeated exactly within each GPU/version. Six views, 36 presets, 924×652 A4, physical pointer drag, playback pause/resume, muted WebAudio context/scheduling, PW missing data, standing/leg-raise/exercise/rest selector, independent mechanics switches, bilingual controls and correct default reset. No JS errors and one file: request per full arm. Different resting references legitimately alter physical values and linked pixels across versions. All eight separate direct-click assays drew conduction correctly without remote requests. Exact mode0 same-seed compatibility is separately covered by integrators.

实际 iPhone/iPad/Mac Safari 未测。没有用桌面窄屏代替实体设备；没有医学准确度或系统听感验证。
No physical iPhone/iPad/Mac Safari test. No desktop emulation substituted, no clinical accuracy or speaker-hearing claim.

## Raw evidence / 原始报告
| Filename | SHA-256 |
|---|---|
| mechanics-default-nvidia-abba-1.json | `583ea2eb61696b19b1492fe8d1cf1f07df48a82b29e238eb68a4aea5087c4b85` |
| mechanics-default-nvidia-baab-retest-1.json | `ee52f19e34db3281a85cabd1556a8660042f44bce32d5d64717b755e901649bb` |
| mechanics-default-amd-abba-1.json | `8435b1062382547d10498c6ee55debb905e1229459f58cd8e2489d9fc5a23f93` |
| mechanics-default-amd-baab-retest-1.json | `9dbcb24119af017252658e6f13e2b9d0e73e9dde6bbe6add4e50e1d5f62033df` |
| mechanics-actual-default-cold-first-nvidia.json | `e8e8e3c12a643fdfec90852991724b5d32af8588991145ec70ec3267182b3786` |
| mechanics-actual-default-cold-first-amd.json | `fd1922c7d01525580d02a2d8e2542862fab6c2215c32e30609d475dda46d2c49` |
