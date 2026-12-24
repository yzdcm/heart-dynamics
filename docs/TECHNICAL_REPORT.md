# 心脏动力学 V1：模型、算法与验证

**简体中文** | [English](TECHNICAL_REPORT.en.md)

> **版本范围：** 正文及实测证据对应归档 V1。后续版本分别见 [V1.1 技术增补](TECHNICAL_REPORT_V1.1.md)、[V1.2 画质与设置](TECHNICAL_REPORT_V1.2.md)以及 [V2 药理实验：方法、比较与验证](TECHNICAL_REPORT_V2.md)。下文的 V1 数据不是 V2 的验证结果。

**面向读者：** 用它讲授正常心脏生理的教师、希望读懂波形的医学生，以及维护模拟器的开发者。本文对应[公开 V1 源码快照 `bd2e2f5`][repo]。该快照根目录的 [心脏动力学-V1.html][product] 为可直接打开的离线成品，共 **5,282,108 字节**，[发行清单][hash]列出的 SHA-256 为 `efda0fcca3e4504d64a1c894892c38a0be4c790b23f4bf4aadc4948bd2c89a2a`。

**定位：正常成人心血管生理的教学模拟，不是医疗设备，不用于个体诊断、治疗或定量测量。**

V1 最值得观察的不是某个数字，而是**同一搏中，电激动、肌肉张力、压差、瓣流和观测信号怎样先后发生**。改变后负荷会改变模拟循环；只转动超声探头，则可能让某处的多普勒信号消失，却不应改变这搏泵出的血量。两种操作改变的不是同一层。本文从这个区别出发，说明哪些量由方程求得、哪些是教学投影，以及现有测试究竟验证了什么。

## 1. 系统概览：一个循环，几种观察方式

| 层 | 输入与输出 | 不应混淆的边界 |
|---|---|---|
| 控制与反馈 | 上一搏的终态、血压和充盈，加上姿势、运动、呼吸或手动干预，给出下一搏的心率、传导、收缩与负荷。[逐搏控制器][body] | 自动调节不是回放预先录好的血压曲线。 |
| 闭环计算 | 有时序的心肌激活与八个容积隔室产生压力、四瓣流量及新终态；从正向流区间提取开闭和分期。[循环内核][hemo]、[瓣事件][events] | 每搏量不是预置动画参数；也不是从屏幕上量心腔轮廓所得。 |
| 显示当前搏 | 按搏序号与搏内时间形成一份采样，供三维心脏、曲线、超声定位、频谱、心音图使用。[帧采样][frame]、[主循环][loop] | 多面板一致说明取样对齐，不是多个独立仪器相互验证。 |
| 交互与教学 | 结构与血流、冠脉循环、传导系统、自主神经、超声心动图、综合联动；另有 13 章中英图谱、7 步引导及可调整布局。[视图切换][mode]、[图谱][atlas]、[引导][tour] | 隐藏某层只改变能否看见它，不等于切除结构或关闭相应生理功能。 |

**读一搏的例子。** 在“结构与血流”或“综合联动”暂停，沿左心事件走一遍：二尖瓣关闭后、主动脉瓣打开前，两瓣都不输送前向血流，左室压可上升而容积基本不变；主动脉瓣打开后才有这次前向射血。QRS 描述心室除极，并不定义主动脉瓣开时。换到超声时，仍是同一个循环，只是选了不同的观测几何。

## 2. 血流动力学：从状态到压力、流量和每搏量

### 2.1 八个容积、四个有记忆的瓣流

状态按血流顺序为**右房 → 右室 → 肺动脉储库 → 肺静脉储库 → 左房 → 左室 → 体动脉储库 → 体静脉储库 → 右房**。四瓣各另存一个流量，所以相邻两步之间可传递的不止血量，还有流量惯性。心腔容积以 mL 计；血管储库容积是**相对无应力容积的量**，八项相加不是人体总血量测量。压力用 mmHg，流量用 mL/s；程序的搏内时钟用 ms，积分时换成 s。[状态与量纲][hemo]

以左室为例，V1 用指数被动压、主动张力项和胸内压相加：

$$
P_{\rm LV}=\frac{0.64}{c_d}\left[\exp\left(\frac{V_{\rm LV}-5}{50}\right)-1\right]+2.45\,T_{\rm LV}(t)(V_{\rm LV}-7)+P_{\rm th}.
$$

这里 $T_{\rm LV}$ 是由该搏激活和收缩力增益合成的张力，$c_d$ 是舒张顺应性倍率。右室有独立系数；两房以容积和时变弹性系数生成压力。动、静脉储库以容积/顺应性给出压力，对胸内压施加的位置和权重不同。血管床按压差/阻力传递流量；体循环低扩张压区还使电导平滑下降，静脉回流可随压差变号。显示的近端主动脉及肺动脉压含随各自瓣流变化的附加项，不应与无此项的储库压力混作同一个数。[逐项压力、阻力与交换][hemo] 这是零维集总模型；Suga 等的[犬左室压力–容积实验][suga]支持“主动弹性随搏内时间改变”这一建模思想，不是本文这些人体教学系数的实测来源。

### 2.2 积分、瓣膜与守恒

给定心率 $H$（bpm），$RR=60000/H$ ms；一搏分 $n=\lceil2RR\rceil$ 步，$h=RR/(1000n)$ s，所以每步不超过 0.5 ms，且整搏恰好覆盖一个 RR。[时序与网格][timing] 每步先用当前容积求压差；瓣流按显式更新，并投影到非负区间：

$$
Q_v^+=\max\left(0,\;Q_v+\frac{h}{L_v}\left[\Delta P_v-R_vQ_v-B_vQ_v^2\right]\right).
$$

