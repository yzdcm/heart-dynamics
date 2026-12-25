# β 受体阻滞剂类型 / β-blocker teaching families

## 中文

新增五种代表药和一种 β₂ 偏选择性研究工具，与保留原参数的普萘洛尔（PRO）构成七个不同教学用途的选项。它们共用同一受体竞争与循环系统，没有额外临床处方、患者响应或疾病模型。

| 药物 / ID | 相对作用类型 | 教学意义 |
|---|---|---|
| 普萘洛尔 PRO | 非选择性 β₁、β₂ 拮抗 | 保留原非选择性阻滞基线。 |
| 美托洛尔 MET | 偏 β₁、无 ISA | β₂ 非绝对排除；提高虚拟暴露，可观察选择性差异缩小。 |
| 艾司洛尔 ESM | 偏 β₁、无显著 ISA、短作用示例 | MET、ESM 的示例 K 相同，便于隔离消除时程差异；不是临床等效剂量或药效比较。 |
| 卡维地洛 CAR | β₁、β₂ 和 α₁ 拮抗，无 ISA | α₁ 贡献降低，理解直接外周血管阻力变化；反射和 β₂ 竞争可使整体效应更复杂。 |
| 吲哚洛尔 PIN | 非选择 β 阻滞伴 ISA | 部分效能；β₁ 在背景激活低或高时，净作用方向可变。 |
| 醋丁洛尔 ACE | 偏 β₁ 阻滞伴较弱 ISA | 对比具有选择性、部分效能的示例；不建模活性代谢物。 |
| ICI 118,551 ICI | β₂ 偏选择性研究工具 | 低、高虚拟暴露对比 β₂ 与 β₁ 占有；不是临床药品，不再现逆激动。 |

**参数定义。** 派生参数 t 为四元组（快速半时程[s]、慢速半时程[s]、快速分量比例、效应室半时程[s]），K 与 ε 按 [β₁, α₁, β₂, M₂] 排列。K 为随归一化单位而定的竞争参数；ε 为本模型在相应受体的示例相对激活效能。以下数字均为**教案设计值，不是人体药代常数、真实 Ki/EC50、测得的内在效能或临床剂量**；为便于比较特意控制部分参数相同。K=0 表示本模型省略这条相互作用，不表示真实结合常数为零。药理文献仅核对作用类别与相对时程。

| ID | t | K | ε |
|---|---|---|---|
| MET | 300, 14400, .74, 45 | .20, 0, 2.40, 0 | 0, 0, 0, 0 |
| ESM | 45, 540, .72, 9 | .20, 0, 2.40, 0 | 0, 0, 0, 0 |
| CAR | 420, 21600, .74, 55 | .20, .42, .22, 0 | 0, 0, 0, 0 |
| PIN | 300, 14400, .72, 40 | .24, 0, .24, 0 | .30, 0, .30, 0 |
| ACE | 420, 18000, .70, 48 | .24, 0, 1.80, 0 | .14, 0, .14, 0 |
| ICI | 120, 1800, .70, 20 | 2.40, 0, .04, 0 | 0, 0, 0, 0 |

ICI 的竞争参数体现强偏好而非真实亲和比；通用 t 仅创建虚拟暴露时钟，不对应真实药代或给药方式。已知 ICI 具有逆激动特性，当前模型无组成性受体活动，只示教竞争性拮抗。

新增药物仍归阻滞剂类别，ISA 表示占有的受体并非完全无激活：占有比例与效能共同决定贡献。不能把 ISA 用作固定正性或负性心率作用。模型内 β₂ 的基础激动值固定为示例值，不能把运动视为直接增加这一基础值；可用异丙肾上腺素作为竞争激动剂展示 β₂ 作用。模型无 β₃、NO、肾素等额外通路、立体异构体或受体信号偏向性，未模拟吸收和活性代谢物。

**给药词义**：所有药物用同一虚拟中央室 U 输入实验；即使标签写注射或输注，也不意味着相应药物有真实的该途径、实际处方或临床剂量。模型参数不可换算 mg、mg/kg、真实血浆浓度或建议给药方式。现有每轮一种激动剂和一种阻滞剂限制是简化的实验设计，不是医疗用药推荐；同类需清药后另试。对比以同一模拟场景下的占有与净激活为主。

官方药品资料（仅核对药理类别，非模型数值来源）：

