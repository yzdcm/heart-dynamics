# 默认双室机械整合：独立数值门槛 / Default biventricular mechanics: independent numerical gate

## 中文

本检查不建立独立人体校准体系。它检查冻结教育模型的初始条件、机械负荷、药代和循环守恒、真实测量窗口及可重复性；无真实患者数据、临床剂量、诊断或性能推断。

运行：
```
node tests/default_mechanics_gate.cjs <候选源码目录> <该目录构建的离线HTML>
```
测试会从 Git 固定提交 b5386ba6d6747531b7d61c06ac8e9c80a80c2642 读取先前源码作为数值控制，将候选的生产初始化、周期静息参考、指标和声音事件函数与成品 HTML 的真实嵌入 Worker 联检；不是开发预览，不开启浏览器、播放音频或重做性能测量。输出 JSON 包含候选 SHA256、各实测统计和场景/预设端点。其他既有专项（冠脉每步端口平衡、原六药/新增六药受体及剂量边界、呼吸分裂/声音合成、超声）继续照常运行，不因本测试替代。

门槛：
- 产品默认及完整重置明确为 mode 3，旧 mode 0 明确复现冻结旧种子/参考和数值。每种机械模式和优势型独立静息缓存；无呼吸、无药首搏压力和充盈反射误差为零，下一搏数值与周期参考近似一致。打开呼吸时允许生理性RSA，并按原模型呼吸逻辑。
- 同种机制、共同初始种子/参考下，12 药既有数值路径不变。八场景暖机、特定刺激、静息恢复均有限；按时间加权比较末段结果。静息的宽松数值检查、主动起立压力先降后调节、抬腿增加充盈、运动增加CO/HR、睡眠降低HR/MAP等是模型方向检查，不是人体参考区间。
- 每搏 8 或 10 个有效血容量库守恒；阀流量不混入容量。心包额外共同外压只加入一次，RA 跨壁压从RA压力扣胸压与心包压力。冠脉两支路实际有符号端口、受压储量及非冠外周阻力保持同一闭环；冠脉回放使用真实共同外压。每搏腔内PV净功由真实容积变化复算，不等于PVA/氧耗。由真实心搏流量和容积验收SV/EF/CO/VTI，不可比时不造数；声音事件只按真实关瓣时刻，不把无事件标为零。
- 12药在默认模式3的低/共同/高归一化模型剂量、不同内源神经输入/直接/自动状态、配对、停泵、解析洗脱和清除过渡下检查药物状态、受体净激活方向和输入上限；机械开关必须保留同一已提交时钟、历史、药代及药理会话状态。与实际嵌入Worker的取样结果逐字节比较。高剂量外推和不可比指标均明确统计，不宣称人体极端药理可靠。
- 若最终包含成人变异，逐个参考/久坐老年/耐力训练老年在 mode0/3 做各自无药静息参考、运动、定量冠脉与β1药理方向检查，验证缓存区分、相同被动尺度不凭空造出差异、切换机制保留成人预设和药物，逐样本复算左室被动尺度与右室压力。分组是隔离的教学假设，不包含真实个体/全身老化或训练适应模型。

### 默认机械分支预跑（尚非最后多功能合并成品）

成品 SHA256 50ebcb38abc8b4e900a88094cc196628bd5dee7a65b16d0e31b61cda25b0b935。默认mode3无呼吸无药静息参考：HR 80 bpm，MAP 94.09195 mmHg，LVEDV 130.52894 mL，SV 73.28602 mL，CO 5.86288 L/min，LVEF 56.14542%，RA跨壁压 2.80285 mmHg；周期残差 1.797×10^-4 mL；首搏MAP差 −4.77×10^-5 mmHg，最大种子变化 1.21×10^-4 mL，第一搏神经工作点误差为零。显式0、相同模式老状态与冻结数值保持精确一致。预跑通过135+96搏冻结对照、54初始静息搏、1151场景搏、192冠脉组合搏、672药理搏、260次真实内嵌Worker等价检查；综合2069搏最大全环误差3.87×10^-12 mL，冠床及Ao/RA端口局部最大1.32×10^-12 mL，外功复算差4.66×10^-15 J，2069项VTI、8276项真实心音事件、2069项S2测量，48搏外推、零不可比。结果只适用于预跑哈希；最终成人预设和其他可视化改变合入后必须重新运行脚本。

