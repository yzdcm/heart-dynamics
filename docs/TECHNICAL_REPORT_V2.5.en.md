# Heart Dynamics V2.5: Excitation–contraction coupling

[Open offline atlas](../心脏动力学-V2.5.html) · [Source](../src) · [Numerical verification](verification/v2.5/validation25.json) · [Interaction verification](verification/v2.5/ui25.json) · [Chinese original](TECHNICAL_REPORT_V2.5.zh.md)

English translation of the original development verification record, 2026-12-25. The original V2.5 has since been published, with independently identified issues documented in the [bilingual technical report](TECHNICAL_REPORT_V2.5.md); repairs are being developed separately. The baseline was the previous latest candidate, now V2.3. Before making changes its engineering source was independently rebuilt and confirmed byte-for-byte identical. V2.5 is a single self-contained HTML application with embedded content, model, sounds and computation worker. The atlas's scholarly links require internet access.

## Two explorations

### 1. From membrane potential to left ventricular pressure

Select **E–C** in the monitor title bar. If the pharmacology experiment is open, first select an ordinary monitor such as Pressure–Volume; drug exposure and administration will be preserved. Back restores the previous monitor. Principles opens chapter 14 of the bilingual atlas.

1. **Whole beat:** pause and select Ca²⁺, TnC, σ or LV to move to the corresponding peak. Time zero is P-wave onset. Drag the plot or press the arrow keys to inspect heart motion, valve openings, pressure and ionic activity synchronously.
2. **Membrane currents:** select I_Na and zoom to onset, aligning stimulation, total ionic current, sodium current and membrane-potential derivative. Select I_CaL, I_Kr, I_Ks, I_K1 or exchange/pump currents; return to the whole beat to study the plateau and repolarization. Each row has its own scale and cursor value.
3. **Calcium cycling:** compare L-type influx, RyR2 release, free cytosolic calcium, SERCA uptake and free SR calcium. Note the three-order-of-magnitude difference in units (µM vs mM); the two SR fluxes are expressed per SR volume.
4. **Myofilaments:** inspect calcium-bound troponin C, thin-filament opening, weak and strong crossbridges, active stress and RV pressure. Crossbridges are progressively recruited as active sites become available. Ejection reduces ventricular volume, so chamber pressure may peak before cellular stress.

![Six synchronized beat signals and 3D heart](verification/v2.5/overview.png)

[Current onset](verification/v2.5/current.png) · [Calcium cycling](verification/v2.5/ec-1280-false.png) · [Myofilaments and crossbridges](verification/v2.5/filament.png) · [Bilingual atlas](verification/v2.5/guide.png)

### 2. Relating the third heart sound to filling

In the reference adult supine rest setting, expand the Heart Sounds menu, select the apical/mitral area and choose **Auto**. Sound is optional; the phonocardiogram can be inspected silently. Pausing stops sound. Reset defaults sets S₃ off.

| Mode | Effect within the same beat |
|---|---|
| Off | Existing S₁, S₂ and respiratory splitting; S₃ hidden. |
| Auto | Demonstrates S₃ only if an independent rapid-filling segment and educational flow/deceleration threshold exist. |
| Enhanced | Amplifies weaker demonstration events, still requiring mitral opening, an E-wave peak and subsequent deceleration. Does not insert events for fused waves, inadequate windows or non-reference adult presets. |

Locate S₃ pauses at the same event on the Wiggers diagram. In echocardiography, select the apical four-chamber view, mitral orifice and PW or flow Q to compare this event with same-beat mitral inflow. Q is modeled volume flow; PW is velocity affected by sample gate, beam angle and display settings. The marker comes from the simulation's mechanical clock, not a clinical measurement. If two complete filling segments appear in the view, each can have its own marker.

[Sound menu](verification/v2.5/s3-menu.png) · [Wiggers localization](verification/v2.5/s3-wig.png) · [Mitral inflow and S₃](verification/v2.5/s3-echo.png)

