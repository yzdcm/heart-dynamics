# V2 发行复验 | V2 release verification

[English](#english) · [技术报告 / Methods](TECHNICAL_REPORT_V2.md) · [结构化实测摘要 / Machine-readable results](verification/V2.json)

## 已在发行副本上实跑

以下测试均在 2026-12-24 从独立的 V2 发行副本执行。根目录的离线 HTML 是浏览器实际打开的文件，不是临时预览页。复验环境为 Windows、Python 3.12、Node/V8 24.22.3、Playwright 1.66.1 和无头 Microsoft Edge 159.0.4402.78；浏览器使用隔离的测试配置，不依赖登录。不会把开发电脑的完整路径、截图目录或用户配置随包发布。

| 项目 | 复验结果 |
|---|---|
| 打包及历史成品 | 73 个运行源片段；语法通过；重建得到 5,415,362 字节。V2 SHA-256 与发行清单一致；同时检查保留的 V1.1、V1.2 文件。 |
| 未用药的回归 | 自动 8 种、手动 7 种 × 3 种冠脉优势型 × 14 搏。与冻结 V1.2 的受检输出联合摘要一致，共 630 搏。 |
| 主线程和 Worker 入口 | 288 个完整心搏；288 个可比左室每搏量，最大闭合误差 3.70×10⁻¹³ mL 以下；本项不是患者验证或帧率测试。 |
| 药理数值 | 4,460 次等式检查，另有自动/手动方向性断言；带药 3,240 搏被检查的数值均有限，372 搏带外推标记。 |
| 离线入口 | 正常文件入口走过六种模式，确认主 WebGL 上下文有效，36 个超声预设入口，A4 命中并截得 924×652 图像；观察到 1 个 file、1 个 blob 请求，0 页面错误。 |
| 产品界面 | 严格中英文、键盘和布局回归通过：两种语言都有 14 章；正常导航、图谱位置和焦点恢复、压力容积/Wiggers 同搏练习、超声预设和 320/390 CSS 像素仿真布局。该测试累计观察到 file×3、blob×3，无外部网络请求或页面错误。 |
| 药理实操 | 通过真实按钮执行注射/停泵/洗脱/竞争阻断/独立配对及恢复默认；六个模块切换时保留药理状态；超声图像无受体环叠入；无脚本或控制台错误。 |
| 药理面板适配 | 360、390、620、820、934、1024、1280、1366、1536、1920 CSS 像素，每个宽度测中英文。受测控件无超出约定容差的横向溢出或相互叠盖，浓度曲线与受体作用两页均无额外纵向溢出。 |

测试覆盖的是指定例子，不代表每个场景、视角或浏览器都正确。未在实体手机、Safari/WebKit 或真实患者上测试。发布未做 V2 对 V1.2 性能基准，不能从此报告推断提速或临床药效。

## 复现

只使用模型：直接打开[成品](../心脏动力学-V2.html)，不需要下面的工具。要复验：在仓库根目录执行。构建只需要 Python 3.10+ 标准库；`--syntax-check` 和数值测试另需 Node。含完整 Git 历史的克隆可自动从固定提交 `bed30063944a4e83ba0feadf89e941a6731676e7` 读取 V1.2 源码；浅克隆或源码 ZIP 可将独立的 V1.2 源码目录作为 `compare_legacy.py` 的参数。

```sh
python tests/check_release.py --syntax-check
python tests/check_engine.py --engine v8
python tests/compare_legacy.py
python tests/run_rx.py rx_matrix.js rx_validation.js
python tests/run_rx.py rx_stress.js
```

可选浏览器测试另需 Python 的 Playwright 与 Pillow，以及本机 Edge/Chromium。下面前两条请将路径替换为实际浏览器可执行文件。后两条默认以本机 Windows Edge（或 Playwright 管理的 Chromium）从离线文件启动，可通过 `RX_BROWSER` 指定浏览器。`RX_FILE` 可选指定另一份 HTML，`RX_OUTPUT` 可改截图目录；默认输出到不进 Git 的 `qa-output/rx/`。不需要运行开发服务器，也不应上传个人浏览器配置。

```sh
python tests/check_offline_entry.py "心脏动力学-V2.html" --browser "/path/to/chromium"
python tests/check_product_ui.py "心脏动力学-V2.html" --browser "/path/to/chromium" --strict
python tests/rx_browser.py
python tests/rx_layout.py
```

<a name="english"></a>

## What was actually run

The runs above were repeated on 2026-12-24 from an independent V2 release checkout. The browser opened the shipped root HTML, not a development preview. Environment: Windows, Python 3.12, Node/V8 24.22.3, Playwright 1.66.1 and headless Microsoft Edge 159.0.4402.78 using a fresh test profile. Local absolute paths and personal profiles are not distributed.

| Check | Observed result |
|---|---|
| Build and frozen products | 73 runtime fragments; syntax checks passed; 5,415,362-byte rebuild equals the V2 release file. Frozen root V1.1 and V1.2 digests also matched. |
| No-drug regression | Eight automatic plus seven manual states × three coronary dominance settings × 14 beats. The digest of selected outputs matched frozen V1.2 across all 630 beats. |
| Main/Worker entry | 288 complete, comparable beats, with maximum LV stroke-volume closure discrepancy below 3.70×10⁻¹³ mL. This is neither a clinical test nor a timing measurement. |
| Pharmacology numerics | 4,460 numerical equality checks plus separate automated/manual directional tests. Selected fields were finite in all 3,240 medicated beats; 372 were flagged outside the example range. |
| Offline entry | Direct file open, six modes with valid primary WebGL context, 36 echo preset entries; a beam hit and 924×652 image captured at A4. One file and one blob request; zero page errors. |
| Product UI | Strict Chinese/English, keyboard and layout checks passed: 14 chapters in each language, atlas focus/scroll restoration, same-beat PV/Wiggers exercises, echo preset selection and 320/390 CSS-pixel emulated layouts. Three file and three blob requests; no external requests or page errors. |
| Drug-lab controls | Exercised bolus, pump stop, washout, competition, independent matched comparisons and reset via real controls. Drug state persisted across all six modes; receptor overlays were hidden in echo. No script or console errors. |
| Drug-pane layout | 360, 390, 620, 820, 934, 1024, 1280, 1366, 1536 and 1920 CSS pixels in both languages. The specified controls showed no horizontal overflow or overlap beyond the tested tolerance and neither the kinetics nor receptor tab showed additional vertical pane overflow. |

These are targeted examples, not exhaustive validation of every state, angle or browser. No physical phones, Safari/WebKit or patients were tested, and no V2-versus-V1.2 performance benchmark was run. Do not infer a speedup or clinical effect size.

## Reproduce

End users need none of these tools: simply [open the HTML](../心脏动力学-V2.html). Maintainers should run the two command blocks above from the repository root. Python 3.10+ standard library suffices for the build; the optional syntax check and numerical tests need Node. In a full clone the no-drug test reads V1.2 from pinned pre-V2 commit `bed30063944a4e83ba0feadf89e941a6731676e7`. For a shallow clone or source archive, pass an independent V1.2 source directory to `compare_legacy.py`.

Browser checks additionally require Playwright for Python, Pillow, and an Edge/Chromium executable. Substitute its path in the two `--browser` commands. The two drug-lab scripts use local Windows Edge if available, otherwise Playwright-managed Chromium; override with `RX_BROWSER`. `RX_FILE` overrides the input HTML and `RX_OUTPUT` overrides the default ignored screenshot directory (`qa-output/rx/`). No development server or personal browser profile is required.