## English

This gate checks a frozen educational model's initialization, mechanical loading, drug disposition, conservation, event-derived measurements and reproducibility. It is not an independent human-validation program or a clinical-dose, diagnostic, or performance claim.

Run the command above with the candidate repository and its exact built offline HTML. The test loads production initialization, periodic reference, measurements, and sound-event functions, and invokes the worker extracted from the actual candidate. The comparison reads the fixed previous commit. JSON records the candidate SHA256, observed count/error estimates, scenario and adult-preset endpoints. No browser, audio playback or performance benchmarking. Continue the existing dedicated coronary, pharmacology, ultrasound, and respiratory-sound checks separately.

Acceptance:
- Product startup and full reset explicitly select mode 3. Explicit mode 0 reproduces the previous reference and numerical path. Rest source matches each selected mode; no spurious no-breath/no-drug first-beat arterial/filling reflex. Active breathing retains modeled RSA.
- Same seed, reference and selected mode must preserve prior numerical paths. Eight scenario warm-up/stimuli/recovery trajectories use actual beat data and time-weighted final windows. Rest sanity guards, pressure recovery on standing, filling on leg raise, exercise HR/CO rise, and sleep decline are model checks, not clinical reference ranges.
- Eight or ten volume stores remain closed, and valve-flow states are not counted as volume. Common pericardial pressure applies once; RA transmural pressure subtracts thoracic and pericardial pressure. Coronary real signed ports, effective stores and noncoronary peripheral resistance share the circuit; replay uses recorded common external pressure. Net ventricular intracavitary PV work is independently checked using measured volume endpoints, not PVA/oxygen. SV/CO/EF/VTI are checked against actual flow and volume; missing/incomparable results are not fabricated. S1/S2 components arise only at real valve closures.
- All twelve agents exercise the normalized low/common/high inputs, low/high neural drive, direct and automatic modes, pairing, pump stop and explicit washout/clear. Input and dose bounds, receptor net activation, and carried PK are checked. Mechanical comparison switches preserve the actual live state/time/history/drugs. Packed worker sample equality and extrapolation counts are reported, not used to assert extreme human physiology.
- If adult variants are included, isolated reference, older sedentary and older endurance presets are checked in modes 0 and 3, including mode-specific reference caching, exercise, quantitative coronary flow, and direct beta1 response. Verify LV passive multiplier in the pressure equation, no spurious independent RV multiplier, equal-scale outputs and preserved drug state/preset after mechanical switching. These presets illustrate one passive-filling model assumption rather than individualized aging/training physiology.

### Mechanics-only preflight (not the final multi-feature candidate)

SHA256 50ebcb38abc8b4e900a88094cc196628bd5dee7a65b16d0e31b61cda25b0b935. Mode3 rest reference: HR 80 bpm, MAP 94.09195 mmHg, LVEDV 130.52894 mL, SV 73.28602 mL, CO 5.86288 L/min, EF 56.14542%, transmural RA 2.80285 mmHg. Periodic residual 1.797×10^-4 mL; first MAP change −4.77×10^-5 mmHg, seed difference up to 1.21×10^-4 mL, no artificial reflex. 135+96 frozen comparison beats, 54 quiet initialization beats, 1,151 scenario beats, 192 coronary-combination beats, 672 drug beats and 260 packed-worker equivalence checks passed. Across 2,069 tested beats, total mass error ≤3.87×10^-12 mL, local coronary/Ao/RA port error ≤1.32×10^-12 mL, net-work cross-check ≤4.66×10^-15 J, 2,069 VTI checks, 8,276 genuine valve closure sound events, 2,069 S2 measurements, 48 extrapolation flags, zero incomparable measurements. These results describe only the specified preflight hash; rerun with the complete integrated adult/other feature candidate.

## 最终冻结候选实测 / Final frozen candidate result

