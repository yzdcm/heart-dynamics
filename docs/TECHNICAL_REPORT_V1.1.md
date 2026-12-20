# 心脏动力学 V1.1 技术增补 | Heart Dynamics V1.1 Technical Addendum

**简体中文** | [English](#english) · [V1 技术报告](TECHNICAL_REPORT.md) / [V1 technical report](TECHNICAL_REPORT.en.md)

## 版本与证据

本文对应 [V1.1 源码快照 `34ae125`][v11]。单文件成品 [心脏动力学-V1.1.html][html] 为 **5,291,305 字节**，SHA-256 为 `404d6780342d06c4f49308ff402a4e1cf2e44d75abb0aa130655555788afb4f6`，与通过复验的 R4 候选逐字节一致。本页只说明 V1.1 的变化和证据；八隔室循环、瓣流、电活动、冠脉相对灌注、合成心音及超声投影和采样的基础算法仍以 [V1 技术报告](TECHNICAL_REPORT.md)为起点。不能把 V1 历史测试的耗时直接算作 V1.1 的增益。

## 关键修订

| 位置 | 实现变化与读法 |
|---|---|
| 综合联动：仅大血管 · 外观 | 用独立标记区分仅大血管和带叠加层的组合，防止降主动脉及下腔静脉沿用用于冠脉或其他叠加的淡化规则。只改指定材质分支，不改网格，不封管腔，也不取消有意的透视效果。[组合条件][combo] · [着色器][surface] |
| 结构与血流：外观、剖面、透视 | 切换普通结构画法不再调用相机归中；原转角、平移、缩放用于同角对照，显式复位仍可用。[控制逻辑][control] |
| 超声 M 型：未采样留白 | 离开 M 型或超声视图时标记采样中断，保留既有两搏条带与已采样列。恢复时先写新采样而不是用回返画面补画空档；随后才允许连续列插值。留白不是组织消失。[中断与恢复][mscan] · [退出探头视图][unmount] |
| 右室流量：重叠与每搏量 | 当前点可标记前向流入/流出重叠及净流向。若既有判据判右室每搏量不可比，且有配对的主肺动脉射血段，则把它与各三尖瓣前向流区间取交集，以采样步数乘步长给出重叠时长。该说明不随游标移开而消失；条件不再成立时不显示。因为容积变化反映流入减流出，不能把容积降幅当作肺动脉总流出。扫描到的重叠是模拟现象，不是正常时相模板或临床诊断阈值；本次未改求解方程。[读数逻辑][overlap] |
| 图谱与可访问性 | 图谱记住当前会话的章节和滚动位置，跟随中英文状态设置标题和控件标签。等容收缩练习从当前搏取真实分段，带到 P–V 环或 Wiggers 图并定位到同一段；若本搏无独立分段，则提示，不强行跳到假定时刻。[图谱阅读器][atlas11] · [产品测试][uitest11] |

## 复验覆盖与限制

- **数值：** V8、JavaScriptCore 各 288 搏与 R3 的数值结果一致。这个比较不代表独立生理模型、患者校准或跨浏览器渲染验证。
- **真机和图像：** Windows Edge／RTX 3060 Laptop（D3D11）上通过六模块、同角切换、指定 A4 与 IVC 检查；抽查同设置同相位的灰阶和彩流一致。没有覆盖所有设备、自由探头姿态或相机角度。
- **性能：** 仅大血管指定测法的 CPU 提交时间中位数为 **4.50 → 4.50 ms**（R3 → V1.1）。这个值不是实呈帧率，也不支持跨设备提速结论。
- **尚无定论：** 旧截图中主动脉附近的疑似透空未能在原机位与时相精确复现，未列为已修复。没有仅凭暗带外观就封闭正常管腔。

使用仓库首页的[重建与验证命令](../README.md#从源码重建)，同时检查发布摘要、数值与离线 UI。模型仅用于教学，不含患者或真实人体数据，不用于临床诊断、治疗或个体定量测量。

<a name="english"></a>
## English

### Version and evidence

This addendum describes the [V1.1 source snapshot at `34ae125`][v11]. The standalone [心脏动力学-V1.1.html][html] is **5,291,305 bytes**, with SHA-256 `404d6780342d06c4f49308ff402a4e1cf2e44d75abb0aa130655555788afb4f6`. It is byte-identical to the retested R4 candidate. This page covers V1.1 changes and evidence, while the [V1 technical report](TECHNICAL_REPORT.en.md) provides the baseline algorithms for the eight-compartment circulation, valve flow, electrophysiology, relative coronary perfusion, synthetic heart sounds and ultrasound projection and sampling. Historical V1 timings are not performance gains attributable to V1.1.

### Key changes

| Area | Implementation and interpretation |
|---|---|
| Integrated view: great-vessels-only Surface | A distinct marker separates great-vessels-only rendering from combinations with overlays, preventing the descending aorta and IVC from inheriting fading intended for coronary or other overlays. Only the specified material branch changes; meshes, open lumens and deliberate transparency are intact. [Combination condition][combo] · [Shader][surface] |
| Structure & Flow: Surface, Section and Transparency | Switching render modes in the ordinary anatomy view no longer recenters the camera. Existing rotation, pan and zoom are retained, and the explicit reset remains available. [Controller][control] |
| Ultrasound M-mode: blank gaps | Leaving M-mode or the ultrasound view marks the trace as interrupted, retaining the existing two strips and sampled columns. The first sample on return is plotted without filling the gap using the new image. Adjacent interpolation is allowed again only after that sample. A gap does not signify missing tissue. [Interruption and resume][mscan] · [Leaving the probe view][unmount] |
| RV flow: overlap and stroke volume | A local note can flag concurrent forward inflow and outflow and their net direction. If the existing RV comparability rule fails and the main pulmonary ejection interval is paired, the note intersects that interval with the tricuspid forward-flow spans. Duration is overlapping sample count times timestep. This beat-level explanation survives cursor movement and clears when the criteria no longer hold. Volume change represents inflow minus outflow, so a decline in volume alone cannot give total pulmonary outflow. Overlap here is simulated, not a normal phase template or clinical threshold. The solver equations did not change. [Explanation logic][overlap] |
| Atlas and accessibility | The atlas retains chapter and scroll position during the session and keeps titles and control labels aligned with the selected language. The isovolumetric contraction exercise uses the current beat's actual phase segment in either the P–V loop or Wiggers diagram. If there is no separate segment, it reports this without jumping to an assumed timestamp. [Atlas reader][atlas11] · [Product test][uitest11] |

### Verification and limits

- **Numerics:** The results of 288 beats in each of V8 and JavaScriptCore matched R3. This is not validation against an independent physiological model, clinical calibration or cross-browser rendering evidence.
- **Hardware and images:** Windows Edge with RTX 3060 Laptop GPU (D3D11) passed the six modules, same-pose switching and selected A4/IVC checks. Selected matched-phase grayscale and color views agreed. Not all devices, free probe configurations or camera angles were covered.
- **Performance:** Median CPU submission for the specified great-vessels-only case was **4.50 → 4.50 ms** (R3 → V1.1). This is not measured presentation rate or evidence of a cross-device speedup.
- **Unresolved observation:** A suspected see-through area near the aorta in an older screenshot could not be reproduced at the original pose and phase and is not listed as fixed. No normal lumen was sealed based solely on a dark band.

Use the [build and verification commands](../README.en.md#rebuild-from-source) to check the release digest, numerics and offline UI. The simulator uses no patient or real human data and is for education only, not clinical diagnosis, treatment or individual quantitative measurement.

[v11]: https://github.com/yzdcm/heart-dynamics/tree/34ae1254483c25ba6514dfafaf25d5797151f774
[html]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/%E5%BF%83%E8%84%8F%E5%8A%A8%E5%8A%9B%E5%AD%A6-V1.1.html
[combo]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/src/render/combined-mode.js
[surface]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/src/render/surface-materials.js
[control]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/src/core/controller.js
[mscan]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/src/echo/section-and-m-mode.js
[unmount]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/src/echo/probe-and-linked-render.js
[overlap]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/src/charts/linked-monitors.js
[atlas11]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/src/layout/atlas-reader.js
[uitest11]: https://github.com/yzdcm/heart-dynamics/blob/34ae1254483c25ba6514dfafaf25d5797151f774/tests/check_product_ui.py