- [美托洛尔 / MET](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5fdd39b3-5e2f-f17c-e063-6394a90aeac1)
- [艾司洛尔 / ESM](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=59ba978b-a393-421c-9a67-77e690249d88)
- [卡维地洛 / CAR](https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=494be2b0-1458-481f-e054-00144ff88e88&type=display)
- [吲哚洛尔 / PIN](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f91e5715-e37d-45fa-97a7-4d32fbd51060)
- [醋丁洛尔 / ACE](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fe2cd5c0-ee16-4bcb-ad92-3755881dbe79)

## English

Five representative medication options and one β₂ research tool supplement unchanged propranolol (PRO), for seven β-blocker teaching examples in the same competition and circulation model.

- **PRO:** unchanged nonselective β₁/β₂ comparator.
- **MET:** preferential β₁ antagonism without ISA. Increasing simulated exposure can increasingly occupy β₂.
- **ESM:** preferential β₁ antagonism, short model kinetics. The same illustrative K as MET isolates the kinetic contrast, not clinical potency or dose equivalence.
- **CAR:** combined α₁ and nonselective β antagonism, without ISA. Direct vascular effects interact with β₂ competition and reflexes.
- **PIN:** nonselective β blockade with intrinsic sympathomimetic activity (ISA), represented by partial efficacy.
- **ACE:** preferential β₁ blockade with mild ISA. Active metabolites are omitted.
- **ICI 118,551:** preferential β₂ research antagonist, not a clinical drug option. Finite β₁ affinity models the loss of selectivity at high virtual exposure; numerical ratios and generic artificial timing are not measured drug properties. The absence of constitutive receptor activity means that inverse agonism is omitted.

The first table above specifies the family and the second lists t = fast/slow half-times (seconds), fast fraction and effect-site half-time; K and ε are ordered **β₁, α₁, β₂, M₂**. K=0 omits an interaction, not a real zero binding constant. All numbers are **illustrative educational values, not fitted human pharmacokinetics, measured Ki/EC50 or clinical doses**. We deliberately fix some inputs to isolate a teaching comparison. Binding and efficacy are distinct; ISA can increase activation at low background but reduce it in competition with stronger agonism. The model keeps the original illustrative β₂ background, not a physiologically calibrated exercise model; compare β₂ competition against isoproterenol. No β₃, NO, renin, biased signaling, stereoisomer or active metabolite pathway is added.

Every bolus or infusion is a hypothetical input into the same virtual central compartment in U. No actual route, formulation, dose, conversion to mg, patient response, or recommendation is implied. One agonist and one blocker per trial is a teaching simplification, not a real prescribing rule; clear between competing same-category drugs.

Official labels documenting pharmacological classes (not the source of the model numbers):

- [Metoprolol / MET](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5fdd39b3-5e2f-f17c-e063-6394a90aeac1)
- [Esmolol / ESM](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=59ba978b-a393-421c-9a67-77e690249d88)
- [Carvedilol / CAR](https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=494be2b0-1458-481f-e054-00144ff88e88&type=display)
- [Pindolol / PIN](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f91e5715-e37d-45fa-97a7-4d32fbd51060)
- [Acebutolol / ACE](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fe2cd5c0-ee16-4bcb-ad92-3755881dbe79)

关于 ICI 的一手证据 / Primary evidence for ICI (not parameter calibration): [Bilski et al. 1983](https://doi.org/10.1097/00005344-198305000-00013), [Baker 2005 recombinant human receptor binding](https://doi.org/10.1038/sj.bjp.0706048), [Harry et al. 1988 (β₁ effects at higher exposure)](https://doi.org/10.1038/clpt.1988.64), [IUPHAR/BPS Guide to Pharmacology](https://www.guidetopharmacology.org/GRAC/LigandDisplayForward?ligandId=543&tab=biology).

## 软件复验 / Software verification

Build a fresh HTML in an independent working directory and exercise real controls:

```sh
python build.py --syntax-check blockers-test.html
python tests/rx_blockers_browser.py blockers-test.html --browser "/path/to/edge"
```

The browser test requires the shared intrinsic-efficacy implementation in the combined candidate. It checks the original six and six added selection options including the research tool, infusion/stop/clear, one-blocker admission, both languages and the fractional ISA contribution. The isolated catalog branch supports an explicit `--registry-only` test limited to menu, binding and trial controls. None of these are human pharmacology validation.
