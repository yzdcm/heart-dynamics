# V2.7 集成单文件对照 / Packaged-artifact verification

这次直接运行成品中内嵌的数值 worker。用同一检出的源片段逐个核对主页面，抽取成品中的真实基线及实验辅助函数；不是拿另一份生成的数据对照。 / Executed the packed numerical worker and matched the page numerical fragments and initialization helpers from the same checkout. This is a Node numerical test, not a browser, visual, or clinical validation.

- 成品 / Artifact: `心脏动力学-V2.7-候选.html`; SHA-256 `f266bf3d9a8a8803f79950c23b8a50ec0e2ec6db90c66e71c785c68f23eb4d0d`
- 运行时间 / Recorded UTC: 2026-12-25T07:34:50.934Z; main numerical fragments verified: 13.
- 预先固定的判据 / Prespecified criteria: `328401df2fee90ca029aaa75f58302bb9fc7046eb341961159b6eb1aa48b4bb3`
- 原 V2.6 对照 / V2.6 official reference SHA-256: `75a20dfb8cb582c9812a03e7dc7e7e6a04f6aea85a6959f80538417919dd7b88`
- 原成人静息参考及自动呼吸数值对照的最大绝对差（各量以原单位）/ Existing reference adult: max absolute difference of corresponding outputs vs V2.6: 0.
- 五方案对独立源候选同口径数值的最大绝对差 / Maximum difference vs the previous source run across the five cases: 0.

| 人群 / Subject | HR / RR (min⁻¹) | 中央 SBP/DBP (mmHg) | LV EDV/ESV/SV (mL) | EF (%) | CO / CI (L/min; L/min/m²) |
|---|---:|---:|---:|---:|---:|
| schoolChild | 84.1 / 18 | 102.0 / 61.9 | 83.1 / 35.0 / 48.1 | 57.8 | 4.05 / 3.49 |
| adolescent | 73.4 / 14 | 109.3 / 61.9 | 117.6 / 47.2 / 70.4 | 59.8 | 5.17 / 3.31 |
| smallerAdult | 80.2 / 14 | 120.0 / 71.5 | 111.0 / 46.1 / 64.9 | 58.4 | 5.21 / 3.43 |
| tallerAdult | 80.2 / 14 | 120.0 / 71.5 | 148.1 / 61.5 / 86.6 | 58.4 | 6.95 / 3.43 |
| reference | 80.2 / 14 | 120.0 / 71.5 | 127.9 / 53.1 / 74.8 | 58.4 | 6.00 / 3.43 |

全部参考态收敛，无非有限或负心腔容积，无失配瓣口，所有逐步心腔流量守恒和实验容积合计误差低于 10⁻⁷ mL（非全身总血量）。人体对照按量、测量方式和个别性别分别报告；不以区间强制通过。 / All references converged. No unpaired valves, nonfinite or negative chamber volumes; per-step and global simulated coordinate-volume residuals were below 10⁻⁷ mL. Descriptive human comparisons are separate from numerical checks.
- schoolChild: LV volumes/forward SV matched 6/6 separate sex-specific P5–P95 comparisons of the independent Xu cohort; noninvasive central systolic pressure difference from the Diaz age median: +7.1 mmHg. 不把中心压和袖带压硬等同。
- adolescent: LV volumes/forward SV matched 6/6 separate sex-specific P5–P95 comparisons of the independent Xu cohort; noninvasive central systolic pressure difference from the Diaz age median: +10.6 mmHg. 不把中心压和袖带压硬等同。

See `population-evidence.md` for the matched human sources, contouring/site caveats, anatomical limitations, and the scope of the body-size analogy. See `packed-audit.json` for full individual profile means, reference-convergence diagnostics and provenance.
