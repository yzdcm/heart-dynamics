# V2.7 监测布局自定义补充 / Custom monitor navigation follow-up

- 默认前排仅 **Wiggers、12 导联、压力容积、血流参数**，六个观察模块一致。其他监测不被删除，仍可从「其他监测」打开；保留切换模块时原来的教学面板（若它在其他监测中，菜单会提示选中状态）。
- Default front row contains only Wiggers, 12-lead ECG, P–V and flow metrics in all six modes. Other monitors remain accessible; a module’s existing initial teaching view is retained even when placed under More.

- 「其他监测」中默认包含心动时序、全身反应、冠脉血流、动作电位、膜电流与离子通道、心室兴奋–收缩耦联。**旧组织取样和通道实验不等于心室 E–C**：前两项直达原第 7 面板的纯电位/电位与通道子视图，保留原来的 A/B 取样、膜电流/通透性、通道结构与门控、对齐、慢放和说明等。E–C 单独使用原第 8 面板；其 12 种心室电流和钙/肌丝曲线未更改。组织采样的 3D 可见区域仍由左侧模块/图层决定，菜单中的采样选择器不受此限制。
- The original tissue action-potential/ion-channel lab (panel 7) has distinct entries for AP-only and membrane currents & channels. Both retain the original site selectors, paired traces, current/permeability views, gating and pore illustrations, alignment, slow motion and guides. Panel 8 remains an independent ventricular E–C lab. Visible 3D sampling targets remain dependent on the active module/layers; the tissue selectors are available independently.

- **设置 → 通用 → 常用监测项目**：勾选放前排，取消勾选放其他监测；可任意组合，包括全部或零项钉选。零项时保留「其他监测」；全部时隐藏空菜单。前排按固定顺序排列，窄屏自动换行。独立恢复四项默认按钮，并以 localStorage 保存；页面同地址重载和实验重置不会清除这项偏好（跨设备或不同文件地址不保证同步）。切换钉选不修改当前选中面板、观察时间、药物、血流或数据。
- Settings → General → Pinned monitors controls which entries appear directly. All/none are valid: an empty front row retains More; a fully pinned row hides the empty menu. Controls wrap on narrow screens. The dedicated reset restores four defaults; localStorage persists on reload of the same page location and through experiment reset, not necessarily across devices/files. Pinning changes navigation only.

- 本补充未修改生理求解源文件与参考缓存。血流参数在超声外仍是已有的求解器瓣口流量及相关测量，非实测超声。/ No physiological kernel or reference-cache changes. Flow metrics outside Echo remain the existing solver-derived valve flow and associated measurements, not measured sonography.

复现 / Reproduce:
- **node tests/v27_monitor_navigation.cjs ENTRY.html**：六模块/三宽度/中英，原面板直接可达，原 p7 两子模式及 Wiggers 返回；
- **node tests/v27_monitor_pins.cjs ENTRY.html**：真实设置勾选、取消勾选、全有/全无、重载、恢复默认、实验重置、语言及尺寸检查。
