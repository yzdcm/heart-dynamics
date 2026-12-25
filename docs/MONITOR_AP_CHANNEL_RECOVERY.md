# 原动作电位 / 膜电流 / 心室耦联的历史与恢复核查
# Historical audit of the AP, membrane-channel and ventricular E–C views

## 源码追溯 / Source history

| 监测 / Monitor | 原版 / Origin | 真实内容 / Actual content | 模型性质 / Model |
| --- | --- | --- | --- |
| 动作电位 / Action potentials | V2.3 已存在；panel 7、apPanel | 双点 A/B，17 个组织/传导部位，7 组对照，AT、APD₅₀、APD₉₀、RT₉₀、ERP*，局部采样，时序定位、慢放 | 地方组织动作电位示教 / Site-specific AP teaching |
| 电位与通道 / AP & ion channels | V2.3 已存在；panel 7 + ionPanel | 10 类通道依细胞类型显示；相对电流和通透性，双样本叠加、相对激活对齐、自动跟随、0期放大、峰值定位、门控构象/离子流、通道详情与参考依据 | 动作电位钳示教，a.u. 相对单位，不是真实测得绝对电流密度 / AP-clamp teaching, arbitrary units |
| 心室兴奋–收缩耦联 / Ventricular E–C | V2.5 新增；panel 8、ecLab | 全程、膜电流（12 个电流选项，刺激电流、总离子电流及 dV/dt）、钙循环（RyR2/SERCA）、肌丝、横桥及压力/主动应力 | 与同搏心室压力连接的数值细胞模型，pA/pF 等；并非旧多组织门控图 / Numerical ventricular cell model coupled to same-beat mechanics |

在 v2.3→v2.5→v2.6 的旧图表文件 Git blob 完全一致：src/charts/action-potential-and-channels.js = 4bbfd4f32204f08250f680e0f3474a7f291d9f49。V2.7 的旧图表只修改动作电位按钮的两处回退文字；新耦联面板仅更改自己的回退文字。四版的 src/physiology/ion-channels.js（0d77b0dd6eb10e12e5631fa4deb658a9da33782b）与 src/physiology/tissue-electrophysiology.js（2038bb0ae437208531b4829f1a4b46dde6c8a9b9）内容完全相同。并未删除原图、通道、模型或旧的门控详情。V2.7 将原入口折叠，旧版本已有只在传导、自主调节和综合联动中显示 panel 7 的限制。

The old AP/channel chart's Git blob was identical in V2.3, V2.5 and V2.6. V2.7 changed only two return labels in that chart, and one label in the independent E–C panel. Both tissue electrophysiology and ion-channel backends are byte-identical across all four releases. The original features were concealed by navigation rather than removed. The three-module visibility restriction predated V2.7.

## 导航调整 / Navigation restoration

将旧动作电位的纯电位及电位与通道两个原视图以独立入口直达，同时保留两者原来的内部互切。新心室耦联继续独立。不要用新心室数值电流替换原先多组织电位钳门控图，也不要把原通道的相对值标成物理绝对电流。原图选择部位在各模块都可使用；具体3D点击采样仍以当前可见结构为界，不宣称所有模块都展示传导结构。

Expose AP-only and paired AP/channel views as independent entries while retaining the original in-panel switch. Ventricular E–C remains separate. Never substitute numerical ventricular currents for the multi-tissue gating teaching diagram or relabel arbitrary units as absolute physical current. The site selectors work across visual modules; direct model sampling is bounded by visible anatomy.

## 实际回归 / Browser verification

使用 tests/monitor_ap_channel_recovery.cjs，在静音离线 Edge 中用真实控件核对旧版和调整后的监测，检查实际 Canvas 非空、两样本、17部位、7对照、10读数、窦房结起搏电流和心室快钠、通透性/电流、门控详情与其边界说明、放大、AP-only 与原成对图往返、以及独立 E–C 的 12 电流选项。

Run tests/monitor_ap_channel_recovery.cjs on an offline HTML entry; use --expanded for navigation that exposes the original views in all six modules, and --both to exercise bilingual controls. It checks actual nonblank plots, site selectors, paired metrics, membrane-current/permeability controls, gate details, zoom, both old views, and the separate numerical E–C currents when available.

实测结果（此导航候选独立于其他补丁）：V2.3 与正式 V2.7 原支持的 3 个模块各通过；monitor-first.html（人口代理的导航恢复候选）六模块中英各通过，共 12/12。没有浏览器异常，无音频。源代码检查同时确认隐藏的传导层不显示取样标记、不进行选点，肌肉取样仅针对可见壁层，拒绝非心肌/传导 mesh。

Results on the isolated navigation follow-up: the three originally supported modules passed on both V2.3 and the released V2.7. All six visual modules in the restored-navigation candidate passed in both languages (12/12), without page errors or playback. Source review confirms that invisible conduction layers are not pick targets and their probe pins are hidden; myocardial picking remains tied to visible tissue and excludes non-myocardial meshes.

原始浏览器结果 / Browser evidence: docs/verification/v2.7/monitor-recovery-v23.json, monitor-recovery-v27.json and monitor-recovery-expanded.json in the same folder.