$\Delta P_v$ 指上游减下游压力；$L_v$ 是惯性系数，$R_v$ 与 $B_v$ 分别为线性与二次损耗系数。各瓣参数独立，三尖瓣的线性阻力还随不利压差改变。因有惯性，压差刚反向不必正好是流量归零的那一步。房室再以成对通量更新，例如 $V_{\rm LV}^+=V_{\rm LV}+h(Q_{\rm MV}^+-Q_{\rm AV}^+)$。同一流量在两个相邻隔室一减一加，八个容积的变化之和理论为零，只剩浮点误差。**瓣膜反流被模型排除**，不是程序发现正常人绝无反流。[积分实现][hemo]

没有上一搏时，先重复积分使周期首尾接近，再取得参考搏；有上一搏时，从它的真实终态接续，不在每次改场景时重画一套“标准搏”。瓣流从零变正、从正变零时生成事件，含搏序号、搏内时间与绝对时间。统计射血量时识别主前向射血段；标准的可比较搏必须有单个完整配对区间，且同区间左室容积差与流量积分相合。等容舒张时间只从实际关闭和随后观察到的开放配对，必要时跨 P 波边界。快速充盈结束所用的波峰回落比例是**教学分段规则**，不是临床分期阈值。[跨搏事件与分期][events]、[射血区间与配对][pair]

### 2.3 怎样读屏幕上的数

| 指标 | V1 的定义 | 使用限制 |
|---|---|---|
| 每搏量 SV、心输出量 CO | 在可配对的主动脉射血区间，$SV=\sum Q_{\rm AV}\,h$；$CO=SV\times H/1000$，单位 L/min。 | 不用显示网格反推血量；不完整或不相容的搏不显示这些派生指标。 |
| 左室舒张末期容积 EDV、收缩末期容积 ESV、射血分数 EF | 在同一射血区间两端取左室容积，$EF=100\,SV/EDV$。 | 不是二维 Simpson 法，也不是三维临床容积测量。 |
| 平均动脉压 MAP、体表面积 BSA、心指数 CI | MAP 为该搏主动脉压的时间均值；$BSA=\sqrt{H_{\rm cm}\,W_{\rm kg}/3600}$，$CI=CO/BSA$。 | MAP 不是固定用“舒张压加三分之一脉压”估算。这里 $H_{\rm cm}$ 为身高，$W_{\rm kg}$ 为体重。体表面积使用 [Mosteller 公式][bsa]；填身高体重不等于生成该人的心脏。 |
| 左室流出道（LVOT）的速度时间积分 VTI、峰流速 | 参数页以 $A=\pi(d/20)^2$ 得左室流出道截面积（直径 $d$ 以 mm 输入，面积为 cm²），给出 $SV/A$ 与峰流量/$A$。 | 这是模型流量推得的几何量。**PW 页**另按逐点声束夹角和有效取样门积分，二者不保证相等。 |

SVR/PVR 是求解器给血管床设定的阻力换算值，暂态时并不要求等于用当下平均压差和 CO 相除的结果（储库可能还在充盈）。改身高体重只影响相应体表面积指数；改测量直径会改变速度或 VTI 换算，不会单凭测量设置重写循环已泵出的血量。实现见[逐搏指标][metrics]及[体表面积、截面积与显示规则][measure]。作为可重复的量纲检查：使用程序内置**静息参考**（80 bpm、无呼吸驱动、右冠优势；不是默认开启呼吸后的每一搏），得到 $RR=750$ ms、1,500 个时间步。左室 EDV **125.906 mL**、ESV **52.451 mL**、SV **73.455 mL**、EF **58.34%**、CO **5.876 L/min**、MAP **94.428 mmHg**。以 P 波起点为 0，二尖瓣关、主动脉瓣开、主动脉瓣关、二尖瓣再开依次为 **192.5、229.0、478.5、551.0 ms**。这些数是本版本的回归锚点，不是医学参考区间。第 9 节给出复算方法。

## 3. 身体状态：一个闭环，不是八套播放列表

自动模式用**上一搏**平均动脉压对目标值的偏差、跨壁右房压（平均右房压减平均胸内压）对参考充盈的偏差，再叠加运动指令、睡眠及呼吸项，形成交感和迷走目标。两者用不同时间尺度趋近目标；例如一阶更新为 $x'=x+(x_{\rm target}-x)(1-e^{-\Delta t/\tau})$。结果分别影响窦性起搏、房室结延迟、收缩力、舒张速度、外周阻力及静脉可动员容量，再由循环重算血压和下一搏。[反馈与负荷][body] **基准 HR 与实际 HR 不总相等**；固定心率是手动实验选项，不会把张力、传导与负荷也锁死。

| 场景或操作 | 进入方程的主要变化 | 该设置没有模拟什么 |
|---|---|---|
| 起立、坐起、抬腿 | 改变静脉可用充盈；主动起立另有快速肌泵、早期迷走撤退及暂时的外周扩张。 | 不是用一条立位压差曲线代表所有人，也不等同于被动倾斜床试验。[人体主动起立逐搏研究][stand] |
| 运动 | 设定负荷先经滤波，中央指令与较慢肌肉项叠加；回心和血管床调节、心率、收缩力、呼吸频率随之改变。 | 滑块百分数不是某人的瓦数、摄氧量或运动处方。 |
| 静息、深呼吸、睡眠 | 静息示例 14 次/min；节律深呼吸 6 次/min；安静非 REM 睡眠示例由 14 趋近 12；运动自动频率为 $14+16w(1+w)$ 次/min，$w$ 是滤波后的 0–1 负荷。呼吸相位影响胸内压、回流与迷走调制。 | 不是呼吸机模型，也不是整夜睡眠分期。约 46 次/min 对应模型接近满负荷，不是普通活动的默认值。可对照[睡眠实测][sleep]和[运动实测][exercise]，不宜照搬人群阈值。 |
| Valsalva 样刺激 | 施加限时正胸内压，撤除后观察恢复；两侧充盈与关瓣分裂随循环变化。 | 不是临床检查标准压力输入及诊断试验，短暂刺激不计作独立稳态。 |
| 手动对照 | 可分别改变基准心率及锁定、交感/迷走、静脉动员、体/肺阻力、动脉/舒张顺应性、收缩及舒张增益。 | 手动倍率不是药物剂量；切到手动也不会取消重力、肌泵、局部扩张和胸内压。 |

