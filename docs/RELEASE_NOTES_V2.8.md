# 从 V2.7 到 V2.8：参考人群与药理对照
# V2.7 → V2.8: Comparing reference subjects and drug inputs

V2.7 已经有七个健康示例。V2.8 让你回答一个更具体的问题：**换了人群之后，如果要公平比较，该保持什么相同？** 下面三组实验不需要录入个人资料。

V2.7 already had seven healthy examples. V2.8 asks a more specific question: **when the subject changes, what should stay constant for a fair comparison?** Try these three experiments without entering any personal data.

### 1. 同一把尺看心脏 / Use one scale for both hearts

在「设置 → 生理」选较小成人和高大成人，保留「3D 同比例」。此时画面差别表示相对大小；关闭同一比例才会让各自铺满画面。心超始终按自己的厘米标尺换算。再打开「稳态对比」，让两组都静息平卧。在不加药、关闭呼吸扰动的参考快照中，两组每搏量约 **65.2 和 87.0 mL**，心指数却都是 **3.43 L/min/m²**。前者是总量，后者除以了各自的体表面积；相似是当前缩放规则的结果，不代表两个真人也应相同。

Choose the smaller and taller adults under **Settings → Physiology**, leaving **Common 3D scale** on. Their displayed sizes can now be compared; switch it off to fit each to the frame. Echo always uses its own centimetre scale. In **Steady-state comparison**, set both arms to supine rest. At drug-free rest with respiratory modulation off, stroke volumes are about **65.2 and 87.0 mL** but cardiac index is **3.43 L/min/m²** in both. One measure is absolute; the other divides output by each subject’s own surface area. Equality follows from the size model, not from a claim about any two people.

**主体与测量是两回事。** 测量页里改身高、体重只会改变该页指数的分母，不会换掉这颗心的体型、药代或 A/B 的分母。从一个独立体型切到另一个会从静息重开，清除药物与历史；带药切换时可以取消。

**Changing a measurement is not changing the subject.** Editing height or mass in Measurements changes that page’s index denominator, not the heart, its PK or either comparison arm. Switching to a different-size subject restarts at rest and clears drugs and history. You can cancel that switch when drug state is present.

### 2. 哪些差异只在刺激后出现？ / Which differences require a stimulus?

10 岁、15 岁示例不再只靠体型或心率区别：传导时序和主动脉弹性储器也不同。看同一搏的心电和主动脉压；这不是把成人曲线在屏幕上压短或压矮。老年组可单独切换「降低 β 增频反应」：手动模式下解除心率锁定，增加正向交感输入，再比较开关前后。静息中性输入下未必有差异，正是这个开关要分离的机制。原有久坐/耐力训练的被动充盈差异仍保留。

In the age-10 and age-15 examples, conduction timing and the aortic reservoir now differ, not just body size and resting rate. Look at the ECG and aortic pressure on the same beat: these are recalculated rather than compressed adult plots. For an older adult, unlock heart rate in manual control, raise positive sympathetic drive and toggle **Reduced beta chronotropy**. A neutral resting input need not change. The switch isolates the stimulated rate response; it does not replace the existing sedentary/endurance passive-filling comparison.

在同样的无药、静息、关闭呼吸扰动条件下，10 岁示例的 PR 从 V2.7 的 159.6 ms 变为 136.6 ms，15 岁从 163.6 变为 147.6 ms。这是年龄示例的区别，不是把原 PR 判为异常。

At matched drug-free rest with respiratory modulation off, PR changed from 159.6 to 136.6 ms at age 10, and from 163.6 to 147.6 ms at age 15. This makes the examples developmentally distinct; it does not classify their earlier PR intervals as abnormal.

第三心音的跟随充盈模式现在也适用于较小和高大成人。标记仍取决于那一搏的快速充盈，并非开启后每搏必有；音频可以保持关闭。老年和未成年示例没有相应标定，不能用「没有画标记」推断人听不到 S₃。

