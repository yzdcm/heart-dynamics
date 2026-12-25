# 呼吸与第二心音 / Breathing and the second heart sound

**候选改进，基于 V2；仅作教学。 / Candidate derived from V2; educational use only.**

## 使用 / Use

在任一模块点「心音」旁的下拉箭头，展开「呼吸与第二心音」。不用开声音。用播放条放慢或拖动一搏：等主动脉瓣和肺动脉瓣都实际关上后，会出现两次关瓣相对 P 波起点的时间，以及有符号的 P₂ − A₂ 间隔。拖回关瓣前，本搏读数回到等待；历史栏保留过去的搏次。原有听诊区、音量、四成分、PCG 和整搏参数不变。

In any module, open the arrow beside **Heart sounds** and expand **Breathing and S₂**. Sound may remain muted. Slow or scrub a beat. Once both outflow valves have closed, the panel shows both closure times relative to P onset and the signed P₂ minus A₂ interval. Scrubbing back hides the current measurement but preserves completed beats. The listening sites, volume control, four components, PCG and whole-beat readouts are unchanged.

每柱是一搏，按先后排列，最多 8 搏。纵轴为间隔（ms）。吸气和呼气分别着色，跨相位另标；关闭呼吸、用力期也分别标示。缺少完整且唯一的一对关瓣时留空；零间隔和负间隔都按实保留。可用键盘展开，图附有等价文本。

Each bar represents one beat, in order, up to eight beats. The vertical axis is the interval in ms. Inspiration, expiration, phase crossings, disabled respiration and strain are distinct. Incomplete or ambiguous pairs are gaps; actual zero and negative intervals are preserved. The disclosure supports keyboard use and the plot exposes equivalent text.

## 事件与边界 / Event clock and boundaries

- M₁、T₁、A₂、P₂ 分别来自原有二尖瓣、三尖瓣、主动脉瓣和肺动脉瓣的正向流量关闭边沿。仅观察已有事件，不移动音频起音，不增加音色，不添加第三或第四心音。 / M₁, T₁, A₂ and P₂ follow the existing forward-flow closing edges of the mitral, tricuspid, aortic and pulmonary valves respectively. No audio onset shift, new timbre, third or fourth heart sound is introduced.
- 分裂只取相同一搏的有效两次关闭，保留求解器采样精度；不把正向流量过零当作对真实瓣叶或声音传播时延的精确测量。 / The signed split uses valid closures within one beat and retains solver sample resolution. A flow endpoint is not a measurement of physiological leaflet motion or acoustic travel time.
- 相位从原有分段呼吸时钟按关瓣事件时间读取，支持搏内调频；两个事件落在不同相位则不强制归组。一次快/慢放只改变播放时间，不改变报告的生理毫秒。 / Classification samples the existing segmented respiratory clock at the event times, including mid-beat rate edits. Events across a phase boundary are not forced into one bin. Transport speed changes playback time, not reported model milliseconds.
- 不更改压力、流量、循环容积、血管阻力、瓣膜、呼吸模型或药理方程；不新增独立生理验证体系。只在保留的主模拟历史中增加小型事件摘要，不记录独立稳态比较或预计算 Worker 的未来结果。 / Pressure, flow, circulating volume, impedance, valves, breathing and pharmacology equations are unchanged. No independent physiological validation suite was added. Small summaries are retained only in the main simulation history, not from separate steady-state comparisons or speculative future worker results.

## 模型与正常生理并不等同 / Model behavior is not a normal reference