速率、场景限制及胸内压波形见[呼吸驱动][rrate]。改变呼吸速度时，程序为这一搏保留已过去的相位段，再从当前相位续接；场景组可恢复各自默认值。[呼吸时钟与速率控制][resp] **稳态**是数值判据：比较 3 个互不重叠的时间加权窗口；无呼吸每段 6 s，有呼吸按 1 或 2 个完整呼吸周期。HR、MAP、SV 的窗口均值极差分别不超过 2 bpm、2 mmHg、2 mL，另检 CO、SVR、CVP。对比试验从共同静息态独立演进，在 30–100 s 内达标才报告，否则留空。这个“稳态”不是判断一个人是否健康。[稳态对照算法][steady]

## 4. 电活动、监测与心音：同步不等于同一种信号

**从电到力。** 程序以 P 波起点为零；窦房结放电在此之前。前馈传导图依次安排右房与左房、房室结、希氏束、左右束支和浦肯野末梢的到达时间。自主张力改变起搏与房室传导；心房和心室的机械张力各自延迟启动。前一搏遗留的收缩或复极尾部由前一搏自身的 RR、起点和增益续接。该图用于示意正常窦性节律，不是可诱发折返、传导阻滞或房颤的组织传播求解器。自主神经模块用神经链、心丛及到窦房/房室结等的支路说明调节路径；亮点表示教学活动强弱，不是逐根神经纤维动作电位监测。实现见[神经示意和传导呈现][neuro]、[传导图与电机械延迟][timing]及[跨搏激活][activation]。[人离体心激动标测][durrer]及[在体正常人激动/复极成像][ramanathan]提供顺序与区域差异的参照，不提供本模型每一点的病人实测时间。

| 显示 | 怎样从同一搏得到 |
|---|---|
| 十二导联 ECG | 右/左房除极及房复极、室间隔、左右室激动和复极分别有时间窗、波形和导联权重。先相加得到 I、II、V1–V6；再用 III = II − I、aVR = −(I+II)/2、aVL = I − II/2、aVF = II − I/2 得其余导联。必要时叠入上一搏仍未结束的分量。QT 按当前 RR 即时估计，不模拟变频后的适应迟滞。不是用胸廓导电模型从每个细胞电位正演体表电极，也不把整段 T 波等同于一个细胞的复极。[区域波形与导联][ecg] |
| 取点动作电位 AP | 在静止网格上判定房/室、内/外膜与室间隔权重；心室位置结合浦肯野接合点的到达时间、距离及跨壁/基底延迟，组成本地激动时间 AT。按组织类型构造不同平台与复极时程，返回 AT、APD50、APD90 等；定位结果随组织运动。APD50/90 是复极达 50%/90% 的时程，ERP（有效不应期）是单独的教学参数，不是把 APD90 换个名字，也非实测刺激阈值。[组织时钟][epat]、[电位模板与不应期][membrane] |
| 通道面板 | 在给定 AP 波形上求门控，即 **AP 钳制**。普通门用中点电压的一阶指数更新，并由整搏仿射映射求周期初值。驱动力采用简化 GHK（Na、K、Ca 浓度固定），$I_f$ 组合 K 与 Na；$I_{\rm to}$ 用简化状态占比，L 型钙通道另有局部流入依赖反馈。显示的是按通道族设置尺度的相对电流，不把各行相加反推膜电位，不模拟完整钙循环或药效。[驱动力与门控][ion]、[状态占比与 AP 钳制取样][ionmodel]；可与[人类心房超速延迟整流钾电流的原研究][ikur]比较，不能据此断言所有参数已针对人类拟合。 |
| 同步监测 | Wiggers 图把压力、左室容积、ECG、瓣事件与心音摆到一条搏内时间轴；P–V 环将同一时刻的压和容积配对。游标是从当前搏取样，不是让多个图各自播放。观察“先有电激动、再有力学响应、再出现可探测信号”比比较各图峰值是否重合更有意义。[Wiggers 图][wig]、[P–V 实验][pv] |
| 合成心音与心音图 | 二尖瓣/三尖瓣关瓣分别触发 M1/T1，主动脉瓣/肺动脉瓣分别触发 A2/P2。四种确定性阻尼瞬态以 24 kHz 生成，叠加频率成分及滤波噪声；按听诊位置、模型内压力或压力上升速率、胸内压加权。缺少闭合事件就不播放该分量。声音与心音图用同一事件表；不是录音，也不是瓣叶、血柱和胸壁耦合振动的声学求解。[合成与调度][sound] 人体[超声–心音同步研究][soundstudy]说明实际可闻振动与瓣闭相关，但其起始并非必须精确等于 V1 所用的事件时刻。 |

以普通通道门控为例，每个小时间段把门的目标值 $g_\infty$ 和时间常数 $\tau$ 取在该段的中点电压，更新为 $g_{i+1}=g_\infty+(g_i-g_\infty)e^{-\Delta t/\tau}$。将整搏更新合成 $g(T)=A g(0)+B$ 后，对具有正时间常数的门使用周期初值 $g(0)=B/(1-A)$；时间常数为零的瞬时门直接取相应电压的平衡值。这避免把任意初态造成的漂移误画成开闭变化，但不会赋予电流绝对量纲。[门控实现][ion]