实际离线 HTML SHA256 **49ece47ff2a5b9385aabcca4b03368c7fb9e343d140d0399d60a68488380efcc**，本独立门槛完整退出码0。完整报告：[default-mechanics-final.json](default-mechanics-final.json)。135 搏显式旧模式0与冻结源码逐取样相同；96 搏同种子、同模式、同参考及12药的旧内核路径相同。默认静息54搏、场景及成人轨迹1541搏、冠脉组合192搏、药物过渡672搏、成人额外联动18搏，共2,477个实测搏、296次真实嵌入Worker数值比对。全环最大容量误差3.8654×10^-12 mL，冠床/Ao/RA局部误差9.3082×10^-13 mL，RA跨壁压复算误差0，PV外功复算最大4.6629×10^-15 J。2,477项可比VTI/泵功能、9,908个真实S1/S2关瓣成分及2,477对S2，零不可比、828个药代延续状态，60搏有原模型外推标志。最大暴露上界比1.0000000000000004（双精度舍入）。

三成人预设均在mode0/3通过静息种子/缓存、运动HR/CO、冠脉守恒、β1直接药理的方向及开关联动。默认mode3参考/耐力训练老年只共享同一左室被动曲线（无额外训练史机制），静息EDV130.529 mL、MAP94.092 mmHg；久坐老年例仅乘1.4左室被动压力，EDV125.526 mL、MAP90.515 mmHg。默认参考30秒运动末段HR108.785 bpm、CO9.066 L/min；八场景恢复门槛通过。以上是教学假设下的模型结果，非个体或人群预测。

**保留S2方向局限。** 真实关瓣边沿与S2记录完全对应，但普通静息呼吸按实际事件相位分组的平均分裂为吸气12.89 ms（18搏）/呼气18.00 ms（23搏），深呼吸则为18.58/13.76 ms。旧版常速实验已记录类似相位滞后，参见旧S2_BREATHING_CANDIDATE.md及final-s2.json。不能宣称普通呼吸分裂方向普遍准确，不能强制移动P2/A2制造教材曲线。

Exact final offline HTML SHA256 **49ece47ff2a5b9385aabcca4b03368c7fb9e343d140d0399d60a68488380efcc** passed the complete independent gate (exit 0). Full result: [default-mechanics-final.json](default-mechanics-final.json). 135 explicit legacy-mode-0 beats and 96 common-reference/common-seed/same-mode beats match the frozen numerical path. 54 default quiet, 1,541 scene/adult trajectory, 192 coronary combination, 672 drug-transition, and 18 additional adult-interaction beats comprise 2,477 validated beats; 296 exact actual packed-worker comparisons. Maximum total-volume error 3.8654×10^-12 mL, coronary/aortic/RA local error 9.3082×10^-13 mL, RA transmural cross-check zero, net PV-work error 4.6629×10^-15 J. 2,477 VTI/pump checks, 9,908 genuine S1/S2 closure components, 2,477 S2 pairs, zero incomparable measurements, 828 PK carry checks and 60 existing-model extrapolation flags. Largest exposure-envelope ratio 1.0000000000000004 is double-precision rounding.

All adult presets passed modes0/3, distinct/equal resting reference cache handling, exercise HR/CO directions, coronary conservation, direct beta1 response and mechanical switching with active exposure. Mode3 reference and older endurance share the same isolated LV passive curve, giving resting EDV 130.529 mL and MAP 94.092 mmHg. The older sedentary illustrative 1.4× LV passive pressure yields EDV 125.526 mL and MAP 90.515 mmHg. Default reference 30 s exercise terminal HR 108.785 bpm, CO 9.066 L/min. All eight recovery gates passed. These conditional model outputs do not predict individual or population aging/training physiology.

**Known S2 direction limitation retained.** Timings faithfully follow actual closures, but ordinary resting breathing in this run shows mean inspiration/expiration splits of 12.89/18.00 ms (18/23 beats), whereas deep breathing gives 18.58/13.76 ms. Previous ordinary-rate model results document similar respiratory-phase lag. No claim of generally accurate ordinary respiratory split direction; no fabricated A2/P2 offsets.
