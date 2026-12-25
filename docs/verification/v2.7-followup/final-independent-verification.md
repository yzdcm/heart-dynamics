# V2.7 最终声窗独立复核 / Final independent acoustic-window verification

**通过独立局部声窗工程验证（PASS）。** 成品哈希锁定 `88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e`。隔离本机 Edge、离线、静音；没有外部网络请求、脚本页面异常或启用音频，测试进程均退出。 / The final artifact passed independent local acoustic checks. Offline/muted Edge, unmodified packaged HTML, production drawing and sampling routines. This is NOT clinical-validation evidence.

## 可复现实测 / Reproducible measurements

- **PW / TDI：** 实际几何、逐时间点与有限取样门共 58,343 个原本有值的样本。独立射线相交/量化及9点门判据预期掩去21,477，最终正好掩去21,477；清晰36,866/36,866保留，原速度值逐项不变，无错遮、漏遮、伪信号或把缺测填零。门内任一代表点被遮挡即保守地判作不能完整定量，并不是实际完整超声采样容积响应。 / All 21,477 of 58,343 previously finite values deemed unavailable were suppressed. All 36,866 deemed accessible remained unchanged. Missing signals stayed missing.
- **CW：** 独立使用实际 deformed flow tracks、探头射向与血流投影，对正负极值每5个时间样本抽检；预期有值5,940，遗漏/虚增/改变均0。不是用本应被挡的全局高速度做包络。B 图显示深度 8 / 17 / 26 cm 时，同一 CW 束均有 1,739 有效时间-轨迹样本，换 PW 门不影响 CW。PW同样条件分别 0 / 817 / 817，正确区别 CW 不具 PW 距离门。 / Independent closest-segment and extrema calculations had zero differences in sampled indices. Changing only image display depth or selected PW gate did not change CW.
- **模型 Q 与生理：** 全部 11 组实际探头姿态/声窗，比较开启及关闭时的 Q、压力和容积汇总指标、求解器末状态及心动时钟，均完全相同。 / No changes to the underlying physiology or solver Q when toggling the acoustic lesson; raw returning velocities were not multiplied by attenuation.
- **画布 / Canvas results.** 通过成品真实渲染，采用同一预设、时间、探头几何下的原始 OFF/ON 图像比较，在远离声影纹理边界的位置作显著红蓝像素阈值分类。数目是模型画布像素，不是超声敏感度或流量数值。 / An independent pixel classifier distinguishes clear and hard-shadow regions away from mask edges. Counts reflect display color, not real Doppler sensitivity.

| 场景 / Scene | 未挡彩色 OFF → ON | 硬遮区域彩色 OFF → ON | M型硬遮区域原有亮行 → 残留 |
|---|---:|---:|---:|
| 默认四腔 / A4 default, partial fan shadow | 7970 → 5505 | 639 → 0 | 0 → 0（中心声线可用 / clear central ray） |
| 实际横移探头 / A4 translated +1.5 cm laterally | 5098 → 4607 | 1876 → 0 | 127 → 0（211个深度行处于影区 / 211 shadowed rows） |
| 超接触区 / A4 outside valid contact | 0 → 0 | 9898 → 0 | 139 → 0（258/258行全遮 / fully blocked） |

三组切回 OFF 均逐画布字节恢复原图。普通A4视角声窗部分遮挡时，PW、CW、TDI仍可显示当前有限速度；M型仍有清晰区域。在全遮失去接触时，PW/CW/TDI 当前值显示“— cm/s”、M型“—”，并无声学测量或波形轴；Q仍显示 46.7 mL/s（同一固定时相，只是模型流量）。 / All three visual cases restore identical pixels on closing the lesson. A hard shadow does not erase the solver’s state or substitute a false zero. The preexisting V2.7 negative control instead removed color across clear and blocked regions, as independently observed.

## 覆盖和边界 / Scope

- 使用实际探头旋转、平移、8/17/26cm、近/远部、不同窗位以及真实相位；无人工改变声学采样值。独立几何按开发前冻结的合成胸壁公式构造，不调用成品可见性函数来生成期望遮挡结果。 / Actual project geometry, not mocked masks. Numerical oracle and application renderer are separate.
- M图直接分析了一列采集缓冲区；刻意让某条实际 M 声线穿过局部声影，未声称逐完整长时间运动图已跟真实设备核对。视觉OFF恢复为同一成品内的像素级恢复；与历史版基线的显著颜色计数也相同，但本独立脚本不声称跨版本所有像素或所有模式的全量完全一致。
- 本独立复核在 Edge 桌面通过生产函数完成图形/采样；未逐一人工点击全部 UI、未在真实 iPhone/Safari 验证、未分析 RF/IQ、未校准衰减、未覆盖真实超声回波、每种儿童体型及全部声窗的临界值。独立数值核验包含频率衰减函数的深度取值趋势；不宣称测量了原始回声强度或提高了临床诊断性能。应用其它分支的浏览器 UI、缓存和性能验证应分别记录。 / No device, clinical, anatomy, raw waveform or acoustic-equipment validation is implied.

可执行复跑 / Reproduction in the same isolated computer environment:
- `node geometry-audit.cjs <final HTML> final-geometry.json`
- `node visual-audit.cjs <final HTML> final-visual.json`
- `py -3 -X utf8 summarize.py final-geometry.json final-visual.json` （返回0 / exit 0）

固定准则与权威资料在 `independent-protocol.md`，阶段性负对照与早期结果在 `independent-results.md`。原始独立结果为 `final-geometry.json`、`final-visual.json`、`final-summary.log`。