Filling-triggered S₃ now also supports the smaller and taller adult examples. The marker is conditional on that beat; audio can remain off. Older and pediatric examples are not calibrated for this event. A missing marker is not evidence of an absent human heart sound.

### 3. 同量、同浓度、同泵速：并非同一个问题 / Same amount, concentration or rate?

| 想保持什么相同？ / What stays constant? | 看哪里、会有什么不同？ / What to compare |
|---|---|
| 单次注入：总量 / Bolus: total amount | 总量相同，中央分布容积不同，初始血浆增量 ΔCp 就不同。 / The same amount in different central volumes gives different initial plasma increments. |
| 单次注入：初始 ΔCp / Bolus: initial ΔCp | 系统按各体型反算总量。初始增量相同并不保证后续暴露或效应室曲线一致。 / The required amount depends on the subject. Matching the initial increment does not match later exposure or the effect-site curve. |
| 持续输注：目标平台 / Infusion: target plateau | 默认稳态对照让各臂保持同一目标，泵速随各自清除率改变。 / By default the arms target the same plateau; the required rates follow their clearances. |
| 持续输注：实际泵速 / Infusion: actual pump rate | 两臂沿用相同泵速，平台随清除率改变。举例：较小成人的 NE 平台设 0.50 U/L*，同泵速给高大成人，对照平台约 0.36 U/L*。 / Both arms keep the same rate; the plateaus differ. A rate giving 0.50 U/L* for NE in the smaller adult gives about 0.36 U/L* in the taller model. |

稳态对比是独立推演，不会推进直播时钟，也不会重放刚刚给的一次注入；已停泵的药物在长期对照中洗脱。所有 U、L* 都是模型单位，无人体剂量换算。未成年示例不开放给药或药代对照。

The steady comparison runs separately. It does not advance live time or replay a recent bolus; after a pump stops the long-run comparison allows washout. U and L* are model units with no human-dose conversion. Pediatric dosing and PK comparisons remain unavailable.

### 怎样看待空值和警告 / How to read a gap or warning

同泵速不等于两臂都在同一展示范围。一臂若进入扩展教学范围，会标出具体人群、药物和平台；超过硬上限则不给该臂一个伪精确的数。输入框拒绝一种总量时，图中也不会画出它的假设曲线，已经给过的药仍在模拟中。若一项药物停泵、另一项仍在输注，稳态对照只保留后者的平台。在两个心搏的交界处给药，会先记完上一搏，再记录给药时点。换体型时心超会按新主体重新取景；同一主体的自由扫查或调深不会因此跳回预设视角。

At a fixed pump rate, one arm may enter the extended teaching range while the other does not. The warning identifies the subject, drug and plateau. A hard ceiling instead yields no result for that arm. An invalid bolus has no projected curve; previous simulated exposure is not erased. When one agent is stopped and another is still infused, only the active infusion has a long-run plateau. A dose at a beat boundary is recorded after the completed beat is committed. Echo re-fits when subject size changes, without sending an ordinary free scan or depth adjustment back to its preset view.

**性能怎么读 / Performance caveat.** 在这台机器的 RTX 3060 上，自然播放心超的一批对照中，长帧指标 p95 从 24.40 升到 32.15 ms；固定相机、声束和播放轨迹复测为 27.95→27.65 ms，AMD 核显自然播放为 24.50→24.45 ms。第一次测到的变慢没有在同轨迹下稳定重现，不能概括成「一定更慢」或「完全没有退化」。[完整同机对照](verification/v2.8/PERFORMANCE.md)。

In one batch on this machine’s RTX 3060, natural echo playback frame-interval p95 increased from 24.40 to 32.15 ms. The matched camera/beam/trajectory retest gave 27.95→27.65 ms, and natural AMD integrated-graphics playback gave 24.50→24.45 ms. The initial slowdown was not stable on the matched trajectory. Neither a universal slowdown nor regression-free performance follows. [Full performance comparison](verification/v2.8/PERFORMANCE.md).

[更新日志 / Changelog](../CHANGELOG.md) · [技术报告与核验证据 / Methods and verification](TECHNICAL_REPORT_V2.8.md)