## 5. 解剖、运动与冠脉灌注

**外形从哪里来。** 项目自制网格描述心肌外壁、腔面与固定教学剖面，大血管根部与心房静脉接合另有几何数据。心肌位置以定标整数存储，运行时解码为顶点和索引，再计算法线、房室标签与运动权重。视觉形变把房室容积变化和张力转换为有界的长轴、径向及扭转位移，两室不是一张缩放相同比例的贴图。材质在器官坐标中生成肌束、颗粒和沟槽等表面线索；材质按角色编译，方向、光照和透明度用于辨认组织。可参看[着色器材质][anatomyMaterials]、[形变与网格组装][morph]及[材质和姿态][materials]。这些线索不代表患者纤维走向、可量取的组织厚度或力学应变。因此 P–V 曲线应用求解器容积，与用屏幕轮廓估容是不同问题。血流箭头按已归一化的累积通量沿预定路径前进，用于表示流向和相位，不是对每个红细胞做粒子追踪，更不是三维计算流体力学（CFD）。[流动进度][flowpath]

**瓣膜和血管接合。** 两个房室瓣有动态瓣叶、乳头肌与腱索。二尖瓣前外侧、后内侧两组均牵连相邻的前、后叶；三尖瓣使用自己的瓣下分布，不能照搬二尖瓣的二组连接。半月瓣不放置乳头肌、腱索。瓣叶开度沿本瓣前向流量推得，并对开闭过渡作平滑；腱索随活的两端形变和瓣下间隙更新，不解腱索张力。[四瓣定义][valves]、[瓣下连接与运动][chordae]；人体[二尖瓣装置解剖研究][mitral]可作为结构对照。主动脉、肺动脉根部及腔/肺静脉入口区分外壁、内衬与切缘，静脉与心房接合不是在心房上叠一根封口实心管。[动脉接合][arteries]、[静脉接合][veins] V1 示意左右各上下两支肺静脉；[标本研究][pulmonaryveins]亦见共同开口及额外肺静脉，[肌袖研究][sleeve]显示不同静脉差异明显，一种网格并不代表所有正常人。

**三种“看穿”不是一回事。** 透视视图改变显示透明度；固定剖面展示预制解剖开口；超声切面随探头对当帧网格求交。固定剖面为保持肺动脉根附近的心肌切缘自然，只在指定视图临时替换后壁、切缘显示几何，绘完立即恢复，不替换超声的基础网格。任意切面的闭合切缘可形成盖面，遇到内腔须保留孔洞而非补成实心圆盘。[固定剖面的隔离][teachingcut]、[自由切面与盖面][caps] 综合联动有八个独立图层，界面阻止全关，故有 255 种非空选择；默认开**心肌、大血管、瓣膜、心内血流、冠脉树、传导**，关**冠脉血流、自主神经**。自主神经调节和心脏传导是两种不同概念。改变相机或透明材质会改变投影遮挡，不能从一张重叠截图推断血管的解剖前后关系。[默认图层与可见性][layers]、[透明动脉批次][vesselbatch]

**冠脉是相对灌注演示，不是八隔室之外又多了一套有绝对定标的血管床。** 优势型切换改变后室间支（PDA）和左室后外侧支（PLB）来自 RCA 还是 LCx：本模型的右优势两者均取 RCA，左优势均取 LCx，均衡示例为 PDA 取 RCA、PLB 取 LCx；不是给出全部解剖变异的定义。[三种分支配置][corotypes] 灌注先求左右相对驱动量（$[a]_+=\max(0,a)$）：

$$
D_L=[P_{\rm Ao}-P_{\rm RA}-0.89[P_{\rm LV}-P_{\rm RA}]_+]_+,\qquad
D_R=[P_{\rm Ao}-P_{\rm RA}-0.62[P_{\rm RV}-P_{\rm RA}]_+]_+.
$$

两条驱动分别按自身在模拟区间内的均值归一化，再按远端供血床及分支归属分配；相对静脉储库的流入/排出还受心室收缩调制。[灌注和静脉储存][coro] 这样可以解释**为什么左室收缩强时，左冠灌注呈更明显的舒张期优势**，不能换算某支血管的 mL/min、流量储备或狭窄程度；右冠也不应笼统描述为“只在收缩期供血”。可与[人体左右冠脉分期流速研究][corostudy]的定性差异对读。

## 6. 联动超声：从一个探头姿态到三个观测量

### 6.1 左侧定位与右侧切面

36 个经胸预设分为胸骨旁长轴、胸骨旁短轴、心尖、剑突下、胸骨上和右侧补充窗。每个预设给出探头位置、瞄准点、标记侧与深度；自由调节旋转、倾斜、摆动、平移或深度后，用更新后的探头坐标系重新计算。左侧显示声束扇面和命中的解剖，**还显示与扫查相关的分支血管**，例如头臂静脉、肝静脉或腹主动脉分支；腔面标记沿用组织的房室分区，见[扫查结构集合][surfacemap]。这些分支不一定在普通解剖视图中展示，不等于右图生成了额外血管。图谱选窗用的是缩略图；活动成像不用缩略图充当画面。[视窗目录][catalog]、[探头坐标与调节][probe]、[定位画面][locator]

设探头原点为 $o$，左右轴、深度轴、切面法向为 $u,d,n$。对变形后顶点 $p$，取 $x=(p-o)\cdot u$、$y=(p-o)\cdot d$ 并乘投影尺度，同时取有符号距离 $s=(p-o)\cdot n$。三角形的一条边两端分居切面两侧时，沿边以 $\lambda=s_i/(s_i-s_j)$ 插值得交点；每个相交三角形贡献一段截线。**先**汇总完整心肌壁的交点，按扫描行奇偶配对填组织，**后**裁剪扇区，避免把腔洞直接涂成肌肉。若简化网格的次像素拼缝造成该行交点数为奇数，使用上一有效扫描行（无则留空）；这是显示近似，不是人体组织自动修补。切面有明确“未命中”状态。[变形与平面投影][sliceplan]、[相交与填充][intersect]

