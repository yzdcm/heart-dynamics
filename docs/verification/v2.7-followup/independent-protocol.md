# V2.7 补充：局部声窗独立审查 / Local acoustic observability review

## 生理与成像学判据 / Physical and modality basis

- 此模型的“声窗”是每个切面固定的合成胸壁/含气肺界面；真实探头的位置与方向决定仿真中射线是否相交。这里的“真正被挡”指**此模型的界面几何判断**，不是实际患者声窗预测、原始射频或声束形成。没有完整胸廓、肺边界、旁瓣、多重反射、折射、阵元孔径、TGC、探头场模型。 / "Actually blocked" is interpreted as a ray or represented sample whose pulse path intersects the synthetic obstacle, not an anatomical prediction or hardware measurement.
- 影像上的声影可遮住深部结构和颜色，不应遮住仍有清晰通路的表浅部或另一条声线上的返回。开启教学声窗不意味着所有多普勒都失效。增益放大剩余信号，不恢复硬遮挡。若使用已有随深度和频率变化的衰减函数，只把它当成显示强度或是否可用的教学因子，**不能乘在速度、方向、血流、位移或压差本身上**。如果在频率切换时研究 PW/Color Nyquist，必须区分独立的折叠与衰减。 / Shadowing is spatial. Attenuation changes confidence/display power rather than true projected velocity. Frequency affects penetration and can separately change the Nyquist limit; these mechanisms must not be conflated.
- **彩色 / Color:** 按真实扇面像素路径/位置裁切模拟散射信号。不能用整段管道、整瓣膜或整个彩色模式开关代替局部判断。软衰减只影响色彩可见强度；血流向、符号及 alias 规则不变。没有信号的区域不表示没有流。
- **PW / Pulsed wave:** 依据门的位置、声程、深度、相交、角度。以前有效的投影速度在清晰声路上应保留；阻挡后的门不能显示谱包络/采样值/由它派生的速度测量。门的只有几何示教而非真实采样体积功能时，应明确这一点。 门被挡不是 v=0。 / Mask gate-level returns, not every PW selection. A missing return is not a zero-velocity datum.
- **CW / Continuous wave:** 没有距离定位或 PW 采样门这个概念；取实际 CW 发射束与所描绘流路相交中**可收到回声的部分**。先排除被挡段再选择正/负极值；不可先取全局最高速度后仅按一条射线中心或一个 PW 深度给它标签。二维灰度深度的变化不能伪装成 CW 的范围门。另注明它只在教学模型所表示的 flow tracks 中采集，而非全体声束散射。 / Filter accessible flow segments before the extrema. No invented depth-localized CW measurement.
- **TDI / Tissue Doppler:** 基于实际选定瓣环运动的投影并逐样本判断，非全局封锁。无回声段缺失，不用零填充/插值/邻近未挡组织补上；由缺失段影响的 s′/e′/a′ 检测和任何后续比值不应声称完整。 / Track the selected tissue with explicit missing-return semantics.
- **M 型 / Motion mode:** 一条声线每个深度随时间的返回。逐深度遮住障碍远端、保留还能到达的近端；先无条件画完整组织图再仅隐藏实时读数仍然不够。回放的时间轴、捕获间断和缺测要区分，不把断续 B/M 图硬接成真实组织踪迹。 / Mask time-depth echoes, preserve the time base, and distinguish unrecorded intervals from acoustically unavailable samples.
- **Q 与内部生理 / Solver Q:** 非声学的真实模型内部解算器流量不受遮挡影响；也不能让原有 solver cardiac metrics 冒充取得的超声测值。内部模型心律、腔室运动、声音、压力、冠流不改变。关闭声窗恢复原数值、原模式和显示；清除由声窗产生且会影响新采集的陈旧缓存，历史不能混淆不同采集条件。

## 独立冻结矩阵 / Frozen independent test matrix

以下为开发候选完成之前冻结的测试意图。优先实际 Edge 无网络环境，固定同一模拟状态。外部研究只支持机制和观测边界，不对模型衰减系数作人体精确拟合。 / All are engineering/teaching checks, not claims of clinical calibration.

