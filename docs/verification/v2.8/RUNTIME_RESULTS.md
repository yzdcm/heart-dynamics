# V2.8 运行时复核结果 / Runtime verification

**对象 / Artifacts:** 正式 V2.7 → 最终 V2.8；Windows，离线 Edge 159.0.4402.78。 / Canonical V2.7 → final V2.8, offline on Windows Edge 159.0.4402.78.

| 文件 / Artifact | 字节 / Bytes | SHA-256 |
|---|---:|---|
| V2.7 | 5,672,080 | `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e` |
| V2.8 | 5,694,395 | `81493c5c4dc3b886481918da780eeacc8e9e0bb0d943fb57ce21bd543453ae9d` |

### 数值、时钟与回退 / Numerics, timing and fallback

- **同搏，同结果。** 七种人群各连续两搏，外加体型相关输注/冠脉、老年 β 开关和重新启用 Worker，共 18 个真正被产品预计算调度器接纳的结果。与主线程重算对照，数值数组共 **19,042,136 B** 精确相同；同时检查求解字段、ECG、事件及下一搏遗留状态。另一次允许浏览器自然播放的检查在参考静息及站立+冠脉+模拟 NE 下实际接纳四搏。 / The real slim-message/Blob Worker scheduler accepted 18 beats; all 19,042,136 numeric array bytes inspected matched synchronous recomputation, along with solver fields, leads, events and carry. A separate natural-playback test accepted four further beats.
- **旧结果不能串人。** 切换主体（在途/就绪）、改变 β（在途/UI 及仅改签名）、主动撤回预计算都安全回退；重新启用时可再次接纳。模拟双核与无 Worker 环境各实际完成一次同步跨搏；不是两台实物。 / Pending and ready obsolete tasks were rejected, including the isolated signature-only change. Speculative work resumed after re-enabling. Both simulated capability restrictions advanced synchronously.
- **跨搏。** 实际 +1 ms 按键从一搏跨入下一搏，测得 +1.0000000000012 ms，后退止于本搏 P；循环预览不增加提交。19 次不等间隔慢帧分别累积 5.176 模拟秒：学龄儿童站立跨 8 搏，老年运动+输注跨 9 搏；与独立绝对时间表的最大时相差小于 1.2×10⁻¹² ms，室容积、EC 与 PK 终态精确一致。 / Actual UI transport and preview were tested separately. Two irregular-frame runs agreed with an independently accumulated time schedule, including beat counts and final ventricular, EC and drug states.
- **参考缓存。** 从实际最终源码在 Edge 重新进行周期收敛并检查，另在集成目录独立重建。V2.8 自身的冷解 vs 种子再积分：1,009,192 B 和 547 个标量逐项相同。与正式 V2.7 跨版比较的是保存的数值种子、终态、数学及曲线指纹，而不是宣称所有人群或任意波形跨版相等。均为 30 循环，残差 0.00013991162416004954。校验覆盖 19 组外排控制及损坏种子和非匹配浏览器回退。 / The complete within-V2.8 seed shortcut was compared to native convergence. The cross-release check separately matches the stored neutral seed, endpoint, probes, fingerprints, count and residual. It does not assert all subjects/outputs are unchanged.

### 声窗、心音与监测 / Echo, heart sounds and monitors

| 复核 / Check | 结果 / Result |
|---|---|
| 相同参考成人、相同第 4 搏及同相位 / Matched adult, beat 4 and phase | 关闭遮挡的 PW、Q、CW、TDI、M 五项指纹跨两版完全相同。以相同模拟历史而非 UI 启动耗时作基线。 / All five clear-window fingerprints matched; identical history, not merely identical fractional phase. |
| 局部/完全遮挡 / Partial and absent echoes | 指定四腔心姿态 384 声线中 309 通、75 挡；例示的完全遮挡 PW 有 1,559 个缺测、即时读数“—”；部分 CW 有 523 个丢失、1,828 个可见样点。内部 Q 不随开关改变。 / Missing returns remain missing, measurable components remain, and internal Q is independent of the window. Counts are specific to the test poses. |
| 彩色 / Color | 实测 6 个声窗，示例受挡像素没有假彩流；无接触时 384/384 声线均无回声。清窗及恢复图像指纹相同（`6700066c…`）。 / Across six preset windows, blocked pixels carried no color; all rays were gaps with no contact. Clear and restored frame hashes matched. |
| S₃、S₁/S₂ / Heart sounds | 模式关/随充盈/增强共 420 对模拟搏，S₃ 事件时刻和振幅跨版一致；中英默认/重置/年龄条件 26 项通过。3 种视口见证静音下图标和跳转；另以模拟声卡验证 672 搏、13,440 个关瓣事件、207,495 个 PCG 样点、252 次瓣膜与 36 次 S₃ 调度。未合成新素材、未做听感或临床验证。 / 420 paired beats, 26 mode/default cases and three graphical viewports; an independent silent clock checked the existing scheduling. No new sound asset or listening/clinical validation. |
| 监测 / Monitors | 默认 Wiggers、十二导联、压力容积及血流；十项原监测均可访问、自定义固定/移入更多、重新载入可保持；320/390/1366 px 布局通过。联动监测源只核准一处中英文“成人→同一人群预设”文案差异。 / All ten monitors remain addressable and configurable; three widths, persistence and the narrowly bounded cohort-caption edit were checked. |

[原始复核摘要 / Machine-readable evidence](runtime-acceptance.json) · [复现命令 / Reproduction](RUNTIME_PROTOCOL.md) · [性能对照 / Performance](PERFORMANCE.md)

这些通过项只覆盖所列软件条件。浏览器尺寸模拟不是真实设备测试，模拟声卡不代表听诊校准。 / These are bounded software checks. Responsive viewports are not physical devices; a simulated audio clock is not an auscultation calibration.