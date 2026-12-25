# 候选版数值与设备验收 / Candidate numerical and device gates

这些是**软件回归与数值核验**，不是外部生理验证、临床阈值、患者数据或精度认证。脚本不修改运行时、历史 HTML 或系统音量。
These are software regression and numerical checks, not population validation or clinical claims. The scripts leave the product, historical HTML and system audio settings unchanged.

## 数值 / Numerical

```sh
python -B tests/check_engine.py --engine v8 --json qa-output/kernel.json
python -B tests/check_engine.py --engine v8 --html dist/candidate.html --sha256 <verified-digest> --json qa-output/kernel-final.json
```

- 固定矩阵为六个场景 × 四种基础心率 × 十二搏。逐搏比较主求解函数与 Worker 消息分发路径的数组和标量。检查 288 个左、右完整射血窗，不让可比较样本数为零、缺测填零、NaN 或等式两端同为 NaN 混过测试。右室**净容积**变化总是对照「肺瓣射血减同期三尖瓣流入」；只有没有足够重叠流入时才把 EDV−ESV 与单独射血量相比。冻结 V2 为 288/288 左侧可比、262/288 右侧可比，其余 26 搏返回 null。跨搏过渡可有左右射血量差，不强制每搏相等。
- Six predeclared scenes × four base rates × twelve beats; compare the direct kernel and Worker message-dispatch outputs. Check both complete ejection windows on all 288 beats and reject empty coverage, fabricated zeros and nonfinite residuals. Always compare RV net emptying against pulmonary ejection **minus concomitant tricuspid inflow**. In frozen V2, 288/288 left and 262/288 right windows permit the simpler outlet-only comparison. The other 26 RV metrics must be null. A transient left–right stroke difference is not a mass error.
- 八隔室台账用已导出的腔容积、缓冲腔顺应性与校正测压逆算血管相对容积，逐步核对净入流、全环守恒、整搏积分收支。此台账特意只针对冻结的**默认、无药、无新机制**回路。四个瓣膜流量不是储血状态。记录全部 441,860 个时间步、8 个容积逐项误差上限：近零守恒采用 1e−8 mL 软件容差。
- The eight-compartment ledger separately reconstructs vascular storage from stored pressures, flow corrections and compliance. It verifies every local transition, total storage, and beat-end integrated exchange across 441,860 time steps in the **default, drug-free legacy circuit**. The four valve-flow states are not stored volume. Absolute bookkeeping tolerance: 1e−8 mL. No claim that the embedded constitutive constants are physiologically validated.
- 55、80、125 bpm，相同初态和物理时长，把原生时间步连续减半两次，比较八个终末容积最大差与搏均主动脉压力差。精细一档的差异须收缩（容积 ≤0.8×、压力 ≤0.85×，绝对松弛 1e−6），且分别不超过 0.3 mL/0.35 mmHg。软件门槛用于发现数值退化，不是临床误差限或所有输入组合的误差界。
- At 55, 80 and 125 bpm, use identical initial states and durations on grids h, h/2 and h/4. Require consecutive differences to contract for maximum eight-volume endpoint differences and mean arterial pressure (0.8×/0.85× plus 1e−6), and finer difference ≤0.3 mL/0.35 mmHg. These are regression gates for these fixtures, not clinical or global error bounds.
- Python 执行器独立验证输出结构、覆盖数、容差和细化步长，即使以 -O 运行也不能跳过。需要本机支持时可用 `--engine jsc` 检查 JavaScriptCore；这不等于真实 Safari UI。
- The Python runner also checks coverage, finite error limits and grid-refinement results, including under -O. `--engine jsc` optionally exercises a locally installed JavaScriptCore C library, not a Safari UI.

## Windows / Desktop browser

需要 Node 20+、宿主已安装的 Playwright（Node 包）与本机 Edge/Chrome 可执行程序。优先走相同硬件，GPU 由实际 WebGL renderer 确认。新建隔离浏览器进程，不借用用户登录态。每次将 JSON 保存到**新路径**。
Requires Node 20+, the Playwright Node package, and an installed Edge/Chrome binary. Each arm launches a fresh disposable browser process. The actual renderer, not a command-line preference, identifies the GPU. Write each report to a fresh filename.