灰阶用 **660×466** 的组织反射示意掩膜；另一个同尺寸掩膜装编码后的流向。WebGL 对组织边界、邻域反射、随运动变化的散斑/细噪声、扇形边缘与增益着色，输出 **924×652**。图像并非来自原始射频回波、声束形成或完整波动方程；没有为特定探头标定传播速度、分辨率、衰减或病理纹理。没有肝实质模型，剑突下窗等解剖环境也不完整。[反射与纹理合成][echoGPU]、[当前帧掩膜][mask] 医学命名和观测方向可对照 [ASE 成人综合经胸超声指南][ase]；36 个示教窗的存在不等于本软件能替代一套临床检查。

### 6.2 彩色、PW、流量及 M 型如何区分

| 输出 | 如何计算 | 正确解读 |
|---|---|---|
| 彩色血流 | 选择被扇面扫中的示意流束，在局部形变轨迹上，用血流切向与**指向探头**的局部射线点积求符号和权重；红/蓝表达趋向/远离，而非含氧/去氧。静脉分支共用相应总体回流率的方向与相对强度。[彩流投影][color] | 彩色面积不是反流量或病变分级；未从彩色像素解算患者流场、取样混叠或真实湍流。 |
| 脉冲波多普勒（PW）示意频谱 | LVOT、二尖瓣、三尖瓣、RVOT 四处门位附着于相应流线。每个时点重新求位置与 $\cos\theta$。有效时 $v_{\parallel}=Q\cos\theta/A$（cm/s），$A$ 是对应教学截面积。门移出扇区、远离切面或接近垂直时，该点无有效速度；不是以 0 代填。[门位与方向][gates]、[谱与积分][spectrum] | 模型并未采集回波 IQ 或用 FFT 估频。流入 E/A 需跨真前搏的完整充盈、两个峰且谷部可分；重叠、缺样或未完成就暂不报告。流出道 PW-VTI 只对完整方向一致的射血段积分 $\sum \lvert v_\parallel\rvert h$。 |
| 流量曲线 | 直接画解出的瓣口 $Q(t)$，mL/s，不乘声束夹角。[流量与 PW 的分支][spectrum] | 转探头后“PW 消失、流量曲线仍在”是预期结果。两图单位不同。 |
| M 型 | 从当时的组织反射画布沿选定扫描线取样，把深度对时间写成条带；前后两搏按各自毫秒坐标保存，连续采样可延展相邻列。暂停、跳时或跨过未采集的搏不伪造缺失历史。[M 型历史][mmode] | 是从当前模型截面采出来的运动图，不是真实组织多普勒、应变或在任意时刻都可倒查的患者录像。 |

例如在心尖四腔窗选择二尖瓣 PW，可先观察同搏充盈和随探头调整的速度，再切成“流量”作对照。两者相合说明信号来源一致，不对真实人体的舒张功能分级作出判断。

## 7. 前端架构、资源调度与回退

**离线不是“第一次打开后浏览器恰好有缓存”。** 模型数据、样式、脚本、图谱缩略图以及所需的 Three.js 均嵌进一个 HTML。主页面由清单中的 68 个有序片段装配；经典 Blob Worker 用 9 个片段，其中有共用文件，两个集合合计 **69 个不同源码文件**。Worker 构建时嵌回主脚本，网络不可用也能工作；没有 Worker 仍能同步计算。在支持 WebGL 2 的浏览器里直接打开成品即可；生产运行不依赖 Python、Node、CDN、后台账号或在线模型服务。主动打开医学参考文献则需要联网。[构建清单][manifest]、[打包器][build]、[Worker 组装][pack]

| 机制 | 省的是什么 | 保持不变的是什么 |
|---|---|---|
| 主画面首批程序链接 | 本地 Three.js r160 在**首张真实可见渲染列表**上，先提交符合条件的材质/几何程序链接，再走原来的绘制和检查。不另画隐藏场景。使用相机层及可见性筛选，并排除特殊渲染目标、阴影、透射、部分形变/实例材质等非适用场景。[首帧入口][materials]、[实现及排除项][firstlink] | 没有 `KHR_parallel_shader_compile` 时保留普通路径。根据 [Khronos 规范][khr]，扩展提供完成状态的非阻塞查询，**不承诺**并行线程数和加速比例。不能用未经修改的上游库直接替换项目内的分叉。 |
| 预先求下一搏 | 支持时以 Blob Worker 提前调用同一 `solveBeat`；传回数值/导联缓冲，准备工作不推进时钟。到搏边界复核请求编号、预期序号、控制签名及模型/起态身份。失配、迟到、异常、设备资源不足或按需模式，改由主线程当场求解。[准备与验收][prefetch]、[Worker 入口][worker] | 不等待 Worker 才播放，也不以旧搏的频谱或运动代替新搏。线程之间复用同源计算，不是另一套低精度方程。 |
| 自动/提前/按需准备 | 自动策略参考可获得的逻辑核数、内存提示、输入方式以及近期绘制用时/帧间隔，分段准备传导场、切面候选和可选超声渲染器；忙于交互时推迟，页面隐藏时暂停。提示缺失并不等于硬件已被精确识别。[调度实现][prepare] | 调的是资源准备时间，不调生理步长、分辨率、抗锯齿、几何细节或播放速度。主 3D 按视窗/DPR（现有比例范围 1–2）更新绘图缓冲；超声使用自己固定尺寸的目标。[视窗缩放][resize]、[DPR 上限][dpr] |
| 裁剪、遮挡和重用 | 预先建立包围层次筛选血流箭头的组织遮挡；切面按可能穿越探头平面的三角形准备候选，姿态或形变超出适用条件则走完整路径。组织掩膜要求当前搏、时间、探头、形变、瓣叶、呼吸、几何版本及画布状态相符；彩色掩膜另核对流量与管径，变更后才重传相应纹理。[视线遮挡][occlude]、[切面候选][sliceplan]、[掩膜更新][mask] | 重用的是未变的数据，不是从上次访问硬盘读出的“同一张超声图”。探头改变时频谱取样和 M 型历史各有失效条件。 |
| 上下文失败 | 主 3D 初始化失败时显示不可用提示；超声有独立上下文，创建、预热或丢失上下文时可释放资源，更换画布，退出失败的视图以便重试。[超声失败处理][echofail] | 回退不等于存在视觉等价的纯 CPU、WebGPU 或原生 Metal 实现。 |

