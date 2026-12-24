# 心脏动力学 V2

**简体中文** | [English](README.en.md)

**[在线体验 · Launch the interactive demo](https://yzdcm.github.io/heart-dynamics/)**，浏览器打开即用，无需下载、安装或登录。

**直接打开根目录的 [心脏动力学-V2.html](心脏动力学-V2.html)。** 下载并解压后，在桌面 Chrome 或 Edge 中双击这个文件即可使用；不必安装 Python、登录或联网下载模型。GitHub 的文件预览不是运行页面。成品大小为 **5,415,362 字节**，其 SHA-256 见 [release.sha256](release.sha256)。

校验方法：在本目录运行 `sha256sum -c release.sha256`。Windows PowerShell 可运行 `Get-FileHash -Algorithm SHA256 ".\心脏动力学-V2.html"`，与清单中的值对照。

## 从一次药理实验开始

点底部的紫色注射器（或「全身反应 → 药理」），保留默认的去甲肾上腺素，点「注射」再点「+10 s」。金色是血浆浓度，青色是效应室浓度；两条曲线不会同时到峰。切到「受体作用」看占有与总激活，再比较自动调节与固定神经输入下的心率。切换到心电或超声时，实验仍在同一时钟上。

![V2 药理实验：左侧是模型和作用部位，右侧是浓度曲线及同一搏的循环读数](docs/images/v2-drug-lab.zh.png)

六种教学药物可做单次注射、持续输注、洗脱和同状态 A/B 对照。每轮至多一种激动剂加一种阻断剂；所有量均为模型单位，**不能换算临床剂量**。参见 [V2 技术报告](docs/TECHNICAL_REPORT_V2.md)与[复验记录](docs/VALIDATION_V2.md)。

**自动照顾低性能设备。** 右上角齿轮可切换「自动／高画质／低负载」，也可调整资源准备、语言及窗格布局。自动或低负载时，滚出屏幕的面板可以暂不绘制；滚回即显示当前心搏。未降低分辨率。

## 文档

| 文档 | 中文 | English |
|---|---|---|
| 版本更新 | [更新日志](CHANGELOG.md) | [Changelog](CHANGELOG.md#english) |
| V2 药理实验：方法、局限与实测 | [技术报告](docs/TECHNICAL_REPORT_V2.md) · [复验](docs/VALIDATION_V2.md) | [Technical report](docs/TECHNICAL_REPORT_V2.md#english) · [Verification](docs/VALIDATION_V2.md#english) |
| V1.2 画质、设置与低负载 | [技术说明](docs/TECHNICAL_REPORT_V1.2.md) | [Technical notes](docs/TECHNICAL_REPORT_V1.2.md#english) |
| V1.1 技术增补 | [技术增补](docs/TECHNICAL_REPORT_V1.1.md) | [Technical addendum](docs/TECHNICAL_REPORT_V1.1.md#english) |
| V1 模型、算法与验证 | [技术报告](docs/TECHNICAL_REPORT.md) | [Technical report](docs/TECHNICAL_REPORT.en.md) |
| 素材来源与第三方声明 | [素材与第三方声明](NOTICE.md) | [Notices](NOTICE.md#english) |

历史版本：[V1.2 在线打开](https://yzdcm.github.io/heart-dynamics/心脏动力学-V1.2.html) · [V1.2 下载文件](心脏动力学-V1.2.html) · [V1.1 在线打开](https://yzdcm.github.io/heart-dynamics/%E5%BF%83%E8%84%8F%E5%8A%A8%E5%8A%9B%E5%AD%A6-V1.1.html) · [V1.1 下载文件](心脏动力学-V1.1.html) · [V1 固定归档](https://github.com/yzdcm/heart-dynamics/tree/a2b9ac1d19fbc167366ee656328aa7775042609e)。

## 能看到什么

这是一个成人正常心脏生理教学模型。转动心脏观察解剖结构，单独显示心肌、瓣膜或血管，再看同一搏的压力、容积、心电与关瓣事件怎样相互对应。可切换生理状态，或手动调整心率、收缩力和负荷，比较循环和波形的响应。

- **六个模块**：结构与血流、冠脉循环、传导系统、自主神经、超声心动图、综合联动。
- **超声与图谱**：36 个预设，左侧定位、右侧实时生成切面；可对照灰阶、彩流、PW、流量与 M 型。双语图谱和入门引导在界面内。可在设置中切换中英文。
- **使用边界**：需要支持 WebGL 2 的浏览器；模型运行可离线，点开外部参考文献才需要联网。影像、曲线和心音用于教学，不使用患者或真实人体数据。本项目不是医疗设备，不用于诊断、治疗或个体定量测量。

## 从源码重建

仅修改或复验时才需要构建。Python 3.10+ 标准库足够；不依赖 npm、CDN 或服务器。从本目录运行：

```sh
python build.py
python tests/check_release.py
```

构建输出为 `dist/心脏动力学-V2.html`，不会覆盖根目录的成品。第二条命令另在临时目录重建，将全部字节与根目录 HTML 对照。若装有 Node，可用 `python tests/check_release.py --syntax-check` 同时检查主脚本和 Worker 语法。

需要进一步验证时，可运行以下针对当前版本的测试；药理操作、药代与跨版本回归命令见[完整验证清单](docs/VALIDATION_V2.md)。

```sh
# 需要 Node：比较主线程与 Worker 的数值结果，并检查每搏量闭合
python tests/check_engine.py --engine v8

# 需要 Playwright 和 Chromium：从离线成品走六个模块并检查 A4 成像
python tests/check_offline_entry.py "心脏动力学-V2.html" --browser "/path/to/chromium"

# 需要 Playwright 和 Chromium：检查中英文、图谱、键盘和窄屏布局
python tests/check_product_ui.py "心脏动力学-V2.html" --browser "/path/to/chromium" --strict
```

`src/` 内的文件均参加当前页面或 Worker 的构建；其中 `src/layout/` 的 HTML 是界面片段，不是另存的整页。`manifest.json` 给出装配顺序。正式版本号见 [VERSION](VERSION)。以后改变交付 HTML 时应另定版本、核验后更新相应文件名和摘要，不覆盖已归档版本。

## 许可证与反馈

本项目的原创代码、教学说明、心脏模型和图谱缩略图以 [MIT 许可证](LICENSE) 发布。内嵌的 Three.js 与 Earcut 分别沿用其 MIT、ISC 许可。第三方署名及随成品分发时应保留的文件见 [NOTICE.md](NOTICE.md)。

欢迎医学工作者、医学生、心脏专科医生和研究人员[提交问题](https://github.com/yzdcm/heart-dynamics/issues)，包括解剖或生理方面的指正。建议附上版本、模块或视图、相关设置，以及可用的参考资料；请勿附上可识别患者身份的数据。

## 反馈与合作

公开纠错或功能建议欢迎提交 [GitHub Issues](https://github.com/yzdcm/heart-dynamics/issues)。如需私下反馈、学术交流或合作，请联系 [yzdcmdsb@gmail.com](mailto:yzdcmdsb@gmail.com)。