```powershell
# 如果 Playwright 随 Node 运行环境安装，可按实际位置设置本进程的 NODE_PATH。
# If Playwright is installed beside the Node runtime, point this shell at its node_modules.
$env:NODE_PATH = Join-Path (Split-Path (Split-Path (Get-Command node).Source)) 'node_modules'
node tests/device_gate.cjs "--browser=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" "--baseline=心脏动力学-V2.html" "--candidate=dist\candidate.html" --order=ABBA --frames=90 --out=qa-output/device-abba.json
```

- A=冻结 V2，B=候选；交替 ABBA 或 BAAB，首对先超声后传导，次对互换，锁定画质 high、按需准备、相同视口/DPR/机位/相位。默认 1200×800，DPR 1；可用 `--width=390 --height=844 --dpr=2` 作桌面小屏对照，但**这不是 iPhone**。可用 `--gpu=integrated|high` 给 Chromium 提示，并用 `--renderer=Radeon` 或 `--renderer=NVIDIA` 锁定实际渲染器，否则不能声称双 GPU 都测过。
- Balanced ABBA/BAAB, alternating which heavy module is first within a pair. Full detail, on-demand preparation, identical viewport/DPR/camera/phase. Default 1200×800 DPR 1; a narrow desktop viewport is not a phone. GPU preferences can be ignored by the OS; an optional literal `--renderer` substring asserts the adapter.
- 独立浏览器进程，导航起点 → 控件就绪且首个真实绘制回调完成的耗时；真实点击 → 首次超声/传导绘制回调完成耗时；稳定播放时逐帧回调间隔 p50/p95 及绘制提交 p95；旋转拖动、播放恢复、主程序心音控制/上下文启停；离线外部请求和页面错误检查；固定搏的传导缓冲和 A4 超声 924×652 逐字节散列。PW 按原始声窗轨迹验证失窗/正流缺样、有效零速度、有效非零速度，缺测的有效射血窗不可报告 VTI。
- Cold-profile navigation to first interactive application draw; real click to first echo or conduction draw; steady rAF p50/p95 and draw-submission p95; true pointer drag, playback resume, audio switch/context clock, no external requests or JS errors. Compare exact color-buffer hashes and physiology at fixed conduction/A4 poses. Distinguish missing PW from valid zero and from measured flow; a gapped ejection cannot yield VTI. Audio is muted **only for this test browser**; no auditory/acoustic or physical-speaker measurement.
- «冷»不代表清空系统文件/驱动缓存。rAF 不是实屏 FPS，提交耗时不是 GPU 完成耗时。报告运行时的真实硬件和原始分布。同场仍可能受温度、电源、系统负载影响；按轮取中位而非合并掩盖慢轮。版本 B 比 A 慢超过 15% 且同时超过绝对门槛（冷开 100 ms、首次切换 60 ms、稳态 p95 2.5 ms）时要求复测，不据一次跑分归因。脚本状态：`paired_checks_passed`、`needs_perf_retest`、`smoke_only`、`failed`。
- Cold refers to browser/profile only; OS/driver caches are not flushed. rAF is not physical presentation; CPU submission is not GPU completion. Median of per-run observations, no pooled masking of slow runs. Repeat if both the relative threshold (15%) and the relevant absolute threshold (100 ms cold; 60 ms first switches; 2.5 ms steady/submission p95) are exceeded. Record/recheck contention, thermals and power before attributing a slowdown. Only balanced repeated pairs qualify as a paired gate.
- 真实 iPhone、iPad、Mac 的 Safari 要分别记录型号、系统/WebKit 版本、冷开/首切/拖动/心音、显示与质量、可复测数据；没有设备或 Web Inspector 通道就留「未测」。不把 Chromium 移动视口、Windows 或 JavaScriptCore 库当成同一设备。
- Record real device model, OS/WebKit version, interaction and audio, cold/first-switch/pace and quality separately on an iPhone, an iPad and a Mac when available. If no usable device/inspection route exists, mark **not tested**; neither emulation, Windows nor a standalone engine substitutes for Safari on physical hardware.


