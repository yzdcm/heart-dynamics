# V2.7 正式修订：声窗与监测 / Official V2.7 revision: acoustic window and monitor customization

2026-12-25. 正式成品：心脏动力学-V2.7.html，5,672,080B，SHA256 88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e。正式覆盖 V2.7，初始发行保留在 v2.7-original 标签中。 / Replaces official V2.7; initial release is preserved at v2.7-original.

## 实施 / Implementation
- 声窗默认开、逐声束和深度遮挡，彩流只显示可观测回波，频率/深度衰减不改变速度和流量。PW/TDI 取样门不完整时断谱、读数—；CW 只保留可见实际贡献，部分声程不报告完整峰值，独立于B图显示深度；M型逐深度遮蔽，改动采集条件重开历史。 / Default window on; local shadow and attenuation, gated PW/TDI, partial CW without full-peak claim, depth-specific M-mode and reset on acquisition changes.
- S3默认随充盈模式1，仍保留关闭/增强；全局声音默认关闭，未标定人群不生成假标记。声窗及S3恢复默认亦回上述设置。 / Filling-dependent S3 by default, audio remains off, no false events; defaults restored by reset.
- 通用第一、语言移入通用首行；默认仅四个监测外显（Wiggers、12导联、压力容积、血流参数），10项均可自定义固定，其他仍可访问，保留用户偏好及独立恢复默认。 / General first, language inside; four default direct monitors and ten configurable entries, persistent preference.
- 原历史动作电位、膜电流/离子通道实验与新心室兴奋收缩耦联分别可访问，原17组织采样/10通道与新12电流选择保留。 / Distinct voltage-only, legacy tissue ion-channel and ventricular E–C entries; legacy tissue and new cell data retained.
- 双语说明图谱同步适配，不删除原相关说明。 / Bilingual guide updated in place.

## 最终真实验收 / Final verification
- 独立几何冻结矩阵：58,343个原有限PW/TDI样本，准确掩蔽21,477，保留36,866速度逐值相同，零误遮漏遮或伪追加。CW独立向量5,940个有限样本零差；B图8/17/26cm各1,739返回，PW随范围0/817/817。A4清晰域颜色像素7,970→5,505、障碍域639→0；全遮彩色9,898→0，M型139亮行→0；局部声影远端无假噪纹。关闭恢复旧画布逐字节一致。Q不变。 / Independent ray, waveform, and actual canvas verification; missing signal is not zero velocity. No change to Q.
- 谱图专项：自然CW A4+14°/5MHz存在混合贡献，1682有限输出、502有额外未接收贡献，读数—；B深度17→8cm全数组相同。M型遮挡深处增益55→155仍黑，3→5MHz重采。 / Actual partial CW and M-mode experiments, no fabricated returns.
- 原AP源码及电流/组织电生理文件跨V2.3/V2.5/V2.6/V2.7一致；历史和新导航独立详细测试通过；最终中英六模块、三宽度36组分支回归，最终交叉真实测试三模块×两语言，17组织、12 EC电流与Wiggers返回。 / Historical audit and branch/final UI tests confirmed old and new functions remain distinct.
- 最终设置9组、18个双语页签视口、10项固定/取消、恢复默认、重载持久化、全选/空选全部通过。 / Settings, persistence, and monitor preferences passed.
- 内嵌Worker 64,940B SHA e19eb93c828fd4fcbe8558186bc4064b6d3cd874f473412fae4d436f9145cd15 与原V2.7逐字节一致；实际4搏396数组4,183,840字节同步一致，中性缓存命中1/1，参考残差0.000139911624；未启音。 / Exact worker, actual paired samples and cache parity.

## 性能 / Limited dual-GPU performance sanity
各GPU2对，真实Edge D3D11、高画质相同、1280×850 DPR1。默认开声窗带来首切额外工作，AMD332.10→449.10ms，RTX330.30→448.15ms；持续默认超声rAF p95 AMD24.45→24.55、RTX24.25→24.45ms。综合16.45→16.20及16.10→16.20ms。双方关窗RTX24.40→24.35ms；AMD24.40→28.15ms，但候选两臂24.3/32.0、2对不足判断稳定退化。没有降低显示质量，不声称严格等效，未测真实iOS/Safari。 / Small paired sanity, not equivalence or display-present FPS. First default echo costs ~0.12s extra, sustained default callbacks essentially unchanged; matched OFF AMD tail is variable and inconclusive.

## 分项报告 / Evidence
- [彩流与共同声窗 / Local acoustic window](V2.7_LOCAL_ACOUSTIC_WINDOW.md) · [频谱与M型 / Spectral & M](V2.7_ACOUSTIC_SPECTRAL.md) · [独立验收 / Independent verification](verification/v2.7-followup/final-independent-verification.md) · [性能 / Performance](verification/v2.7-followup/V2.7_声窗性能简报.md)
- [自定义监测 / Monitor customization](MONITOR_CUSTOMIZATION_V2.7.md) · [旧动作电位与通道审查 / Historical AP and ion audit](MONITOR_AP_CHANNEL_RECOVERY.md) · [S3默认 / S3 default](S3_AUTO_DEFAULT_FOLLOWUP.md)

仅教学示意，非真实临床声窗/RF/IQ或患者测量。 / Educational synthetic beam model, not clinical acquisition or RF/IQ.