**数据边界。** 该版本在浏览器本机保存语言、准备策略、入门引导已读等偏好；核心运行没有要求上传患者影像或提供个人资料，见[语言偏好实现][i18n]。第 9 节所列的离线网络观察只覆盖已测入口，不能替任何第三方托管页面的访问日志或隐私策略背书。

**维护时最容易破坏的三个约定：** 第一，$RR$ 与求积步长的单位不同；第二，通量、容积和事件必须使用同一搏、同一区间；第三，显示用的剖面几何与用于扫查的基础网格不能混用。修改一处 UI 也应保留这三个约定。主脚本依赖有序装配及若干共享状态；重构宜先固定“搏状态 → 当前姿态 → 声束/取样 → 图表”的接口和回归输出，再拆分长渲染函数，而不是只以行数衡量复杂度。

## 8. 性能证据：冷开收益不代表连播提帧

下面是**既有同机交叉实测的汇总，不是此次文档复验重新跑出的硬件耗时**。一台 Windows 笔记本，RTX 3060 Laptop 级独显、165 Hz 显示环境，Edge 159（ANGLE/D3D11）；A 为首屏优化前的直接对照（HTML SHA-256 前缀 `fb59471b`），B 为本文 V1。两者运行时差异位于主渲染器的首屏链接调度与对应的 Three.js 实现，不是解剖或求解器降级。首屏端点为**导航开始至首个有效主 3D 帧的 GPU 完成检查**，不是 DOM 就绪、空白占位符出现，也不是显示器扫描输出。

| 实际运行次序 | A：首个有效 3D 帧 | B：同一端点 | 两者相差 |
|---|---:|---:|---:|
| 先 A 后 B | 2,974.6 ms | 1,918.5 ms | 1,056.1 ms（35.5%） |
| 先 B 后 A | 2,929.5 ms | 1,444.8 ms | 1,484.7 ms（50.7%） |

同进程稍后首次点击进入心尖四腔（A4）在这两组中分别是 406.2 → 312.8 ms、367.5 → 303.1 ms；另有对 B 不利的慢样本。**不单独宣称首次 A4 稳定加速。** 同机另有 12 个交错顺序的稳态观测窗口，以下为浏览器动画回调（rAF）帧间隔 P50/P95，单位 ms：

| 连播画面 | A：P50 / P95 | B：P50 / P95 |
|---|---:|---:|
| 综合联动 | 8.1 / 16.2 | 8.1 / 16.3 |
| 固定剖面 | 8.2 / 16.3 | 8.1 / 16.2 |
| 超声 A4 | 16.2 / 24.3 | 16.2 / 24.5 |

**可以得出：** 在这台指定机器、这两组冷开中，主 3D 首帧提前约 1.06–1.48 秒；本组稳态观测看不出稳定收益。**不能得出：** 所有设备都快 35%–51%，或把上述 rAF 间隔的倒数写成实呈 FPS。样本量小，数据是项目设备记录摘要，对照构件与原始硬件跟踪不随 V1 仓库分发。将来若做跨机对照，至少固定版本、视口/DPR、驱动与后端；冷开使用不同全新浏览器配置、交换 A/B 顺序，分别测首帧、首次 A4、热切换和稳态，保留慢样与尾部分布。实际呈现速率要用呈现系统单独测量。

## 9. 如何重建与复验

先检出[固定 V1 快照][repo]，在该快照的仓库根目录运行。若系统的 Python 命令名为 `python3` 或 Windows 的 `py -3`，替换下列 `python` 即可。

```sh
# 仅 Python 3.10+ 标准库：生成 dist/心脏动力学-V1.html，不覆盖根目录成品
python build.py
# 在临时目录再次重建；验证根目录 HTML 摘要，并逐字节比较
python tests/check_release.py
# 可选：已安装 Node 时，同时检查两段内联主脚本和 Worker 的语法
python tests/check_release.py --syntax-check
# 数值内核：V8 需 Node；JSC 需另有可加载的本地 JavaScriptCore 库
python tests/check_engine.py --engine v8
python tests/check_engine.py --engine jsc
# 真实页面：需事先安装 Python Playwright 及其 Chromium
python tests/check_offline_entry.py "心脏动力学-V1.html"
```

已有可运行的 Chromium 时，最后一条也可通过 `--browser` 指定其可执行文件。重建不需浏览器，离线功能测试不测网络下载速度。构建从 UTF-8 源片段生成固定 CRLF 的成品；Git 属性禁止对根目录交付 HTML 作文本换行归一化。[发行校验][releasecheck]、[换行策略][attr]、[数值测试][numtest]、[离线入口测试][uitest]

