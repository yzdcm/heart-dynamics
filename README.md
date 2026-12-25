# 心脏动力学 V2.8

[在线体验（当前部署版）](https://yzdcm.github.io/heart-dynamics/) · [English](README.en.md) · [离线单文件](心脏动力学-V2.8.html) · [版本更新日志](CHANGELOG.md) · [V2.8 使用说明](docs/RELEASE_NOTES_V2.8.md) · [V2.8 技术报告](docs/TECHNICAL_REPORT_V2.8.md)

这是一个正常心脏生理教学模拟器：可以边看三维瓣膜和血流，边对照同一搏的 Wiggers 图、十二导联心电、压力–容积环和血流参数。下载 **心脏动力学-V2.8.html** 后用浏览器打开即可，不需安装或联网。GitHub 的文件预览只显示源码，请先下载。

**V2.8 的重点是控制比较条件。** 在七个既有人群之间使用同一三维标尺，分清绝对每搏量与按体表面积折算的每搏量；比较 10 岁和 15 岁示例的传导与主动脉压力；单独观察老年组的正向 β 增频反应；在成人药理实验中分清「同总量」「同血浆增量」「同平台」和「同泵速」。[三组上手实验](docs/RELEASE_NOTES_V2.8.md) 给出了实际读数和操作顺序。

- **换人群**：进入「设置 → 生理」，或使用全身状态选择器。「3D 同比例」控制观察时的大小，不改变压力或流量。
- **做对照**：打开「稳态对比」，给 A、B 分别指定人群。CI、SVI 以各自预设体表面积为分母。测量页手填身高、体重只用于该页计算，不改实验主体或药代。
- **理解范围**：七组是离散的教学示例，不是临床参考区间或个体数字孪生。药量 U、容积 L* 没有人体剂量换算；未成年示例不开放给药。
- **找原有功能**：[设置](docs/V2.7_SETTINGS.md) · [监测布局](docs/MONITOR_CUSTOMIZATION_V2.7.md) · [说明图谱导航](docs/V2.7_ATLAS_GUIDE.md)。Wiggers、十二导联、压力–容积和血流参数默认在前，其余监测可在设置中固定或移回。

### 从源码复核

在仓库根目录运行，Python 3 负责编译，Node.js 负责脚本语法和数值检查；浏览器用例另需 Python Playwright 与 Microsoft Edge。Windows 若没有 `python` 命令，在下例用 `py -3` 代替。

```sh
python build.py ../heart-dynamics-local.html --syntax-check
python tests/check_release.py --syntax-check
node tests/cohort28.cjs
node tests/population_v28_numeric.cjs
python tests/browser28.py
```

`release.sha256` 记录发布目录中的单文件指纹。`check_release.py` 检查对应指纹、源码清单、缓存与逐字节重建；上例把试编译产物放在仓库外，不会被当作发布文件。数值与浏览器检查的口径见[技术报告](docs/TECHNICAL_REPORT_V2.8.md)。

[历史版本](https://github.com/yzdcm/heart-dynamics/releases) · [MIT 许可证](LICENSE) · [第三方说明](NOTICE.md)
