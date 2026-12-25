# 多普勒采样实验 / Doppler sampling lab

## 中文

在超声界面点击 **D+**，选择 PW、CW 或 TDI。原始 PW、M 型、流量 Q、自由探头与 36 个预设不变；PRF 默认均为原始（不折返）。本功能是基于当前心脏模型的教学投影，不是实际探头或临床仪器模拟。未求声传播、声束形成、射频或 IQ，也没有任何患者数据。

- **PW、彩色混叠**：独立调整脉冲重复频率（PRF），共用示例发射频率 f₀（Hz）。以固定声速 1540 m/s 与显示深度 d（m）给出深度限制 `PRF_eff = min(PRF_set, 1540/(2d))`。轴向速度奈奎斯特限 `L = 100 × 1540 × PRF_eff / (4f₀)` cm/s。超限值按 `v − 2L floor((v + L)/(2L))` 折返到 [−L, L)。这是对模型真值的理想采样折返示意，非实测采样。开启 PW 实验时画投影包络，不画折返前的人工频谱填充，不能从折返包络报告峰值、E/A、VTI；存在失窗时保留缺样。混叠界限变化不修改循环求解器及 Q。彩色模式中仅四条主瓣流束有示例截面积供 Q/A 计算，因此折返教学暂不画未经速度校准的静脉与远端分支；切回默认恢复原样。彩色正负显示向/离探头的折返投影，绝不把折返方向当逆流。
- **CW**：通过原 M 型滑块的独立“CW 声束线”设置方向。对四条主瓣流线随心动变形后的各段，检查连续射线与具有示例截面积的流束相交，在各时点取有符号的投影速度包络；全线收集，既不选取样门，也不按灰阶扫描深度截断，不受 PW PRF 限制。流速用 Q/A，未求局部真实速度剖面、频谱功率或空间分布。未相交的流束不画；零流量不画为信号。不同深度的有效流束不分开标识。只用于理解 CW 不具备距离分辨，并非用于病理性高速射流诊断。
- **TDI**：可选择二尖瓣环外侧或室间隔侧，使用与瓣叶铰链一致的几何函数 annulusAt、restDeformation、applyDeformation，逐采样重算同一材料点位置。有限差分位置、乘模型比例（2.4 cm/单位）并向探头射线投影，得到有符号模型速度（cm/s）。只有有限门位在扇面时才采样。在可比较时相、方向及完整信号确有局部峰时才标注 s′（收缩）、e′（舒张早期）和 a′（心房收缩）；e′/a′ 分不开时不报告两者。采样缺失或峰尚未完成均不填假数据。不作 E/e′ 或舒张功能分级；当前几何是教学性，速度绝对值未按健康人体校准。

医学生理参考：[ASE 成人 TTE 检查指南（2019）](https://www.asecho.org/wp-content/uploads/2019/01/2019_Comprehensive-TTE.pdf)；其中 PW 与 CW 的采样特性、彩色速度标尺、瓣环组织速度是教学依据，不构成本模型的有效性验证。

复验（在独立新构建的 HTML，不覆盖发行文件）：

```sh
python build.py --syntax-check echo-test.html
python tests/check_offline_entry.py echo-test.html --browser /path/to/edge
python tests/doppler_browser.py echo-test.html --browser /path/to/edge --baseline 心脏动力学-V2.html
```

## English

Tap **D+** in Echo for PW, CW and TDI teaching experiments. The original PW, M-mode, flow Q, freely movable probe and 36 presets remain available. Both PRFs default to the original, unfolded path. These are **model-derived velocity projections**, not measured echoes, physical wave propagation, beamforming, RF, IQ or patient data.

- **PW and color aliasing:** Separate selectable PRFs use a shared illustrative transmit frequency f₀ (Hz). With the idealized acoustic velocity 1540 m/s, depth d in metres limits effective PRF to `min(PRF_set, 1540/(2d))`. The axial Nyquist limit L is `100 × 1540 × PRF_eff / (4f₀)` cm/s. Values wrap into [−L, L) by subtracting `2L floor((v + L)/(2L))`. The folded PW envelope has gaps at wrap transitions and no artificial spectral fill; peaks, E/A and VTI are withheld if unresolved aliasing occurs. Missing data remain missing. Changing PRF leaves the hemodynamics and Q unchanged. The optional color mode only shows the four primary valve tracks, since the venous and distal branch signals lack calibrated illustrative areas; turning off this option restores all original tracks. A folded color reversal is not reverse blood flow.
- **CW:** The independently steerable sampling line intersects all available primary valve tracks along the whole ray, with illustrative tube radii derived from the model areas. There is no selected depth gate, no B-mode depth cutoff and no PW Nyquist folding. Signed envelopes are based on Q/A and the ray projection; no true velocity profile or spectral power is recovered. Absent/zero signals are not painted as signals; sources at different distances cannot be identified from the resulting CW trace. Not a stenosis or regurgitation measurement.
- **TDI:** The selectable lateral/septal mitral annulus uses the same annulus and deformation functions as the moving valve hinge. Finite-difference position projected onto the ray toward the probe yields signed model tissue velocity, using the existing 2.4 cm/model-unit scale. Out-of-plane points and gaps are not invented. Completed, separated local peaks in physiologically labeled windows may be marked s′, e′, a′; unresolved diastolic waves are withheld. This geometry is illustrative, not a calibrated normal-human velocity model. No E/e′ or diastolic diagnosis is inferred.

The [2019 ASE adult comprehensive TTE guideline](https://www.asecho.org/wp-content/uploads/2019/01/2019_Comprehensive-TTE.pdf) informs the sampling concepts; it does not validate this implementation. Run the commands above using a new built HTML. Chromium/Edge offline tests verify software behavior and emulated viewport layout, not clinical accuracy, physical mobile performance or Safari compatibility.