正常自主呼吸的总体教学趋势是吸气分裂增宽、呼气变窄，常以 P₂ 延后为主。右心充盈并非唯一因素：健康志愿者的侵入性观测还提示肺血管床的阻抗特性参与。文献用于解释方向，不是本模型的人体校验目标。 / Normal spontaneous inspiration tends to widen the split, often predominantly through a later P₂. Filling is not the only contributor: invasive observations in healthy volunteers also implicate the impedance of the pulmonary vascular bed. This describes the qualitative physiology, not a human calibration target. [Curtiss, Matthews & Shaver, Circulation (1975)](https://pubmed.ncbi.nlm.nih.gov/1109314/).

在原版静息/自动模型，搏间充盈与时相滞后可使峰值落到呼气初。下表是候选分支对原求解器的**软件观测**，不是临床正常范围，也不是独立生理验证。起始于既有静息参考，96 搏，前 16 搏不计；按 A₂ 时刻的呼吸相位分组，采用等搏权重（不同于界面将跨相位单列）。吸气后段定义为周期相位 [0.25,0.42)，呼气后段为 [0.83,1)。相位起点 0，吸气结束为 0.42。

In the original resting automatic model, beat-to-beat filling and timing lag can put the maximum in early expiration. The table is a **software observation** of the unchanged solver, not a clinical reference or independent physiological validation. From the existing resting reference, discard the first 16 of 96 beats. Group the remaining 80 by phase at A₂, weighting beats equally (the UI additionally distinguishes boundary crossings). Late inspiration is phase [0.25,0.42); late expiration is [0.83,1). Phase zero begins inspiration; its end is 0.42.

| 场景 / Scenario | 全吸气 / All inspiration (ms) | 全呼气 / All expiration (ms) | 吸气后段 / Late inspiration (ms, n) | 呼气后段 / Late expiration (ms, n) |
|---|---:|---:|---:|---:|
| 静息 / Rest, 12 breaths/min | 15.62 | 19.26 | 19.45 (12) | 14.06 (16) |
| 静息 / Rest, 14 breaths/min | 14.94 | 19.98 | 18.03 (14) | 14.92 (13) |
| 静息 / Rest, 20 breaths/min | 14.37 | 21.37 | 16.05 (20) | 19.64 (20) |
| 慢深呼吸 / Slow deep breathing, 6 breaths/min | 20.95 | 15.19 | 26.39 (15) | 9.14 (14) |

默认静息 14 次/分仅后段比较符合预期，整段均值不符合；20 次/分连后段比较也不符合。不能把整个呼吸频率范围称为“已逼真复现生理分裂”。本候选选择明确呈现这一限制，而不硬移 P₂、调音或把期望曲线当作实测。 / At the default resting 14 breaths/min, only the late-phase comparison follows the expected direction, not the whole-phase means. At 20 breaths/min even the late-phase comparison has the opposite sign. Normal splitting is not reproduced throughout the rate range. The candidate exposes this rather than shifting P₂, editing the soundtrack or substituting a target curve.

## 核验 / Verification

- `node tests/s2_clock.js`：七组工况、672 搏；五个听诊位置共 13,440 项成分与瓣膜边沿比较；103,855 个 PCG 采样与按同一关闭边沿重建的原四成分叠加逐样本相同。0.25× / 1× / 2× 下检查 84 个 Web Audio 调度事件所请求的时间（模拟调度上下文，没有播放声音，不代表实测扬声器时延）。覆盖缺事件、非唯一、NaN、同刻、反序、跨呼吸相位、搏内调频。 / Seven configurations, 672 beats, 13,440 component/valve-edge checks across five sites, 103,855 PCG samples matching the existing four-component superposition anchored to the closure edges, and 84 requested Web Audio event times at 0.25× / 1× / 2× using a mock audio clock (no audible playback; not a device-latency measurement). Missing, ambiguous, NaN, coincident, reversed, phase-crossing and mid-beat rate-change cases are covered.
- `python tests/s2_ui.py candidate.html --browser path/to/msedge.exe`：真实离线单文件入口，Edge 159.0.4402.78，检查待事件→读数→回拖→读数、英中切换、呼吸关闭、恢复默认、390 px 桌面视窗；无页面错误或网络请求。 / The local offline single-file entry in Edge 159.0.4402.78 was tested for pending → observed → rewind → observed, English/Chinese, breathing disabled, reset and a 390 px desktop viewport; no page errors or network requests.
- 只读教学层，不提供真实患者心音、人体精确度、实机音频延迟或移动 Safari 验证结论。 / Read-only teaching layer; no patient recordings, claims of human accuracy, measured hardware audio latency or actual mobile Safari validation.
