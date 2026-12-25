# S₃ 默认随充盈 / Filling-dependent S₃ by default

原正式 V2.7（8d3a3bb）默认关闭 S₃。此次补充版将初始值与“恢复默认”统一为 1（随充盈）；设置和听诊菜单仍可手动关闭或选增强示教。默认全局声音仍关闭。无需启动音频即可读 Wiggers 心音行 和 PCG 心音图。仅在原算法识别到符合条件的充盈事件且达到示教门槛时绘制 S₃；老年、儿童及其他未适用预设仍显示未标定，不生成事件。

The original V2.7 default was Off. This follow-up changes startup and Reset all to mode 1 (filling-dependent). Off and Enhanced remain available. Audio is still off initially; the Wiggers heart-sound row and PCG can be inspected silently. A marker requires the previous eligibility and teaching threshold. Older and pediatric presets remain uncalibrated rather than producing an artificial event.

验证 / Verification:

- tests/s3_auto_default_browser.cjs：真实 Edge 离线，26 个中英文初始、手动关闭、增强、恢复默认、老年两预设、儿童两预设切换断言全部通过，音频上下文从未建立。 / All 26 bilingual browser checks passed; no audio context was constructed.
- tests/s3_marker_parity.cjs：对照原 V2.7 的 420 对真实模型心搏，三档事件有无、时刻、强度完全一致。 / All 420 paired simulated beats matched for event existence, time and amplitude across all three modes.
- 已更新图谱初始说明；原 V2.7 正式发布的验证报告保留历史状态。 / Updated the in-app guide and accessibility description without rewriting the historical release report.