Physiological S₃ can occur in healthy young adults during early diastole and is associated with rapid filling deceleration. See [Clinical Methods](https://www.ncbi.nlm.nih.gov/books/NBK342/) and [mitral inflow deceleration and S₃ research](https://pubmed.ncbi.nlm.nih.gov/7634453/). This release is limited to a left-heart example in the younger healthy reference. Exclusion from the older presets does not mean older adults can never have S₃.

**Trigger algorithm:** identify mitral opening and early flow peak from simulated valve flow. While flow is still forward, locate the greatest mean deceleration within an approximately 20 ms centered window. The algorithm checks effective aortic/pulmonary ejection and closure, E-peak ordering and event separation. The candidate window is 105–215 ms after A₂, with spacing from both S₂ components and the next P wave. Auto uses a threshold of 1940 for the product of peak flow (mL/s) and deceleration (L/s²). These are illustrative audibility parameters, not clinical thresholds or prevalence estimates. The model does not include full bilateral sound propagation, chest-wall filtering, pathological S₃ or S₄. The existing embedded ~95 ms S₃ transient was generated using Sound, then filtered, cropped and retimed. No patient recording was used.

## Physiological model and scope

### Currents, calcium and myofilaments

The [representative ventricular cell implementation](../src/physiology/ventricular-cell.js) is informed by [ten Tusscher and Panfilov's human ventricular current equations](https://pubmed.ncbi.nlm.nih.gov/16565318/) and [public Physiome epicardial equations](https://models.physiomeproject.org/exposure/63f9c2f16fc02c25877af2b19859a2f5/ten_tusscher_model_2006_IK1Ko_epi_units.cellml/cellml_math). Thin-filament and crossbridge design draws on [Land et al.'s human myocardial contraction work](https://pubmed.ncbi.nlm.nih.gov/28392437/). Equations were rewritten and simplified with educational calibration; they are not complete TP06 or Land implementations.

- 310 K reference; intracellular Na⁺ and K⁺ and extracellular ion concentrations fixed. Twenty-one dynamic states carry channel gates, RyR availability, voltage, three calcium pools, troponin, thin filaments and crossbridges. Independent reference beats are paced to stabilize slow variables; playback continues from the previous beat's terminal state.
- Conduction determines ventricular activation. A 1 ms stimulus integrates temporal overlap. With outward current positive, dV/dt = −(Σ I_ion + I_stim), per unit membrane capacitance. Twelve current terms: I_Na, I_CaL, I_to, I_Kr, I_Ks, I_K1, I_NaK, I_NaCa, I_bNa, I_bCa, I_pCa and I_pK. Rush–Larsen gates, 0.05 mV voltage lookup table, integration step ≤0.25 ms and near stimulus ≤approximately 0.021 ms.
- Cytosol, subsarcolemmal junction and SR calcium evolve: L-type influx activates RyR2; SERCA uptake, leakage, diffusion and transmembrane flux maintain balances. Total calcium is updated by compartment volume before solving free calcium. Troponin binding removes calcium from cytosol; unbinding returns it.
- Ca-bound troponin regulates thin-filament opening, weak/strong crossbridge binding and detachment. Frequency dependence, cooperative sensitivity, sympathetic calcium influx/uptake and absolute stress scaling are simplified. Manual contractility changes stress conversion; lusitropy affects thin-filament closing and crossbridge detachment. Pharmacology modulates effective drive through the receptor model, not a direct ion-channel blockade model for each drug.
- APD90 begins at the steepest upstroke. At high rate repolarization can extend past the next P onset and is labeled cross-beat. Twelve-lead ECG remains a projection of regional electrical activity; dual-site AP monitors compare local waveforms and relative channel activity on the shared activation clock. Atria, nodes and Purkinje fibers do not use this ventricular-cell model.

### From stress to pressure

In [biventricular pressure and closed-loop circulation](../src/physiology/hemodynamics.js), strong crossbridge fraction is scaled with a fixed conversion and regulatory gain to active stress. LV/RV have separate delays; late tension is also affected by respiratory load differences. Divide by common 110 kPa reference to obtain dimensionless α. Individual beat peaks do not normalize pressure input.

| Chamber | Active pressure (mmHg), V in mL |
|---|---|
| LV | 2.45 × α_L × (V_L − 7) |
| RV | 0.407 × α_R × (V_R − 7) |

Total pressure adds passive pressure, intrathoracic pressure, and optional pericardial/septal mechanics. The closed loop solves valve flow, volumes, arterial pressure and venous return. Cell coupling remains active when optional pericardial/septal coupling is off. Mechanical onset marks a 1% rise in current beat tension; relaxation measures peak-following 90-to-10% decay, left blank if the window is incomplete. Full sarcomere length and shortening-velocity feedback, individual wall thickness and three-dimensional electromechanical finite-element modeling are outside scope.

## Original verification data

### Independent neutral beat, drug-free and without respiration

Reference adult, 80 bpm, pericardial and septal coupling on. Default playback includes breathing, so readings at a paused beat may differ. Physiological timing scale informed by [Copenhagen City Heart Study healthy-adult timing](https://pmc.ncbi.nlm.nih.gov/articles/PMC11946970/), which used tissue Doppler; model timing is defined by valve flow, a different measurement method.

| Quantity | Model result |
|---|---|
| Vm range; APD90 | approximately −85.5 to +40.0 mV; 307.8 ms |
| Free cytosolic Ca²⁺ trough and peak | 0.112 and 1.067 µM |
| LV EDV and ESV | 128.5 and 53.3 mL |
| Blood pressure and MAP | 120.2/71.4 mmHg; MAP 96.4 mmHg |
| SV, EF and CO | 75.1 mL; 58.5%; 6.01 L/min |
| LV isovolumetric contraction, ejection, relaxation | 47.5, 256.5, 83.0 ms |
| P onset to A₂, mitral opening, E peak, S₃ | 501.0, 584.0, 617.0, 654.5 ms |

**Causality checks:** from the same initial circulatory state, separately removed L-type calcium influx and prevented conversion to strong crossbridges. The former reduced free calcium peak to 0.124 µM; the latter retained about 1.067 µM calcium peak. In both tests forward aortic flow was zero and maximum LV pressure about 9.7 mmHg. These are tests only, not clinical drug effects.

### Automatic regulation with breathing

Independent 50 s runs, beat means after simulation time 34 s. Default exercise load 65%. Last column is the number of beats meeting the model Auto S₃ threshold.

| Setting | HR (bpm) | BP (mmHg) | SV (mL) | CO (L/min) | S₃ |
|---|---:|---:|---:|---:|---:|
| Supine | 80.5 | 119.9/71.6 | 74.6 | 6.00 | 22/22 |
| Standing | 86.3 | 115.4/74.2 | 63.1 | 5.45 | 0/24 |
| Leg raise | 78.7 | 121.1/70.4 | 78.6 | 6.18 | 22/22 |
| Exercise | 112.7 | 128.2/70.4 | 79.4 | 8.95 | 0/32 |

In the exercise case the demonstration lacked an independent filling display window. These are outputs for the stated settings, not general claims about posture, exercise, disease or S₃. Fixed HR is an artificial teaching condition. Extreme manual settings, abrupt rate changes and drug combinations require caution; see the separately documented independent review issues.

### Software verification

- [38 numerical scenarios](verification/v2.5/validation25.json): 2,736 beats and 3,826,059 output samples. Seven physiological states, two older reference presets, seven manual rates, all 12 drugs and one combination, six fixed-rate interventions, three coronary modes. Finite tracks, state fractions, cross-beat continuity, membrane-current and voltage increments, calcium balance, both ventricular pressure reconstructions and closed-loop volume. Maximum absolute beat voltage-integration residual below 10⁻¹¹ mV and loop-volume error below 10⁻⁸ mL.
- Same initial cell state at 40, 80, 120 and 160 bpm with step reduced eightfold for one beat: Vm peak difference <0.56 mV; free cytosolic Ca peak relative difference <0.44%; strong crossbridge peak difference <0.38%. APD90 at first three rates differed by <0.36 ms; at 160 bpm APD90 extended past P onset and was not treated as zero.
- [Worker versus synchronous](verification/v2.5/kernel.json): 288 beats, 441,286 volume transitions, arraywise comparison and per-chamber balance. Sixteen RV beats had overlapping inflow and outflow and did not report comparable SV, but remained in tests. The new pressure changes reflex HR and sample count; scenarios retained and counts updated.
- [Heart sound clock](verification/v2.5/sound-tests.json): 672 beats, five listening sites, 0.25×, 1× and 2×, 36 scheduled S₃ events. Original developer verified Web Audio buffer calls in headless Edge; no blinded tests across speakers, headphones or clinical listening environments.
- [Interactions](verification/v2.5/interactions.txt) and [existing UI](verification/v2.5/product.txt) tested offline in Windows Edge: both languages, cursor navigation, electronic listening menu, Wiggers, echo, AP, worker precomputation and reset; six widths 360–1536 CSS pixels, browser-emulated phone only. Additional [offline entry and six modules](verification/v2.5/offline.txt), [pharmacology](verification/v2.5/rx-browser.txt), [S₂](verification/v2.5/s2-ui.txt) and [adult variants](verification/v2.5/adult.txt) checks.

These tests verify conservation, program integration, illustrative scale and user paths. They do not validate patient-specific prediction, diagnosis or drug dosing.

## Version and reproduction

| File | SHA-256 |
|---|---|
| V2.3 original baseline | 60e62fe262c4da95c084255d94be3aa4c2852bccb3a854e4cce9964474ab7732 |
| V2.5 (5,589,195 bytes) | c1ac1694ff0ab47300d6090f9dce28a2013e175129851af331b3a9e6d93eb9ba |

The standalone file was independently and exactly rebuilt from 87 runtime inputs. Build uses Python standard library; syntax/numerical checks use Node.js. From repository root:

~~~powershell
py build.py --syntax-check
py tests/check_release.py --syntax-check
node tests/v25.cjs tests/validation25.js
node tests/s2_clock.js
py tests/check_engine.py --html "心脏动力学-V2.5.html" --engine v8
~~~

Original browser tests used Windows Edge 159, Python Playwright and Pillow. The offline atlas needs none of these tools for normal use.

~~~powershell
$entry = "心脏动力学-V2.5.html"
$edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
py tests/v25_browser.py $entry
py tests/interactions25.py $entry
py tests/check_offline_entry.py $entry --browser $edge
py tests/check_product_ui.py $entry --browser $edge --strict
py tests/s2_ui.py $entry --browser $edge
py tests/adult_variant_browser.py $entry --browser $edge
py tests/rx_browser.py
~~~

Legacy comparison scripts for older candidates, checksums and platforms are not included in the verified pass list. Tests do not access patient information or upload local data.