**复算第 2 节的静息例子。** 在仓库根目录的 Python 解释器中运行以下内容；只需本地 Node，既不打开浏览器也不改源码。报告中的瓣事件由各自的实际开/关时间取得，正好可以手算一遍射血时长与等容舒张时长。

```python
import subprocess
from pack_worker import render_worker

js = "const self = {};\n" + render_worker() + """
const m = processSolution(simulate(conduction(restDrive)), 0);
console.log(JSON.stringify({
  hr: m.hr, rr: m.rr, dt: m.dt, n: m.n, metrics: bodyValues(m),
  events: m.beats[0].leftEvents.map(e => [e.key, e.open, e.local])
}, null, 2));
"""
subprocess.run(["node", "-"], input=js.encode("utf-8"), check=True)
```

### 对指定版本实际验证了什么

| 证据 | 结果 | 不能据此声称 |
|---|---|---|
| **本报告复验：公开构建** | 直接取固定公开提交，Python 3.12.16、Node 24.24.0；语法检查通过，重建的 5,282,108 字节与根 HTML 逐字节一致。[清单所列的 69 项][manifest]均有归属。 | 这是从交付源码重现制品，不是从零重演美术创作过程。 |
| **本报告复验：公开数值测试** | 分别用 V8、JavaScriptCore 执行 6 个场景 × 4 组心率配置 × 12 搏。每种引擎 288/288 搏均可配对；同一引擎内以模拟 Worker 消息入口和同步内核比较嵌套对象、数组字节及导联。最大 $\lvert EDV-ESV-SV\rvert$ 均为 $3.70\times10^{-13}$ mL 以下，各记录到 18,720 个待传输缓冲（累计）。[实际断言][numtest] | 两条分支调用同一生理内核；不是独立生理模型交叉验证，不是浏览器真实线程运输的全故障测试，也不等于 Safari GPU 已测。 |
| **本报告复验：另行检查物理量和跨搏边界** | 八个场景各 14 搏：先算 8 搏自动状态，再依次锁定 40、80、125、160、60、100 bpm，各算 1 搏。共 112 搏、167,680 个时间样本。八隔室总容积相对开头的最大搏末偏差 $1.14\times10^{-11}$ mL；左室逐步收支残差不超过 $1.43\times10^{-14}$ mL，主动脉流量积分与报告 SV 的残差不超过 $2.85\times10^{-14}$ mL。受检压力/容积/流量样本无非有限值，四瓣的最小前向流量均不小于零；四个衍生肢体导联恒等式最大残差小于 $9\times10^{-8}$ 信号单位。 | 额外抽查，不是上一行公开测试自带的全部断言。有限组合的守恒不能保证所有输入、无限时长或患者准确性。 |
| **本报告复验：公开单页离线入口** | Linux、Chrome for Testing 151.0.7922.34、软件 WebGL。打开根 HTML，依次操作六个模块并返回，实际在 36 窗目录选 A4；右侧画布 924×652、声束命中，页面异常和受检 GL 错误为 0。观察到本地文件及 Blob 请求，无 HTTP(S) 请求；该环境自然走无 KHR 扩展的路径。 | 这是实际 UI 功能通路，不是硬件计时，也不是全部操作、触屏或无障碍认证。 |
| **本报告复验：逐窗固定时相抽查** | 同一 Linux 软件后端，36 个预设各取搏内相位 0.082、0.610：72/72 状态声束命中，从每个状态读取左右画布、组织和彩色掩膜、频谱的时间/投影速度/原始量三组数组；奇交点扫描行合计 0，页面异常 0。仅查 V1，未另算 A/B 对照。 | 为了同态可比，冻结播放推进后取样；不是自由探头、每个时刻或跨 GPU 的全覆盖。 |
| **既有同制品对照** | 在另一版 Linux Chromium 软件后端（158）上，V1 与首屏改动前版本的 36 窗 × 两个固定时相共 72 对状态中，左右两画布 RGBA、组织/彩色掩膜及 $t/v/\mathrm{raw}$ 频谱数组摘要逐对相同。Windows Edge 指定机型亦曾从根页面通过六模块与 A4 功能检查。 | 不是本报告复跑的 A/B 对照；不是跨平台像素必然逐位一致。其余旧原型的性能或视觉结论不移作 V1 实测。 |

### 已知边界与后续验证优先级

1. **跨设备。** 已有 Windows 独显的指定配置/浏览器记录和 Linux 软件渲染功能证据；未取得本版本在原生 macOS Safari、iPhone/iPad Safari、仅 Windows 核显及各驱动组合上的全面实测。窄视口、模拟触摸和 JavaScriptCore 数值测试通过都不能替代真实 Safari。每台机器须分开验证「能否打开和出图」「能否完成交互」「首屏是否加速」；手机文件预览器并不一定执行完整网页。
2. **医学有效性。** 项目回答的是“先发生什么、变化向哪边、互相如何对应”。不能据相近的静息数字或同源曲线的一致性推出新药、瓣病、心律失常或个体病程；尚无患者级校准、临床诊断准确度或超声设备级验证；本版也不解病理性反流和狭窄，见[程序内的模型边界][eduLimit]。若作为课程材料，优先由教师在真实图像和病例中补充解剖变异、病理情况及人与示意模型的差别。
3. **回归优先顺序。** 改循环先核八隔室收支、射血配对、跨 RR 的事件和 ECG；改几何要同时查表面、固定剖面、透明层叠及扫查视图，尤其是动脉根、静脉口和瓣下组织；改调度则核对当前搏、探头姿态、上下文失效和自然回退，最后才比较同硬件的冷开与稳态。

**许可与资料来源。** 原创代码、心脏网格、36 张图谱缩略图及原创教学说明按项目 [MIT 许可证][license] 分发。Three.js r160（本地修改）保留上游 MIT；内嵌 Earcut 2.2.4 保留 ISC。再分发请保留相应许可与署名，见 [NOTICE][notice]。文献链接用于对照生理机制或检查规范；没有拿论文、指南或机构署名当作软件获认证的依据。

