# 成人正常生理对照 / Normal adult physiology comparisons

## 中文

在设置 → 生理实验 → 成人正常生理，选择以下三个**教学预设**：

- **参考成人**：原参考左室被动舒张压–容积曲线，倍率 1.00，不代表特定年龄、性别、体型或统计人群。
- **健康老年 · 久坐**：同容积下左室的被动压力倍率 1.40，为示例性较低顺应性，不是疾病模型。
- **健康老年 · 耐力训练**：倍率 1.00，与参考的左室曲线完全相同，示意长期耐力训练保留近参考的舒张性质。不是不同的校准人体模型。

研究依据：[Arbab-Zadeh 等，Circulation (2004)](https://doi.org/10.1161/01.CIR.0000142863.71285.74) 比较健康老年久坐者、同龄 Masters 耐力运动员与年轻久坐对照，使用右心导管与超声构建左室充盈压力–容积关系；年轻及长期训练的组曲线较接近，健康老年久坐组的顺应性较低。[Bhella 等，JACC (2014)](https://doi.org/10.1016/j.jacc.2014.03.062) 在 102 名筛选健康老年人中进一步比较长期运动量分组，并用改变前负荷的导管/超声测量研究舒张性质。两项是健康人分组研究，而非个体预测或对本模型的实测验证。

**1.40 是未校准的设计参数，只表达方向**，不是论文中的指数刚度常数或实际组均值的直接转换；1.00 不是统一人群正常值。没有拟合患者或个体资料、年龄依赖分布、体型、性别、血压、HR、最大摄氧量或疾病。长期耐力训练与当前动态运动场景是不同概念。已有身高、体重、BSA、CI、SVi、动态运动和原收缩/舒张速度独立控件保持原样。

### 方程和状态

原模型左室被动压力项为 P_passive,LV(V) = 0.64 × expm1((V−5)/50) / cd。变异参数 s 仅乘在此项上；左室主动弹性项、右室和胸内压均不更改。外层心包压力只加一次。室间隔传力中左室被动压力局部斜率也乘同一 s，主动弹性斜率不乘 s。手动双室顺应性系数 cd 仍作用于原有被动项；s 与 cd 的作用可叠加但含义不同。

- 按机械模式及成人预设计算相配的无药、静息周期解作反馈参考；避免将另一预设的压力目标当作本预设目标。
- 实时切换仅重算待播放心搏，保留已发生的循环、血液体积、时间、药物状态及当前急性情境；清除过期稳态/比较缓存。不代表人在短时间中衰老或训练完成。
- 点“重新实验”才使用当前选择的静息周期解重放，此操作按原设计清药；“恢复默认”回到参考成人。
- 稳态对照中的 A/B 各自可选成人预设，分别推演自己的参照循环，保留相同机械/冠脉模式、调节设置与各组选择的归一化药物平台，不修改正在播放的实验。
- 心室压容、药物、冠脉数值都是同一合成教学模型的结果；不能转化为人体绝对差异、运动建议、风险或诊断。

## English

Settings → Physiology lab → Adult physiology offers three illustrative presets based on an **isolated** normal-human diastolic contrast:

- Reference adult: the original LV passive pressure–volume curve (scale 1.00), without an assigned age, sex or body size.
- Healthy older, sedentary: an illustrative 1.40 factor on LV passive pressure at matched volume, representing lower compliance. This is not disease.
- Healthy older, lifelong endurance: keeps the reference curve (scale 1.00), illustrating preservation of youthful-like compliance observed in selected long-term endurance-trained older adults; **not a separately calibrated human curve**.

[Arbab-Zadeh et al. (2004)](https://doi.org/10.1161/01.CIR.0000142863.71285.74) compared selected healthy older sedentary subjects, age-matched Masters athletes and young controls using catheterization and echocardiography under altered filling. [Bhella et al. (2014)](https://doi.org/10.1016/j.jacc.2014.03.062) performed a related cross-sectional evaluation in 102 screened healthy older adults across lifelong exercise groups. These studies support the direction of the isolated contrast, not calibration or validation of this model. The factor 1.40 is an **illustrative design value**, not a fitted group mean or transformation of the published exponential stiffness constants. No individual records, group distributions, chronic remodeling, aerobic capacity, disease, age-specific HR, body dimensions or contractility were fabricated. Lifelong training is distinct from the acute exercise control.

### Equations and experiment semantics

An LV-only multiplier s rescales the existing passive term, P_passive,LV(V) = 0.64 × expm1((V−5)/50) / cd, before thoracic and pericardial loads and separately from active elastance. The LV passive slope in the septal transfer calculation uses the same s. The RV, active tension, thoracic pressure, body-size measurement controls, BSA/CI/SVi and current exercise stimulus are unchanged. Existing manual biventricular compliance cd can still modify the passive term.

The drug-free resting reference follows the chosen mechanical mode and adult preset. Live switching preserves circulating volume, time, drug exposure and the acute scenario while renewing the reference and invalidating stale comparison windows. It is an instantaneous parameter contrast, not actual aging or training. Replay starts from the chosen steady periodic reference and clears drugs as before; Reset restores the reference adult. The steady-state comparison runs each selected adult arm independently from its matched resting reference, retaining current mechanics/coronary mode and each selected virtual drug plateau without mutating the live experiment. No human efficacy, clinical thresholds or individual prognosis is implied.

## 验收 / Verification

开发副本实测：2026-12-25，Node/V8 96 搏（2 种机械模式 ×3 成人预设 ×相对/定量冠脉 ×8 搏），总闭环容积误差最大 4.55×10⁻¹² mL；同一初始状态的 mode0 左室压力增加与 0.4×原被动压相等，右室及主动收缩增益不变；训练与参考的模拟数组逐值相同。Windows Edge 159.0.4402.78 离线实操：三预设、药物/血量/时间保留、独立稳态 A/B、语言、重放清药、恢复默认、320 CSS 像素选项布局均通过，零页面异常。未进行实体手机或临床准确性验证。

Development checkout verification (2026-12-25): 96 beats with Node/V8 (2 mechanics modes × 3 adult presets × relative/quantitative coronary modes × 8 beats); max closed-loop volume discrepancy 4.55×10⁻¹² mL. At matched initial state in mode 0, the LV pressure increment equals 0.4 times the original passive term, with RV pressure and active LV gain unchanged. Training and reference generated identical selected model arrays. Offline Windows Edge 159.0.4402.78 passed live switching with preserved exposure/volume/time, independent steady arms, both languages, replay, reset and 320 CSS-pixel selector layout, with no page errors. This is not physical phone testing or human model validation.

```sh
python tests/adult_variant_numeric.py
python build.py --syntax-check adult-test.html
python tests/adult_variant_browser.py adult-test.html --browser "/path/to/edge"
```
