# 默认静息参考精确缓存 / Exact neutral reference cache

## 中文

优化仅用于已验证的 Windows 桌面 Chromium/Edge 159 默认模式3、参考成人、右优势示例、80 bpm 无药无呼吸且中性自主驱动的静息参考。正常参考由原周期收敛协议得到，不改变任何力学、生理系数或渲染。其他状态、选择不同成人预设、改变心率/呼吸/自主输入、模式或冠脉实验，以及未知浏览器/移动设备/Safari/JSC/未实测浏览器主版本，继续由实时求解器计算。该限制不是兼容性限制，只有优化资格不同。

缓存存储**最终记录周期之前**的12个状态量（双精度 JS Number），不是上一搏结束的 `endZ`。生成器从实际打包的数值源码捕获该起点，并在同一引擎比较原周期收敛与缓存起点重算：缓存仍完整积分最终搏、还原原循环次数 `loops`，没有缓存绘图/跳过力学。实际 Windows Edge 159.0.4402.78 生成验证 708,104 个数组字节和 522 个标量精确一致，31 收敛循环，residual 0.00017970051925431108（积分状态单位）。不把 Node 和 Edge 或不同设备的浮点结果假设成一样。

普通构建仍仅使用 Python 标准库：`build.py` 校验数值 Worker 源与参考模块的 SHA-256，读取符合格式的静息缓存并注入主页面。Worker 打包源码本身未变化（SHA-256 `f9bf6c04c9df846db8abc9d276a59a2e1a6829b964b36badd308a95adb62be1e`）。源文件变化或缓存失效时自动退回实时求解，并提示显式重新生成。运行时 Windows/浏览器版本、45个数学探针、最终周期残差和12个终态均逐值匹配才继续；此外校验最终周期数组和统计的双32位指纹（意外漂移检测，不是安全签名）。任何不匹配立即完整实时收敛。现场可读诊断 `restReferenceCacheStats()`（attempts/hits/failed），不新增产品设置或 UI，不把命中失败当作功能故障。

生成与验证（正常HTML构建不用 Node 或 Playwright）：

- 在已验证的 Windows Edge 159 和含 Playwright 的 Python 环境运行 `python tests/generate_neutral_reference.py --engine edge --write`；`--check` 对照当前引擎生成的全部数值与源码摘要。
- `python tests/generate_neutral_reference.py --engine node` 独立核实本机 Node 的精确预末周期算法；它不会写入 Edge 缓存。
- `python tests/check_neutral_reference_cache.py` 检查缓存源绑定、Node 内可命中的测试缓存、故意扰动缓存的实时回退、14种不匹配输入、Safari/移动/不同版本/Node 用户代理排除。实际 Edge 缓存在 Node（包括模拟 Windows Chromium 159 UA）中数学探针不匹配而正确实时回退，完整参考与原实时求解逐值相同。
- `python build.py dist/candidate.html --syntax-check` 验证普通打包及可选 JS 语法检查。真实性能和实际浏览器冷启动/参考一致性另行报告；这里没有性能提升的预设结论。

## English

The exact seed shortcut applies only to the verified Windows desktop Chromium/Edge major version 159, mode 3, reference adult, dominance 0, neutral 80 bpm drug-free and nonrespiratory rest. All other mechanics modes, controls, adult presets, coronary experiments, mobile browsers, Safari/JSC, unknown engines and unverified browser versions continue native periodic convergence. This limitation concerns only optimization eligibility, not application compatibility.

The 12 stored doubles are the integration state immediately **before the final recorded reference cycle**, not `endZ`. The generator captures that state from the actual packed numerical source, recomputes the complete final cycle, and restores original loop metadata. In Edge 159.0.4402.78 the generator verified 708,104 numeric array bytes and 522 scalars exactly, 31 convergence cycles and residual 0.00017970051925431108. No physiological parameter, display or Worker algorithm changed. Do not assume Node and Edge or different JavaScript engines use identical transcendental math.

The ordinary build remains Python stdlib-only. It embeds the seed only when packed numerical source and reference module SHA-256 hashes and schema match; stale/missing cache falls back to the original runtime convergence. Packed Worker source stays unchanged. At runtime the supported-browser guard, 45 math probes, exact residual and 12 endpoint values, and the saved reference's two-word noncryptographic array/statistics fingerprint must all match. Failure causes full native convergence. The read-only `restReferenceCacheStats()` diagnostic reports actual attempts, hits and failures. No additional visible control or change in physiology.

Reproduce with the commands above. The Node fixture proves exactness and fallback, including a deliberately corrupted seed and 14 excluded control combinations; the actual Edge seed correctly falls back in Node because the numerical probe differs. Actual browser timing and comprehensive cold-entry comparisons are a separate verification task. This branch report is not a claim about physical devices or clinical performance.