### 组合与双显卡 / Combined paths and dual GPUs

`node tests/combined_circuit_gate.cjs dist/candidate.html qa-output/combined.json [SHA256]` 读取成品内置 Worker 数值源码。固定六种正常状态、三种冠脉优势型、四档心包/室间隔、六步冠脉开关序列及六种药物暴露种类；逐采样检查启用后的十个储血隔室、关开时守恒、冠脉分流和回流、右房跨壁压、心室外功和阻力调节方向。不强求短暂充放期的每搏总冠脉流入等于流出。此项必须在包含两组机制的完整成品上运行；未包含时失败，不算通过。

This gate consumes the bundled worker in the exact HTML. It crosses six normal conditions, three dominance patterns, four ventricular-interaction masks, six mode transitions, and six drug IDs. It checks all ten volume stores when enabled, returns at 12↔14-state transitions, signed coronary ports, transmural atrial pressure, external work from P and native volume changes, and regulator direction. Interim storage makes beat inflow and outflow legitimately different. Missing candidate mechanisms fail this gate; they are not silently skipped.

Windows 双显卡可先运行 `python tests/windows_adapters.py` 得到当前开机期间的 DXGI LUID，再加 `--adapter-luid=HIGH,LOW --renderer=Radeon`（或 NVIDIA）；只给该临时浏览器选卡，不改注册表或用户显示设置。实际 renderer 才算数。

For a dual-GPU Windows host, run `python tests/windows_adapters.py` to enumerate adapter LUIDs for the current boot, then pass `--adapter-luid=HIGH,LOW --renderer=Radeon` (or NVIDIA). This selects the single test process only; no registry or system graphics preference changes. Always verify the actual renderer.


### Safari 实体设备现场探针 / Physical Safari field probe

```sh
python tests/make_device_probe.py baseline.html qa-output/field-A.html --arm A
python tests/make_device_probe.py candidate.html qa-output/field-B.html --arm B
```

这是**另外生成的 QA 副本**，原成品不变；文件头记录原成品 SHA-256，比较时两个副本都带相同观察器。通过能真正运行 JavaScript/WebGL 的 Safari 页面打开，不能把文件 App 或聊天预览当浏览器。可以在受信的本地局域网测试服务器提供这两个单文件，无需公开发布或登录。每个实际设备分别测试，不混用型号、方向、分辨率、电量策略或浏览器。首次打开先在设置中手动选「高画质／按需准备」，再全新载入，避免页面回退缓存。按 A-B-B-A 或 B-A-A-B 新载入；首两轮先超声后传导，末两轮顺序反过来。

Use the separately generated QA copies, not the production HTML. Each retains its uninstrumented input SHA. Load both on the **actual device in Safari**, not a Files/chat preview; a trusted temporary LAN server is sufficient, no public upload or account required. Keep device/orientation/viewport/power settings fixed. Set Full detail and On demand manually and reload fresh before starting. Repeat ABBA or BAAB; alternate which first switch is tested first across pairs.

按右下「设备 QA」的简短说明：填写实机型号+系统，真实点击超声、传导，手指/鼠标拖动三维心脏，按原生心音开关开/关，然后点「90帧」；复制或下载 JSON，按原始 SHA、设备、视口、机位/相位配对。数据留在设备，不自动联网或上传。诊断版重放按原页面复位并锁相，默认不改存储的设置、系统音量。仅记录浏览器可见的资源来源，不能代替桌面完整请求拦截；在本机静态服务器托管时主 HTML 请求本身不是外部依赖。

Open the bottom-right Device QA panel, enter actual model/OS, visit both modes, drag the real 3-D canvas, toggle the original sound on/off, then tap **90 frames**. Save/copy the JSON: compare matched source hashes, hardware, viewport, camera and phase across arms. No automatic export or network calls from the probe. The deliberate replay uses Reset in the diagnostic copy; no system-audio or saved-setting changes. Browser-visible subresource origins are not an exhaustive network audit. Copy/download controls preserve incomplete reports (including missing steps) rather than calling them passes. The existence of this probe is **not** a real-device result.
