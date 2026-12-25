# 素材来源与第三方声明

**简体中文** | [English](#english)

心脏网格、接合与剖面修形、36 张超声图谱预设缩略图均由本项目制作。缩略图作为一张图嵌在样式中，用于选窗；右侧活动超声画面由当前模型实时计算。第一、第二心音沿用原有程序合成。V2.5 新增的生理性第三心音由 Sound 生成独立的低频瞬态音样，经裁切、滤波和变速后内嵌。全程没有使用患者录音。界面使用系统字体，不分发字体文件。图谱中的外部医学文献是参考资料，不代表有关机构为软件背书。

V2 的药理参数、受体示意和教学读数属于本项目的合成模型。本版随附截图从该模型离线生成，不含患者数据。界面所引产品资料和文献均为外部链接；没有随包分发药品说明书或第三方临床图像。

| 随包代码 | 来源与许可 |
|---|---|
| Three.js r160（0.160.0），本地有修改 | Copyright © 2010–2023 three.js authors。实际内嵌代码在 `src/vendor/three-r160.js`；项目对材质面向和着色器提交作了适配，不可用未修改的上游文件直接替换。[固定上游版本](https://github.com/mrdoob/three.js/tree/d04539a76736ff500cae883d6a38b3dd8643c548) · [MIT 许可原文](licenses/three-MIT.txt) |
| 经 Three.js 三角化实现引入的 Mapbox Earcut 2.2.4 | Copyright (c) 2016, Mapbox。[上游固定版本](https://github.com/mapbox/earcut/tree/ae33a9fc9731c76519e66081995387e08d48eb65) · [Three.js 移植说明](https://github.com/mrdoob/three.js/blob/d04539a76736ff500cae883d6a38b3dd8643c548/src/extras/Earcut.js) · [ISC 许可原文](licenses/earcut-ISC.txt) |

本项目原创部分（包括自制模型、图谱缩略图、教学说明和原创代码）采用 [MIT 许可证](LICENSE)，版权署名为 yzdcm。上表的第三方代码仍按各自的原许可分发；文献链接不赋予对第三方文章、图表或其他外部内容的使用许可。

单人本地运行只需 HTML。分发本项目或包含上述代码的成品时，请同时保留根目录的 `LICENSE`、本说明及 `licenses/three-MIT.txt`、`licenses/earcut-ISC.txt`，让收件人也能看到项目和依赖的许可及署名。

<a name="english"></a>
## Assets and third-party notices

The heart meshes, junction and cutaway refinements, and all 36 atlas thumbnails were made for this project. The thumbnails are embedded as one image in the stylesheet for choosing a window; the live ultrasound pane is computed from the current model. S₁ and S₂ use the existing procedural audio. The optional V2.5 physiologic S₃ uses a cropped, filtered and retimed low-frequency transient created with Sound. No patient recordings are included. The UI uses system fonts and does not distribute font files. External medical references do not imply endorsement.

V2 pharmacology parameters, receptor diagrams and teaching readouts belong to the synthetic project model. The supplied screenshots were rendered offline from that model and contain no patient data. Product information and literature in the interface are external links; no third-party product labels or clinical images are distributed.

| Bundled code | Source and license |
|---|---|
| Three.js r160 (0.160.0), locally modified | Copyright © 2010–2023 three.js authors. The embedded implementation is in `src/vendor/three-r160.js`; material-facing and shader submission changes mean unmodified upstream Three.js is not a drop-in replacement. [Pinned upstream](https://github.com/mrdoob/three.js/tree/d04539a76736ff500cae883d6a38b3dd8643c548) · [MIT license text](licenses/three-MIT.txt) |
| Mapbox Earcut 2.2.4 via the Three.js triangulation implementation | Copyright (c) 2016, Mapbox. [Pinned upstream](https://github.com/mapbox/earcut/tree/ae33a9fc9731c76519e66081995387e08d48eb65) · [Three.js port](https://github.com/mrdoob/three.js/blob/d04539a76736ff500cae883d6a38b3dd8643c548/src/extras/Earcut.js) · [ISC license text](licenses/earcut-ISC.txt) |

The project’s original model, atlas thumbnails, teaching material and code are licensed under [MIT](LICENSE), copyright yzdcm. Bundled dependencies retain their own licenses. A link to an external publication grants no permission to reuse its text, figures or other content.

The standalone HTML is sufficient for local use. When redistributing the project or an artifact containing the bundled code, keep the root `LICENSE`, this notice, `licenses/three-MIT.txt` and `licenses/earcut-ISC.txt` with the distribution.

## V2.5 models

代表性心室肌细胞采用独立编写的简化电流和钙平衡求解器。参考 [ten Tusscher 与 Panfilov 的心室肌模型](https://pubmed.ncbi.nlm.nih.gov/16565318/)和 [Land 等的人心肌收缩研究](https://pubmed.ncbi.nlm.nih.gov/28392437/)。肌丝参数及压力衔接为本项目的教学标定。

The reduced ventricular current and calcium solver was implemented for this project, informed by [ten Tusscher and Panfilov](https://pubmed.ncbi.nlm.nih.gov/16565318/) and [Land and colleagues](https://pubmed.ncbi.nlm.nih.gov/28392437/). The myofilament parameters and chamber conversion are educational calibrations.
