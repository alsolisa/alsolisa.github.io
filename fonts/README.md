# 蓝皮书中文字体子集

中文衬线与无衬线字体由 Google Noto CJK 的简体中文可变字体生成，仅包含本站当前正文、界面和测试使用的字符；等宽字体采用 Roboto Mono 的 Latin 子集。它们只用于视觉回归测试，在 Windows、macOS 和 Linux 测试机上统一字形，避免系统字体差异造成误报。

正式页面默认使用读者设备上的苹方、微软雅黑、Noto CJK 或思源字体，不下载这些测试字体，也不连接境外字体服务。这样可以同时保持国内网络速度和严格的跨机器视觉门禁。

## 来源与许可

- 上游仓库：`notofonts/noto-cjk`
- 固定版本：`f8d157532fbfaeda587e826d4cd5b21a49186f7c`
- 无衬线源文件：`Sans/Variable/TTF/NotoSansCJKsc-VF.ttf`
- 衬线源文件：`Serif/Variable/TTF/NotoSerifCJKsc-VF.ttf`
- 许可：SIL Open Font License 1.1，全文见 `OFL-1.1.txt`
- 等宽字体：Fontsource `@fontsource-variable/roboto-mono@5.3.0` 的 Latin 可变字体，同样采用 SIL Open Font License 1.1

## 生成记录

- 生成日期：2026-07-25
- 字符清单：`content/font-characters.txt`
- 清单规模：1,363 个唯一字符，其中 1,236 个为汉字
- 输出：`bluebook-sans.woff2`（601,764 字节）
- 输出：`bluebook-serif.woff2`（807,880 字节）
- 输出：`bluebook-mono.woff2`（32,796 字节）
- 工具：FontTools `pyftsubset`
- 处理：保留全部 OpenType 布局特性和可变轴，移除字体 hinting，输出 WOFF2

字符清单由仓库内可见中文内容生成。内容校验会阻止未进入清单的新汉字发布；新增正文后，应重新生成字符清单和这两份字体子集。

使用固定版本的 Noto CJK 源文件运行：

```powershell
npm run build:font-subsets -- --sans <NotoSansCJKsc-VF.ttf> --serif <NotoSerifCJKsc-VF.ttf>
```
