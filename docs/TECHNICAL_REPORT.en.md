# Heart Dynamics V1: Model, Algorithms, and Validation

[简体中文](TECHNICAL_REPORT.md) | **English**

> **Version scope:** The main report describes the archived V1 implementation and V1 evidence. For subsequent changes see the [V1.1 addendum](TECHNICAL_REPORT_V1.1.md#english), [V1.2 settings and rendering notes](TECHNICAL_REPORT_V1.2.md#english) and [V2 drug lab: methods, comparisons and verification](TECHNICAL_REPORT_V2.md#english). The V1 results below are not V2 validation.

**Audience:** Instructors teaching normal cardiac physiology, medical students learning to interpret waveforms, and developers maintaining the simulator. This report corresponds to the [public V1 source snapshot at bd2e2f5][repo]. Its standalone [offline HTML][product] is **5,282,108 bytes**. The [release manifest][hash] records SHA-256 efda0fcca3e4504d64a1c894892c38a0be4c790b23f4bf4aadc4948bd2c89a2a.

**This is an educational simulation of normal adult cardiovascular physiology, not a medical device. It is not for diagnosis, treatment, or individual quantitative measurement.**

The central question is what happens first within a beat: electrical activation, muscle tension, pressure differences, valve flow, or a signal you can observe. Changing afterload changes the simulated circulation. Moving the ultrasound probe can make a Doppler signal disappear without changing the volume pumped in that beat. This distinction separates equation outputs, teaching projections, and the evidence from testing.

## 1. System overview: one circulation, several views

| Layer | Inputs and outputs | Interpretation |
|---|---|---|
| Control and feedback | The previous beat’s final state, blood pressure and filling, plus posture, exercise, breathing or manual inputs, determine the next beat’s rate, conduction, contractility and loading. [Beat controller][body] | Automatic regulation does not replay recorded pressure curves. |
| Closed-loop calculation | Timed myocardial activation and eight volume compartments produce pressures, flows through four valves and a new final state. Forward-flow intervals delimit valve events and phases. [Circulatory solver][hemo], [valve events][events] | Stroke volume is neither an animation setting nor a measurement of a chamber outline. |
| Current-beat rendering | A sample indexed by beat and time within the beat drives the 3D view, traces, ultrasound locator and spectrum, and phonocardiogram. [Frame sampling][frame], [main loop][loop] | Agreement across panels shows sample alignment, not validation by independent instruments. |
| Interaction and teaching | Six modes cover structure and flow, coronary circulation, conduction, autonomic control, echocardiography and the integrated view. There are 13 bilingual atlas chapters, a seven-step tour and adjustable layout. [Modes][mode], [atlas][atlas], [tour][tour] | Hiding a layer changes visibility, not anatomy or physiology. |

**Reading a beat:** Pause in Structure & Flow or Integrated View. After mitral closure and before aortic opening, neither valve carries forward flow. LV pressure may rise while volume stays nearly constant. Forward ejection starts only after the aortic valve opens. The QRS complex denotes ventricular depolarization, not aortic opening. Ultrasound observes the same circulation through a different geometry.

## 2. Hemodynamics: from state to pressure, flow and stroke volume

### 2.1 Eight volumes and four valve flows with memory

The loop is **right atrium → right ventricle → pulmonary arterial reservoir → pulmonary venous reservoir → left atrium → left ventricle → systemic arterial reservoir → systemic venous reservoir → right atrium**. Each valve also stores a flow state, carrying inertia between steps. Chamber volumes are in mL; reservoir volumes are **relative to unstressed volume**, so their sum with chamber volumes is not total human blood volume. Pressure is in mmHg, flow in mL/s. The beat clock uses ms, converted to s for integration. [State and units][hemo]

The V1 left-ventricular pressure adds an exponential passive term, active tension and intrathoracic pressure:

$$
P_{\rm LV}=\frac{0.64}{c_d}\left[\exp\left(\frac{V_{\rm LV}-5}{50}\right)-1\right]+2.45\,T_{\rm LV}(t)(V_{\rm LV}-7)+P_{\rm th}.
$$

Here $T_{\rm LV}$ combines the activation and contractility gain of the beat; $c_d$ is the diastolic compliance multiplier. The RV has its own coefficients; atrial pressures use volume and time-varying elastance. Reservoir pressures use volume over compliance with different placements and weights for intrathoracic pressure. Vascular bed flow depends on pressure difference and resistance. Systemic conductance falls smoothly at low distending pressures, and venous return can change sign. Displayed proximal aortic and pulmonary arterial pressures include valve-flow-dependent terms absent from reservoir pressures. [Pressures, resistance and exchange][hemo] This is a zero-dimensional lumped model. [Suga et al.’s canine LV experiments][suga] support time-varying active elastance as a modeling idea, not the particular numerical coefficients used here.

### 2.2 Integration, valves and conservation

At heart rate $H$ in bpm, $RR=60000/H$ ms. With $n=\lceil2RR\rceil$ steps and $h=RR/(1000n)$ s, each step is at most 0.5 ms and the beat covers exactly one RR. [Timing and grid][timing] At each step the current volumes give the pressure differences. The explicit valve-flow update is projected onto the nonnegative half-line:

$$
Q_v^+=\max\left(0,\;Q_v+\frac{h}{L_v}\left[\Delta P_v-R_vQ_v-B_vQ_v^2\right]\right).
$$

$\Delta P_v$ is upstream minus downstream pressure. $L_v$ is inertance and $R_v$ and $B_v$ are linear and quadratic loss coefficients. Valves have separate parameters; tricuspid linear resistance also varies with an adverse pressure gradient. Because of inertia, pressure reversal need not coincide with zero flow. Volumes use paired flux updates, for example $V_{\rm LV}^+=V_{\rm LV}+h(Q_{\rm MV}^+-Q_{\rm AV}^+)$. Each shared flow is subtracted from one compartment and added to the next, so their total volume change is zero apart from floating-point error. **Regurgitation is excluded by construction**, not disproved in normal people. [Integration][hemo]

Without a previous beat, integration repeats until the ends of the cycle are close enough to obtain a reference beat. Otherwise it starts from the actual preceding final state, rather than restarting a standard beat at every scene change. Zero-to-positive and positive-to-zero flow transitions produce events with beat index, local time and absolute time. Ejected volume uses the principal forward-ejection interval. A comparable beat requires one complete paired interval in which the LV volume difference agrees with the flow integral. Isovolumic relaxation is measured only from observed closure and subsequent opening, crossing the P-wave boundary when needed. The fraction of peak flow used to end rapid filling is a **teaching segmentation rule**, not a clinical threshold. [Cross-beat events and phases][events], [ejection pairing][pair]

### 2.3 Interpreting displayed values

| Metric | V1 definition | Limits |
|---|---|---|
| Stroke volume (SV), cardiac output (CO) | For a paired aortic ejection interval, $SV=\sum Q_{\rm AV}h$ and $CO=SV\times H/1000$ in L/min. | Not inferred from rendered geometry. Incomplete or incompatible beats omit the affected derived metrics. |
| LV end-diastolic and end-systolic volumes (EDV, ESV); ejection fraction (EF) | LV volume at the two ends of the same ejection interval; $EF=100\,SV/EDV$. | Not the 2D Simpson method or a clinical 3D volume measurement. |
| Mean arterial pressure (MAP), body surface area (BSA), cardiac index (CI) | MAP is mean aortic pressure over the beat; $BSA=\sqrt{H_{\rm cm}W_{\rm kg}/3600}$ and $CI=CO/BSA$. | MAP is not estimated from diastolic pressure plus one third of pulse pressure. Height is in cm, weight in kg. The [Mosteller formula][bsa] does not personalize the modeled heart. |
| LV outflow tract (LVOT) velocity–time integral (VTI) and peak velocity | The parameter panel uses $A=\pi(d/20)^2$ with $d$ in mm and area in cm², then $SV/A$ and peak flow divided by $A$. | These are geometric conversions of model flow. The **PW view** instead uses the local beam angle and valid sample gate; the outputs need not match. |

Displayed SVR/PVR are the vascular bed resistances set in the solver, converted to display units. During transients they need not equal a contemporaneous mean pressure difference divided by CO because a reservoir may still be filling. Height and weight affect BSA-indexed measures; a measurement diameter affects the velocity or VTI conversion, not the volume already pumped. See [beat metrics][metrics] and [area and display rules][measure].

**Reproducible reference:** At rest, 80 bpm without respiratory drive and with right-dominant coronaries (not every resting beat with default respiration), $RR=750$ ms and there are 1,500 steps. LV EDV **125.906 mL**, ESV **52.451 mL**, SV **73.455 mL**, EF **58.34%**, CO **5.876 L/min**, MAP **94.428 mmHg**. With P-wave onset at zero, mitral closure, aortic opening, aortic closure and mitral reopening occur at **192.5, 229.0, 478.5 and 551.0 ms**. These are regression anchors, not medical reference ranges. Section 9 explains how to reproduce them.

## 3. Physiological states: a single feedback loop

Automatic mode uses the preceding beat’s deviation of MAP from target and of transmural right atrial pressure (mean RA minus mean intrathoracic pressure) from the filling reference. Exercise command, sleep and respiration also contribute to sympathetic and vagal targets. The two signals approach their targets on different timescales, e.g. $x'=x+(x_{\rm target}-x)(1-e^{-\Delta t/\tau})$. They affect sinus rate, AV delay, contractility, relaxation, peripheral resistance and mobilizable venous volume; the circulation then recomputes pressure and the next beat. [Feedback and load][body] **Baseline and actual heart rate can differ.** Clamping rate does not clamp tension, conduction or loading.

| Scene or control | Principal inputs | What it does not model |
|---|---|---|
| Standing, sitting up, leg raising | Changes available venous filling. Active standing also adds a rapid muscle-pump contribution, early vagal withdrawal and transient peripheral dilation. | Not a universal standing pressure trace or a passive tilt-table test. [Human beat-to-beat active standing study][stand] |
| Exercise | Load is filtered before adding central command and a slower muscle term. Venous return, vascular-bed adjustments, rate, contractility and respiratory frequency change. | Slider percentage is not a workload in watts, oxygen uptake or an exercise prescription. |
| Rest, deep breathing, sleep | Illustrative rest: 14 breaths/min; paced deep breathing: 6; quiet NREM: gradual shift from 14 toward 12; automatic exercise rate $14+16w(1+w)$ breaths/min for filtered load $w$ from 0 to 1. Phase affects intrathoracic pressure, venous return and vagal modulation. | No ventilator or full-night sleep staging. About 46 breaths/min corresponds to near-maximal modeled load, not ordinary activity. See [sleep measurements][sleep] and [exercise measurements][exercise], not as universal thresholds. |
| Valsalva-like stimulus | Applies time-limited positive intrathoracic pressure and shows recovery after release, including filling and splitting of closure events. | Not a standardized clinical maneuver or diagnostic test; the transient is not a separate steady state. |
| Manual comparison | Separately adjusts baseline or clamped rate, sympathetic/vagal settings, venous mobilization, systemic and pulmonary resistance, arterial/diastolic compliance, and contraction/relaxation gains. | Multipliers are not drug doses. Manual mode does not disable gravity, muscle pumping, local dilation or intrathoracic pressure. |

See [respiratory drive][rrate] for rate, scenario limits and pressure waveform. Rate changes preserve the elapsed phase segment of the current beat and continue from the current phase; each scenario group has its own reset values. [Respiratory clock and controls][resp] Numerical **steady state** compares three nonoverlapping time-weighted windows: 6 s without respiratory drive or one or two full cycles with it. The ranges of window means must be within 2 bpm, 2 mmHg and 2 mL for HR, MAP and SV, respectively, with additional checks on CO, SVR and CVP. Comparisons evolve independently from a common resting state and are reported only if the criterion is met within the 30–100 s window. That criterion is not a health assessment. [Steady-state comparison algorithm][steady]


## 4. Electrical activity, monitoring and heart sounds

**From electricity to force.** The timeline starts at P-wave onset, after sinoatrial firing. A feed-forward conduction graph schedules activation of the right and left atria, AV node, His bundle, left and right bundle branches, and Purkinje terminals. Autonomic tone affects pacing and AV conduction. Atrial and ventricular mechanical tension each start after their own delays. The previous beat’s residual contraction or repolarization continues under its own RR, starting time and gain. The graph illustrates sinus rhythm, not tissue propagation capable of inducing reentry, conduction block or atrial fibrillation. The autonomic view depicts chains, the cardiac plexus and branches toward structures such as the SA and AV nodes. Highlights show illustrative levels of activity, not action potentials from individual nerve fibers. See [neural and conduction views][neuro], [conduction and electromechanical timing][timing], and [cross-beat activation][activation]. [Ex vivo activation mapping][durrer] and [in vivo human activation and repolarization imaging][ramanathan] provide context for order and regional differences, not patient timings for every point in this model.

| View | How it is computed from the beat |
|---|---|
| 12-lead ECG | Right and left atrial depolarization and atrial repolarization, septal activity, and left and right ventricular activation and repolarization use their own timing windows, waveform shapes and lead weights. The contributions give leads I, II and V1–V6; III = II − I, aVR = −(I+II)/2, aVL = I − II/2, and aVF = II − I/2. Residual components from the previous beat may be added. QT is estimated immediately from current RR, without rate adaptation lag. There is no forward model of torso conduction from cell potentials to surface electrodes; a T wave is not a single cell’s repolarization. [Waveforms and leads][ecg] |
| Point action potential (AP) | A resting mesh defines atrial/ventricular, endocardial/epicardial and septal weights. Ventricular activation time (AT) uses arrival at Purkinje junctions, distance, and transmural/basal delay. Tissue-specific templates give different plateaus and repolarization durations. The pick follows moving tissue and returns AT, APD50 and APD90. APD50/90 are durations to 50%/90% repolarization. Effective refractory period (ERP) is a separate teaching parameter, not another name for APD90 or a measured stimulus threshold. [Tissue timing][epat], [voltage templates and refractory period][membrane] |
| Ion channels | Gates are solved under a prescribed waveform (**AP clamp**). Ordinary gates use a midpoint-voltage exponential update and obtain their periodic initial values from an affine map over one beat. The simplified GHK driving force fixes Na, K and Ca concentrations; $I_f$ combines K and Na; $I_{\rm to}$ uses simplified state occupancies; L-type Ca channels also have local influx-dependent feedback. Outputs are relative currents on channel-specific scales. They are not summed to reconstruct membrane voltage, and do not simulate complete calcium cycling or drug effects. [Driving forces and gates][ion], [state occupancy and AP-clamp samples][ionmodel]. The [original study of human atrial ultrarapid delayed rectifier current][ikur] is a comparison, not evidence that all model parameters were fitted to humans. |
| Synchronized monitoring | The Wiggers diagram places pressures, LV volume, ECG, valve events and sounds on one time axis. The P–V loop pairs pressure and volume at each time. The cursor samples a single beat; individual charts do not run independent playback. Read the sequence of activation, mechanical response and detectable signals rather than expecting peaks to coincide. [Wiggers diagram][wig], [P–V experiment][pv] |
| Synthetic sounds and phonocardiogram | Mitral and tricuspid closure trigger M1 and T1; aortic and pulmonary closure trigger A2 and P2. Four deterministic damped transients are generated at 24 kHz with frequency components and filtered noise, weighted by listening position, model pressure or pressure-rise rate, and intrathoracic pressure. A component is omitted if its closure event is absent. Audio and phonocardiogram use the same event table. This is neither a recording nor a coupled acoustic calculation of leaflets, blood and chest wall. [Synthesis and scheduling][sound] Human [synchronized ultrasound and phonocardiography][soundstudy] associate audible vibration with valve closure without requiring the exact event alignment chosen here. |

For an ordinary gate, evaluate its target $g_\infty$ and time constant $\tau$ at the midpoint voltage of each interval: $g_{i+1}=g_\infty+(g_i-g_\infty)e^{-\Delta t/\tau}$. Combining the updates gives $g(T)=Ag(0)+B$. Gates with positive time constants start at the periodic value $g(0)=B/(1-A)$; instantaneous gates with zero time constant use the equilibrium value at the corresponding voltage. This avoids displaying startup drift as gating but does not give the current an absolute scale. [Gate implementation][ion]

## 5. Anatomy, motion and coronary perfusion

**Geometry and motion.** Project-made meshes represent the epicardial and endocardial surfaces and fixed teaching cutaways, with separate geometry at the vessel roots and atrial venous joins. Scaled integer coordinates decode to vertices and indices; the application then computes normals, chamber labels and motion weights. Chamber volume change and tension drive bounded longitudinal, radial and twisting displacements rather than a uniform rescaling of both ventricles. Shaders add fiber-like, granular and groove cues in organ coordinates. Surface orientation, lighting and transparency help distinguish tissues. These are not patient fiber orientations, measurable wall thicknesses or mechanical strain. The P–V display uses solver volumes, not estimates from the on-screen outline. Flow arrows follow prescribed paths using normalized accumulated flux to convey direction and phase, not red-cell trajectories or 3D CFD. [Materials][anatomyMaterials], [mesh and deformation][morph], [materials and posing][materials], [flow progression][flowpath]

**Valve apparatus and vascular joins.** AV valves have moving leaflets, papillary muscles and chordae. Both the anterolateral and posteromedial mitral papillary groups attach to adjacent parts of both leaflets; the tricuspid valve has its own subvalvular distribution. Semilunar valves have neither papillary muscles nor chordae. Leaflet opening follows forward flow through that valve with smoothed transitions. Chordal geometry follows its moving endpoints and subvalvular clearance without solving tension. See [valve definitions][valves], [connections and motion][chordae], and [human mitral anatomy][mitral]. The aortic and pulmonary roots and caval and pulmonary venous openings distinguish outer surfaces, linings and cut margins. The venous connections are not sealed solid tubes laid over the atria. [Arterial joins][arteries], [venous joins][veins] V1 depicts one superior and one inferior pulmonary vein on each side. [Anatomical specimens][pulmonaryveins] also show common openings and extra veins; [muscle sleeve studies][sleeve] show marked variation between veins.

**Three different ways to see inside.** Transparency changes rendered opacity. Fixed cutaways show prebuilt anatomical openings. Ultrasound intersects the deformed mesh at the current probe plane. For the fixed cutaway, selected posterior-wall and cut-margin geometry is temporarily substituted to improve the contour near the pulmonary root and immediately restored after rendering; ultrasound retains its base mesh. Free sections can cap closed contours, preserving holes where a lumen crosses the plane. [Cutaway isolation][teachingcut], [arbitrary sections and caps][caps] The integrated view has eight independent layers and excludes the all-off state, leaving 255 nonempty combinations. Myocardium, great vessels, valves, intracardiac flow, coronary tree and conduction are on by default; coronary flow and autonomic nerves are off. Autonomic regulation is distinct from conduction. Camera angle and opacity affect projected overlap, so a single image cannot establish the anatomical ordering of overlapping vessels. [Layer defaults][layers], [transparent artery batches][vesselbatch]

**Coronary perfusion is relative, not a calibrated additional circulation.** Dominance changes whether the posterior descending artery (PDA) and the LV posterolateral branch (PLB) arise from RCA or LCx: both from RCA in the right-dominant model, both from LCx in the left-dominant model, and PDA from RCA with PLB from LCx in the codominant example. This does not exhaust anatomical variations. [Branch configurations][corotypes] The left and right driving terms are defined with $[a]_+=\max(0,a)$:

$$
D_L=[P_{\rm Ao}-P_{\rm RA}-0.89[P_{\rm LV}-P_{\rm RA}]_+]_+,\qquad
D_R=[P_{\rm Ao}-P_{\rm RA}-0.62[P_{\rm RV}-P_{\rm RA}]_+]_+.
$$

Each is normalized to its own mean over the simulated interval and distributed by distal bed and branch assignment. Ventricular contraction also modulates filling and draining of a relative venous reservoir. [Perfusion and venous storage][coro] This illustrates why strong LV contraction makes left coronary perfusion more diastolic. It does not yield branch flow in mL/min, flow reserve, or stenosis severity, and right coronary flow is not exclusively systolic. Compare the qualitative difference with [measurements of phasic coronary flow velocities in humans][corostudy].

## 6. Linked ultrasound: from probe position to observations

### 6.1 Locator and real-time section

The 36 transthoracic presets cover parasternal long- and short-axis views, apical, subcostal, suprasternal and supplementary right-sided windows. Position, target, marker side and depth set each preset. Rotation, tilt, sweep, translation and depth updates recompute the probe frame. On the left, the sector and intersecting anatomy include relevant branch vessels such as brachiocephalic veins, hepatic veins and abdominal aortic branches. Chamber-surface labels use the existing anatomical grouping. Some branches are absent from ordinary anatomy views; the presence of a branch in the locator does not mean the scan generated new anatomy. Atlas thumbnails are for picking windows, not for live output. [Scan structures][surfacemap], [preset catalog][catalog], [probe coordinates and controls][probe], [locator][locator]

Write $o$ for probe origin and $u,d,n$ for lateral, depth and normal axes. For a deformed vertex $p$, project $x=(p-o)\cdot u$, $y=(p-o)\cdot d$ with the display scale, and use signed distance $s=(p-o)\cdot n$. For an edge crossing the plane, interpolate with $\lambda=s_i/(s_i-s_j)$. Each intersected triangle contributes a segment. Intersections across the full myocardial wall are paired by scanline parity **before** sector clipping, so lumen holes are not filled with muscle. If a subpixel seam causes an odd crossing count, reuse the preceding valid line, or leave it blank if none exists. This is a display approximation, not anatomical reconstruction. A miss is represented explicitly. [Deformation and projection][sliceplan], [intersection and fill][intersect]

The tissue-reflectivity mask is **660×466**, with a separate same-size encoded flow-direction mask. WebGL shades boundaries, local reflectivity, motion-dependent speckle/noise, sector edges and gain to an output of **924×652**. This is not RF echo simulation, beamforming or a complete wave-equation model. No transducer-specific speed, resolution, attenuation or pathological texture is calibrated. The model lacks liver parenchyma, so the anatomical context of windows such as the subcostal view is incomplete. [Reflectivity and texture][echoGPU], [frame masks][mask] For terminology and viewing directions, see the [ASE guideline for comprehensive adult transthoracic echocardiography][ase]. Preset coverage does not replace a clinical examination.

### 6.2 Color, pulsed-wave Doppler, flow and M-mode

| Output | Computation | Interpretation |
|---|---|---|
| Color flow | Draw illustrative streams hit by the sector. Sign and weighting use the dot product of the deformed flow tangent and the local ray pointing **toward the probe**. Red and blue indicate toward and away, not oxygenation. Venous branches share direction and relative strength from their overall return rate. [Projection][color] | Color area does not quantify regurgitation or disease grade. There is no patient flow field extraction, sampling aliasing or realistic turbulence reconstruction. |
| Illustrative pulsed-wave Doppler (PW) spectrum | Four gates (LVOT, mitral, tricuspid and RVOT) follow their local flow paths. Location and $\cos\theta$ are recomputed at each time. A valid sample gives $v_{\parallel}=Q\cos\theta/A$ in cm/s, using a teaching area $A$. Outside the sector, away from the plane, or nearly perpendicular, the sample is invalid rather than replaced with zero. [Gates and direction][gates], [spectrum and integration][spectrum] | No IQ acquisition or FFT frequency estimation. Inflow E/A requires complete filling across the actual prior beat, two peaks and a separable trough. Overlap, missing samples or unfinished filling suppress the result. PW-VTI integrates $\sum\lvert v_\parallel\rvert h$ over a complete same-direction ejection interval. |
| Flow trace | Plots the solver valve $Q(t)$ in mL/s without beam-angle weighting. [PW and flow branches][spectrum] | The PW signal may disappear after probe rotation while the flow trace remains. The units differ. |
| M-mode | Samples the current tissue-reflectivity canvas along the chosen line and writes depth against time. Consecutive beats retain their own ms coordinates; adjacent columns can be extended over continuous sampling. Pause, seek and unsampled beats do not invent history. [M-mode history][mmode] | A motion trace of the model section, not tissue Doppler, strain or a patient recording available at arbitrary times. |

In apical four chamber, select mitral PW to see filling within the beat and how measured velocity changes with probe pose; switch to Flow for comparison. Agreement indicates a shared model source, not a clinical grade of diastolic function.


## 7. Front-end architecture, resource scheduling and fallback

**Offline use does not depend on a warm browser cache.** One HTML embeds geometry, styles, scripts, thumbnails and Three.js. The manifest lists 68 ordered main-page fragments. The classic Blob Worker uses nine fragments, some shared, for **69 distinct source files** overall. The Worker is embedded at build time; without it the same calculation can run synchronously. A WebGL 2 browser can open the artifact directly. Runtime does not depend on Python, Node, a CDN, an account or an online geometry service. Opening external references does require a network. [Build manifest][manifest], [packager][build], [Worker assembly][pack]

| Mechanism | Work avoided or rescheduled | What stays the same |
|---|---|---|
| First-frame shader program linking | The local Three.js r160 starts eligible material/geometry program links for the **first real visible render list** before its normal draw and checks, without drawing a hidden scene. Filters account for camera layers and visibility; exclusions include special render targets, shadows, transmission and some morph or instancing cases. [Entry point][materials], [implementation and exclusions][firstlink] | Without KHR_parallel_shader_compile, use the ordinary path. The [Khronos extension][khr] provides nonblocking completion queries, not a guaranteed thread count or speedup. Unmodified upstream Three.js is not a drop-in replacement for this fork. |
| Next-beat precomputation | When available, the Blob Worker runs the same solveBeat in advance and returns numeric and lead buffers, without advancing time. At the beat boundary the request ID, expected beat, control signature and model/initial-state identities must match. Mismatch, lateness, failure, insufficient resources or on-demand mode use the main-thread solver. [Preparation and acceptance][prefetch], [Worker entry][worker] | Playback does not wait on the Worker or substitute the last beat’s spectrum or motion. The threads use the same equations and precision. |
| Automatic, eager and on-demand preparation | Auto uses available logical-core, memory and input hints plus recent draw time or frame intervals. It stages conduction, section candidates and the optional ultrasound renderer; work is deferred during busy interactions and paused while hidden. Incomplete hints do not identify hardware precisely. [Scheduling][prepare] | Changes preparation timing, not physiology timestep, resolution, antialiasing, geometry detail or playback rate. Main 3D sizes its drawing buffer using viewport and DPR (scaled ratio range 1–2); ultrasound has fixed-size targets. [Resize][resize], [DPR limits][dpr] |
| Clipping, occlusion and reuse | A bounding hierarchy screens tissue occlusion of flow arrows. Sections prepare candidate triangles that may cross the plane; do full work if pose or deformation leaves the applicable range. The tissue mask key includes beat, time, probe, deformation, leaflets, respiration, geometry version and canvas state. Color also checks flow and diameter. Upload textures on changes. [Occlusion][occlude], [section candidates][sliceplan], [mask updates][mask] | Reuses unchanged data, not an ultrasound image read from disk. Probe motion has distinct invalidation rules for spectrum sampling and M-mode history. |
| Context failure | Main 3D reports an unavailable state if initialization fails. Ultrasound uses an independent context; context creation, warmup or loss failures can release resources, replace the canvas and exit the failed view so the user can retry. [Ultrasound error handling][echofail] | No visually equivalent CPU-only, WebGPU or native Metal renderer is implied. |

**Data boundary:** Language, preparation policy and tour completion are stored locally. Core use requires no patient image upload or personal information. See [language preferences][i18n]. The offline network observations in section 9 cover the tested path, not a hosting provider’s access logs or privacy policy.

**Three maintenance invariants:** RR and integration step use different units; flux, volume and events must use the same beat and interval; display-only cutaway geometry must stay separate from the underlying scan mesh. For refactoring the ordered scripts and shared state, first pin the interfaces and regression outputs from beat state to pose to beam/sample to chart. Shorter rendering functions alone do not demonstrate correctness.

## 8. Performance evidence: a faster cold start does not imply higher playback frame rates

These are **previous same-device crossover measurements**, not new hardware timings from the report recheck. The device was a Windows laptop, RTX 3060 Laptop-class GPU, 165 Hz display environment, Edge 159 with ANGLE/D3D11. A was the immediate pre-optimization control (HTML SHA-256 prefix fb59471b); B was V1. Differences concerned first-frame link scheduling and its Three.js implementation, not simplified anatomy or solver. The endpoint was navigation start to the GPU completion check for the **first valid main 3D frame**, not DOM readiness, placeholder paint or display scanout.

| Actual order | A: first valid 3D frame | B: same endpoint | Difference |
|---|---:|---:|---:|
| A then B | 2,974.6 ms | 1,918.5 ms | 1,056.1 ms (35.5%) |
| B then A | 2,929.5 ms | 1,444.8 ms | 1,484.7 ms (50.7%) |

First entry into apical four chamber (A4), later in the same process, was 406.2 → 312.8 ms and 367.5 → 303.1 ms for those runs. Other slow samples went against B. **There is no standalone claim of a reliable first-A4 speedup.** Twelve interleaved steady-state windows on the same device produced these P50/P95 animation callback (rAF) intervals in ms:

| Continuous view | A: P50 / P95 | B: P50 / P95 |
|---|---:|---:|
| Integrated view | 8.1 / 16.2 | 8.1 / 16.3 |
| Fixed cutaway | 8.2 / 16.3 | 8.1 / 16.2 |
| Ultrasound A4 | 16.2 / 24.3 | 16.2 / 24.5 |

The first valid main 3D frame arrived about 1.06–1.48 seconds earlier in those two cold runs. The steady-state observations do not show a reliable gain. This does not mean every device gains 35%–51%, and the reciprocal of a callback interval is not measured display FPS. Sample sizes were small; the control artifact and raw hardware traces are not distributed with V1. Future comparisons should fix version, viewport/DPR, driver and backend; use fresh browser profiles and alternate A/B order; distinguish first frame, first A4, warm switching and steady state; retain slow samples and tail distributions. Measure presentation rates separately with the presentation system.

## 9. Rebuild and verification

Check out the pinned [V1 snapshot][repo] and run from the root. Use python3 or py -3 in place of python if needed.

```sh
# Python 3.10+ standard library: build to dist/ without overwriting the root artifact.
python build.py
# Rebuild separately, verify the digest and compare bytes.
python tests/check_release.py
# Optional with Node: check both inline scripts and the Worker.
python tests/check_release.py --syntax-check
# V8 needs Node; JSC needs a loadable local JavaScriptCore library.
python tests/check_engine.py --engine v8
python tests/check_engine.py --engine jsc
# Offline UI: install Python Playwright and Chromium first.
python tests/check_offline_entry.py "心脏动力学-V1.html"
```

Use the test’s browser option to select an existing Chromium executable if needed. Rebuilding does not require a browser and offline functional tests do not time network downloads. The UTF-8 fragments generate a fixed-CRLF artifact; Git attributes prevent newline normalization of the root HTML. [Release check][releasecheck], [line endings][attr], [numerical check][numtest], [offline entry test][uitest]

**Reproducing the resting example in section 2.** Run the following in Python from the repository root with local Node installed. It does not open a browser or modify source. Actual open and close event times allow checking ejection duration and isovolumic relaxation directly.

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

### What was verified for the specified build

| Evidence | Observations | What it does not establish |
|---|---|---|
| Public build recheck | On the pinned commit, Python 3.12.16 and Node 24.24.0 passed syntax checks; the rebuilt 5,282,108 bytes matched the root HTML. [All 69 source files][manifest] are accounted for. | Reproduces the released artifact from the source, not the original art production. |
| Public numerical check | V8 and JavaScriptCore each ran six scenarios × four heart-rate configurations × twelve beats. All 288 beats per engine paired. Within each engine, the simulated Worker message entry and synchronous path agreed on nested objects, array bytes and leads. Maximum absolute EDV − ESV − SV residual was at most $3.70\times10^{-13}$ mL; 18,720 pending transfer buffers were recorded per engine in aggregate. [Assertions][numtest] | The two paths share a solver; this is not an independent physiology validation, exhaustive real-thread transport testing or proof of operation with Safari’s GPU backend. |
| Additional units and cross-beat checks | Fourteen beats in each of eight scenarios: eight automatic beats followed by one beat each at 40, 80, 125, 160, 60 and 100 bpm. Across 112 beats and 167,680 samples, maximum drift in total compartment volume at beat boundaries was $1.14\times10^{-11}$ mL. LV stepwise balance residual was at most $1.43\times10^{-14}$ mL; aortic integral vs reported SV at most $2.85\times10^{-14}$ mL. No nonfinite pressure, volume or flow samples, or negative forward valve flow; the four derived limb-lead identities had maximum residual below $9\times10^{-8}$ signal units. | Additional sampled checks, not all assertions of the public test above. Volume conservation in finite cases is not a guarantee for arbitrary inputs, duration or patient accuracy. |
| Public single-file offline entry | Linux Chrome for Testing 151.0.7922.34, software WebGL. Opened the root HTML, exercised all six modules and returned, selected A4 in the 36-window atlas; right canvas 924×652 with a beam hit, no observed page errors or checked GL errors. Observed local files and Blob requests, no HTTP(S) requests. This environment used the natural fallback without the KHR extension. | Functional UI path, not hardware timing, exhaustive interactions, touch-device testing or accessibility certification. |
| Fixed-phase preset sampling | Same Linux backend: 36 presets at phases 0.082 and 0.610, all 72 states hit. Read both canvases, tissue/color masks and time/projected velocity/raw arrays at each state. Zero odd-crossing scanlines and page errors. V1 only, not A/B. | Playback was frozen for matched states; this does not cover arbitrary probe poses, all times or other GPUs. |
| Earlier same-artifact comparison | Another Linux Chromium software backend (158): 36 windows × two fixed phases, 72 V1 vs pre-optimization pairs, matching RGBA digests for both canvases, tissue/color masks and time/velocity/raw arrays. Specified Windows Edge hardware also passed the six-module and A4 check from the root page. | Not a fresh A/B run for this report and not a cross-platform guarantee of bit-identical pixels. Results from unrelated prototypes do not become V1 evidence. |

### Known limits and verification priorities

1. **Devices.** Evidence covers specified Windows discrete-GPU setups and Linux software rendering. It does not comprehensively cover native macOS Safari, iPhone/iPad Safari or Windows integrated-GPU and driver combinations. Narrow viewport, emulated touch and JavaScriptCore numeric tests cannot replace real Safari tests. Check rendering, interaction and cold-start benefit separately per device. A phone’s file preview may not execute the full web app.
2. **Medical validity.** Use the model to reason about sequence, direction of change and relationships. Similar-looking resting numbers or agreement between shared-source plots do not establish responses to drugs, valve disease, arrhythmias or individual clinical courses. No patient-level calibration, diagnostic accuracy or ultrasound device validation is established. The model does not solve pathological regurgitation or stenosis. See [in-app limits][eduLimit]. In class, supplement the model with real images and cases to cover variations, pathology and differences from a teaching diagram.
3. **Regression order.** For the circulation, first check eight-compartment balance, ejection pairing, cross-RR events and ECG. For geometry, check surfaces, fixed sections, transparency and scanning, particularly at arterial roots, venous ostia and subvalvular structures. For scheduling, validate current beat, probe pose, context failure and natural fallback before comparing cold and steady performance on the same hardware.

**Licensing and sources.** Original code, heart meshes, 36 atlas thumbnails and original teaching materials use the project [MIT license][license]. Modified Three.js r160 retains MIT and embedded Earcut 2.2.4 retains ISC. Retain license texts and attributions when redistributing; see [NOTICE][notice]. Medical papers and guidelines are cited for comparison, not as certification or endorsement.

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