[repo]: https://github.com/yzdcm/heart-dynamics/tree/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d
[product]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/%E5%BF%83%E8%84%8F%E5%8A%A8%E5%8A%9B%E5%AD%A6-V1.html
[hash]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/release.sha256
[body]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/solve-next-beat.js#L43-L96
[hemo]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/hemodynamics.js#L1-L90
[events]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/hemodynamics.js#L98-L180
[frame]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/sample-frame.js#L1-L24
[loop]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/core/loop.js#L220-L268
[mode]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/core/controller.js#L297-L307
[atlas]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/layout/atlas-guide.html#L3-L15
[tour]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/layout/tour.js#L1-L12
[suga]: https://pubmed.ncbi.nlm.nih.gov/4691336/
[timing]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/beat-timing.js#L1-L55
[pair]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/hemodynamics.js#L182-L228
[bsa]: https://pubmed.ncbi.nlm.nih.gov/3657876/
[metrics]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/circulatory-metrics.js#L1-L11
[measure]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/charts/hemodynamic-measurements.js#L1-L18
[stand]: https://pubmed.ncbi.nlm.nih.gov/2022542/
[sleep]: https://pubmed.ncbi.nlm.nih.gov/12433860/
[exercise]: https://pmc.ncbi.nlm.nih.gov/articles/PMC8896992/#T4
[rrate]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/solve-next-beat.js#L1-L41
[resp]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/layout/resp-control.js#L2-L24
[steady]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/charts/reference-and-steady-state.js#L8-L84
[neuro]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/conduction-and-nerves.js#L202-L249
[activation]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/beat-timing.js#L106-L139
[durrer]: https://pubmed.ncbi.nlm.nih.gov/5482907/
[ramanathan]: https://pubmed.ncbi.nlm.nih.gov/16606830/
[ecg]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/beat-timing.js#L56-L105
[epat]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/tissue-electrophysiology.js#L25-L103
[membrane]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/tissue-electrophysiology.js#L105-L164
[ion]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/ion-channels.js#L1-L110
[ionmodel]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/ion-channels.js#L111-L190
[ikur]: https://pmc.ncbi.nlm.nih.gov/articles/PMC5425383/
[wig]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/charts/wiggers.js#L12-L115
[pv]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/charts/linked-monitors.js#L331-L393
[sound]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/audio/phonocardiogram.js#L1-L95
[soundstudy]: https://pubmed.ncbi.nlm.nih.gov/6858903/
[anatomyMaterials]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/surface-materials.js#L798-L825
[morph]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/surface-materials.js#L828-L942
[materials]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/surface-materials.js#L3-L51
[flowpath]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/hemodynamics.js#L308-L314
[valves]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/anatomy.js#L171-L176
[chordae]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/valves-and-chordae.js#L244-L345
[mitral]: https://pmc.ncbi.nlm.nih.gov/articles/PMC10105398/
[arteries]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/anatomy.js#L1-L87
[veins]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/venous-junctions.js#L1-L109
[pulmonaryveins]: https://pubmed.ncbi.nlm.nih.gov/26793429/
[sleeve]: https://pubmed.ncbi.nlm.nih.gov/32621361/
[teachingcut]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/core/loop.js#L190-L216
[caps]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/section-and-m-mode.js#L1-L146
[layers]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/combined-mode.js#L1-L162
[vesselbatch]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/core/loop.js#L105-L188
[corotypes]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/coronary-supply.js#L1-L6
[coro]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/physiology/hemodynamics.js#L268-L306
[corostudy]: https://pubmed.ncbi.nlm.nih.gov/34338643/
[surfacemap]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/section-and-m-mode.js#L270-L306
[catalog]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/view-catalog.js#L1-L57
[probe]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/probe-and-linked-render.js#L1-L76
[locator]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/probe-and-linked-render.js#L290-L342
[sliceplan]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/section-and-m-mode.js#L414-L487
[intersect]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/section-and-m-mode.js#L544-L590
[echoGPU]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/scan-and-doppler.js#L91-L191
[mask]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/section-and-m-mode.js#L743-L830
[ase]: https://www.asecho.org/guideline/comprehensive-tte-in-adults/
[color]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/section-and-m-mode.js#L663-L699
[gates]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/section-and-m-mode.js#L599-L661
[spectrum]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/scan-and-doppler.js#L289-L355
[mmode]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/section-and-m-mode.js#L833-L914
[manifest]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/manifest.json
[build]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/build.py#L6-L55
[pack]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/pack_worker.py#L7-L15
[firstlink]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/vendor/three-r160.js#L32-L70
[khr]: https://registry.khronos.org/webgl/extensions/KHR_parallel_shader_compile/
[prefetch]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/core/prefetch-beat.js#L3-L70
[worker]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/worker/entry.js#L1-L19
[prepare]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/core/prepare.js#L1-L103
[resize]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/core/controller.js#L151-L162
[dpr]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/charts/linked-monitors.js#L1-L12
[occlude]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/render/streamlines.js#L56-L209
[echofail]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/echo/scan-and-doppler.js#L44-L89
[i18n]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/layout/localization.js#L86-L103
[releasecheck]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/tests/check_release.py#L1-L35
[attr]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/.gitattributes
[numtest]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/tests/numerical_kernel.js#L1-L47
[uitest]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/tests/check_offline_entry.py#L1-L57
[eduLimit]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/src/layout/dialogs.html#L96-L109
[license]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/LICENSE
[notice]: https://github.com/yzdcm/heart-dynamics/blob/bd2e2f5220fd89c02bd4ebf92bcc009a7f1f842d/NOTICE.md
