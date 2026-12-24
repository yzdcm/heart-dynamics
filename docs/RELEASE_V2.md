# 心脏动力学 V2：药理实验 | Heart Dynamics V2: Drug lab

**[在线打开 / Open the live demo](https://yzdcm.github.io/heart-dynamics/)** · [中文技术报告](https://github.com/yzdcm/heart-dynamics/blob/main/docs/TECHNICAL_REPORT_V2.md) · [English report](https://github.com/yzdcm/heart-dynamics/blob/main/docs/TECHNICAL_REPORT_V2.md#english)

## 中文

这一次可以直接做个对照：去甲肾上腺素在模型里刺激心脏、同时升高血压；保留自动反射或固定神经输入，心率的变化方向会不同。点底部的紫色注射器即可开始，在六个既有模块间切换不会重置实验。

- **新实验**：六种教学药物；归一化单次注射或持续输注；支持调速、停泵、洗脱，区分血浆与效应室浓度。
- **看机制**：在 β₁、α₁、β₂、M₂ 四个受体上分辨占有、激活和阻断，再看同一搏的 HR、PR、MAP、CO 和阻力。图谱新增中英文药理章。
- **做对照**：可以在同一生理状态下比较无药、单药或一种激动剂加一种阻断剂；两组独立运行，不会改变主实验的时间或泵速。
- **验证**：73 个源片段可逐字节重建；630 搏无药跨版回归、288 搏内核及 4,460 项药代/受体等式检查通过；3,240 搏带药检查中有 372 搏被明确标为外推。Windows Edge 离线实测六模块、药理操作、A4 成像与双语布局。没有跨设备提速或临床验证声明。

离线使用：解压发行包，在支持 WebGL 2 的浏览器双击 `心脏动力学-V2.html`；不需登录或安装。**仅供教学**：U/L* 为归一化单位，不对应临床剂量、血药浓度或患者反应。

## English

Try this comparison: in the model, norepinephrine stimulates the heart and raises pressure. Preserve the reflex loop or hold neural input fixed and the heart-rate change can reverse. Open the purple injector at the bottom; switching between the six existing views keeps the experiment running.

- **Experiment:** Six teaching agents, normalized bolus or continuous infusion, pump-rate changes, stop and washout. Separate plasma from effect-site concentration.
- **Mechanism:** Distinguish occupancy, activation and antagonism at β₁, α₁, β₂ and M₂; follow HR, PR, MAP, CO and resistance on the same beat. The bilingual atlas adds a drug-lab chapter.
- **Comparison:** Compare no drug, a single infusion, or one agonist plus one blocker at a matched physiological state. Independent A/B runs do not advance or change the live experiment.
- **Verification:** 73 fragments reproduced the artifact byte for byte; 630 unmedicated beats matched V1.2, 288 kernel beats passed and 4,460 kinetic/binding equality checks passed. Of 3,240 medicated beats, 372 were flagged outside the model’s example range. Offline Windows Edge covered six views, drug controls, A4 imaging and bilingual layouts. No claim of clinical validation or cross-device speedup.

Offline: extract the release package and open `心脏动力学-V2.html` in a WebGL 2 browser. No installation or sign-in. **For teaching only:** U/L* is normalized; it does not specify a clinical dose, measured plasma concentration or patient response.

**HTML SHA-256**: `bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7` (5,415,362 bytes).

[完整更新日志 / Full changelog](https://github.com/yzdcm/heart-dynamics/blob/main/CHANGELOG.md) · [复验命令与边界 / Verification and limits](https://github.com/yzdcm/heart-dynamics/blob/main/docs/VALIDATION_V2.md) · [许可与第三方署名 / Licenses and notices](https://github.com/yzdcm/heart-dynamics/blob/main/NOTICE.md)
