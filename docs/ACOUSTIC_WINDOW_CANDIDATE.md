# 声窗遮挡与深度衰减示教 / Acoustic window & depth attenuation lesson

## 使用 / Use

打开超声心动图 → 右侧扫描工具栏「声窗 / Window」→ 开启灰阶声窗示教，选择 2、3 或 5 MHz 的示教频率，返回扫描。此功能默认关闭，恢复默认时关闭并恢复 3 MHz。

Open Echo → **Window** in the scan toolbar → enable B-mode teaching, choose an illustrative 2, 3 or 5 MHz, and return to the scan. This is OFF by default. Reset turns it off and restores 3 MHz.

- 移动或旋转三维探头、选择不同切面，观察近场反射和远方阴影。尝试胸骨旁长轴与心尖四腔，再比较剑突下。标签上的肋骨、肺百分比是合成遮挡射线数占总采样射线数的比例，不是失去多少心脏面积、组织体积或实际接收能量。探头穿入合成界面或声束朝外时，标作超出示教接触范围，不作清晰声窗。
- 增益增大可提高未遮挡回声亮度，不会恢复遮挡之后不存在的信号；改变深度、提高频率，在同一近似软组织传播模型中额外衰减增加。
- 本示教只生成灰阶图像。彩色血流、解剖标注及 PW、CW、TDI、M 型读数暂停，避免靠不含遮挡路径的采集模型给出貌似受遮挡的有效结果；可选 Q 仍显示真实循环求解器流量，明确与超声区分。关闭声窗立即恢复原扫描和彩流偏好，M 型由当时实际可观察的样本继续，省去不可观察的间隔。

- Translate or rotate the real 3D locator probe or choose another view. Compare parasternal, apical and subcostal examples. Rib/lung percentages report fractions of synthetic sampled rays, not cardiac area, tissue volume, or received energy. Moving through the synthetic contact surface or aiming away does not count as a new clear window.
- Gain brightens available echoes but cannot recover blocked signal. A deeper path or higher teaching frequency produces additional modeled loss in the same illustrative homogeneous soft tissue.
- B-mode only. Color, anatomy labels, PW, CW, TDI and M-mode acquisition/readouts are suspended to avoid implying that the unattenuated sampling algorithm has measured through an obstruction. Q remains the distinctly labeled circulation solver flow. Disabling the lesson restores the original scan and color preference; M-mode resumes from truly observed samples without filling the suspended interval.

## 模型 / Model

每个预设的探头原始位置和方向定义局部二维胸壁/肺界面。以原三维模型的厘米比例，将当前真实探头射线与固定合成平面求交，计算肋骨条带和含气肺边界遮挡。胸骨旁/心尖/肋间、剑突下及胸骨上窝使用不同的示意几何。该局部示意不会随探头移动一起移动；更换预设会重建局部界面。因此它不能解释不同预设之间患者真实的连续胸壁解剖。骨和含气界面简化为强反射线和深部无信号阴影；并未实现肋骨的三维网格、肺的实际呼吸运动、折射、多径、复杂混响、声束宽度、散射或原始 RF/IQ。

Each preset defines a synthetic local wall/lung patch in the original model coordinates. The live locator's ray and model scale are used to intersect fixed planes; rib strips and air-interface margins differ among intercostal/apical, subcostal and suprasternal examples. The patch is anchored to the preset, not the moving probe, and changes on selection of another preset. It cannot represent chest anatomy continuously across presets. Strong superficial reflection and a deep signal void illustrate blocking; there is no anatomical rib mesh, actual respiratory movement of lung, refraction, multipath, reverberation, beam-width, scattering or RF/IQ computation.

示教的往返额外衰减采用 `L = 2 × 0.45 × f(MHz) × d(cm) dB`，映射为 `max(0, 1 − L/80)` 的任意显示压缩，叠加至原灰阶像素。0.45 是纯示教的近似均质软组织损失系数，并非已校准心脏、肋骨、肺或患者；MHz 是此示教的独立控制，不影响模型的多普勒 PRF 或既有信号。阴影射线的阻挡深度存入 384 格一维射线纹理、开启后才创建独立 shader。关闭时仍运行原 V2 灰阶/彩流 shader 字符串和原材质，不降低分辨率、不改变任何方程、频谱、组织运动、药理或声学音频。

Illustrative extra round-trip loss is `L = 2 × 0.45 × f(MHz) × d(cm) dB`, mapped to brightness by the arbitrary compressed display factor `max(0, 1 − L/80)`. The 0.45 coefficient is a homogeneous soft-tissue example, not a calibrated cardiac, bone, lung or patient parameter. The lesson frequency is independent of the actual Doppler PRF and its existing synthetic signal. A 384-bin ray texture encodes shadow depth, and the optional shader is constructed lazily. Off uses the original V2 grayscale/color shader string and material at the original resolution; no equations, spectra, tissue motion, pharmacology or audio are changed.

依据仅用于方向和现象说明：美国超声心动图学会 2026 指南说明遮挡可隐去深部结构，换位、换声束角度、增益及频率设置等可帮助判断和缓解伪影。本模型不能把像素缺损当作病变，也不作临床检查。 / Qualitative grounding: the ASE 2026 guideline discusses obscured structures and mitigation of artifacts by changing probe position, insonation angle, gain, frequency and other settings. This lesson does not turn signal loss into pathology or perform a clinical exam. [ASE guideline](https://www.asecho.org/guideline/identification-and-mitigation-of-cardiac-ultrasound-artifacts/).

## 核验 / Verification

`python tests/acoustic_window.py candidate.html --baseline frozen.html --browser path/to/msedge.exe`

离线 Edge 159，924×652 B-mode/彩流实际扫描像素；原 shader 字符串逐字相同。冻结 HTML 自身重开同一相位也可能存在极少量 1/255 单通道波动，故逐像素检查允许不超过 16 个通道各 1/255；默认关态、只开关一次、换探头姿态和切面后恢复均通过（有多次完全一致的结果）。模型血流、选项和探头位置相同。扫查 2→5 MHz 实际图像变暗；遮挡区抽取像素在改变增益时仍相同；实际探头平移、旋转、声窗选择和深度控制经过测试。离开示教接触范围不展示声学测量。验证四种声学谱模式的暂停、Q对照、跨模式、英中切换、复位及390px窄屏弹窗。无页面错误或 HTTP/WS 请求。仅为软件行为测试，不是独立人体生理、移动设备真机或超声波形验证。

Offline Edge 159, actual 924×652 scan pixels: original shader source is byte-identical. Even reopening the frozen HTML can produce a tiny 1/255 channel difference at the same phase. The per-pixel check therefore allows at most 16 channels to differ by 1/255; initial disabled state, on→off and returning to the original pose after view/gain/mode changes all passed (multiple comparisons were exact). Model hemodynamics, controls and pose matched. The actual image darkened from 2→5 MHz; a selected deep shadow pixel was invariant to gain. Real probe translation, rotation, window switching and depth control were exercised. Loss of synthetic contact does not yield acoustic readings. Acoustic trace suspension, Q comparator, mode re-entry, bilingual switch, reset and a 390px narrow desktop viewport were covered. No page errors or HTTP/WS requests. Software behavior only, not independent human, mobile-device or acoustic waveform validation.