| 编号 | 实验 / Experiment | 通过要求 / Required result |
|---|---|---|
| A0 | 同一时相及窗口，原 V2.7 与候选 OFF / baseline-vs-candidate off | 所有5种显示模式 + 彩色开关、固定时相波形/数值、渲染指纹等于基线；不以肉眼大致相同代替。数值与内部生理精确，GPU像素按重复采集噪声说明。
| A1 | 清晰、局部、完全遮挡 / Clear, partial, no-contact full | 实际基线 384 射线组成，计算几何分类；部分遮挡保留同一画面或同一组门中清晰返回；无接触所有声学信号缺失；真实Q不变。若当前预设没有清晰信号，则寻找不同合法窗口/探头姿态记录，而非试图强迫其出现。
| A2 | 障碍前后同一射线 / Near/far same ray | 不把远方遮挡回溯到障碍之前的采样；几何中心射线与 384 纹理离散边缘存在不到一个像素的采样差须说明，测试远离边界。
| A3 | 色彩图 / Color pixel differential | 比较 OFF 原有彩色与 ON; 清晰区有颜色而障碍远端本应有颜色之处不再出现；不能把彩色全关；强增益不能恢复硬声影；透明度及增强不能导致速度符号翻转。
| A4 | PW / 每个门的逐阶段 | 原本有限且路径清晰的数据仍可读；同门有部分无回声时留下缺失点，而非0；完全被挡无谱/读数；不能在原始就没信号的相位假造“拦截”。选择不同门可得到不同可见性。
| A5 | CW / whole ray | 改波形的 PW 门选项、取样门深度不改变同条 CW 可见返回；向有效无遮挡流路移动束可出现原本可测速度；挡住所有实际可采集流路时没有谱/读数；若仅一部分候选流路被挡，不显示障碍后的正/负极值。若几何示例难同时出现前后段，须用自己独立构造的近/远散射段检查聚合顺序。
| A6 | TDI / two annular sites | 至少一个清晰瓣环实际波形仍有效；被挡瓣环或某些时刻缺失，检测峰只在可观测且相位完成的样本上；禁止不完整峰值和伪连线；按位切换或解除遮挡应重新生成正确波形。
| A7 | M型 / time-depth | 开启/变更扫描位后新捕获窗口无障碍后深部组织线；仍可见的部分保留。全遮挡没有组织迹；Q/时间轴仍正常。独立保存能够比较的图像。
| A8 | 频率、增益与深度 / Frequency, gain, range | 既有2/3/5MHz等设置按未挡路径现有衰减规律；固定几何和真实流下，变化是强度/可见性而非真值；若声学发射频率与 Doppler 折叠频率分开，文案说明二者。改变显示深度不能把障碍后的同一真实目标变成清晰；不改变CW范围门。
| A9 | 接触/平移/旋转 / Translation, tilt, contact | 超出模型接触域或背离胸壁路径全遮挡，恢复接触重获信号。平移或 tilt 改实际相交；并非全局开关或测试夹具特例。声窗位置判定单位须跟成人/两种儿童的比例标尺一致。
| A10 | 缓存和状态 / Cache and interaction | 高频切换声窗、采集模式、视野、深度、门/侧别、频率、重置，检查重新采集而不是留旧谱。固定声窗、探头、时相的 OFF 原本输出不变；启用后 UI 显示遮挡/未测而不是故障或病理。英文/中文一致。

**完成判据 / Completion:** 记录同一最终 HTML 的 SHA256、运行环境、成功/失败、明确未覆盖情形。若部分走纯几何、其他走真实浏览器，则分别标注；不把测试脚本中的合成构造称为真实人体检查。 / State the artifact hash, test modes, actual measurements and untested cases. Do not generalize to clinical echocardiography or all devices.

## 原始权威资料 / Direct primary authority

1. Saric et al. ASE cardiac ultrasound artifact guideline (JASE, 2026). §2.5, §4, §5.1：真实超声的局部声影和彩/谱伪影、PW距离门及 CW 距离定位局限。 [Guideline and DOI-linked document](https://www.asecho.org/guideline/identification-and-mitigation-of-cardiac-ultrasound-artifacts/) · [Full guideline](https://www.asecho.org/wp-content/uploads/2026/05/PIIS0894731726000386.pdf).
2. Mitchell et al. ASE guideline for comprehensive adult TTE (JASE 2019). §6：PW 流路特定取样位置、CW定向、TDI选取组织及谱质控。 [Primary guideline](https://www.asecho.org/wp-content/uploads/2019/01/2019_Comprehensive-TTE.pdf).
3. ASE comprehensive pediatric TTE guideline (2024). 不同体型与频率在穿透和分辨率间有权衡，不能把成人3D参考外形和衰减参数当儿科解剖或滤波设计。 [Primary guideline](https://www.asecho.org/wp-content/uploads/2024/02/2024-Peds-TTE_PIIS0894731723006223.pdf).
