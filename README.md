# Jowhon Temdeglel

Just note。一个给 macOS Apple Silicon 使用的本地蒙古文 Unicode 记事本。直接打开 `index.html` 即可运行，不需要安装依赖。

## 设计要点

- 输入法：不拦截、不改写 `compositionstart` 到 `compositionend` 之间的文本，让 Onon 或 macOS 传统蒙古文键盘自己完成组合输入。
- 编码：导入和导出都使用 `text/plain;charset=utf-8`，自动保存也保留原始 Unicode 字符。
- 文件：DMG 版使用 macOS 原生打开/保存面板；浏览器版使用网页文件选择和下载。
- 显示：编辑区使用 `lang="mn-Mong"`、`writing-mode: vertical-lr`、`text-orientation: mixed` 和蒙古文字体优先栈。
- 字体：项目内置 `Noto Sans Mongolian`，并允许在 Auto、Noto、MongolianOriginal 间切换。
- 外观：没选中文字时调整全文默认字号、加粗和文字颜色；选中文字后可单独调整局部字号、加粗和颜色。文字颜色提供黑、白、灰、红、绿、蓝预设。
- PDF：点击顶部 PDF 按钮会打开系统打印面板，可从里面保存为 PDF。
- 高级功能：默认隐藏辅助按键和编码检查；需要排查字形时再展开。
- 标点：输入 `,`/`，` 会自动换成蒙古文逗号 `᠂`，输入 `.`/`。` 会自动换成蒙古文句号 `᠃`；输入英文 `?` 和 `!` 时会自动换成居中的全角 `？` 和 `！`。
- 数字：默认开启数字竖排，会把 `0-9` 自动换成全角数字 `０-９`，让数字在竖排里直立显示。
- 词形保护：所有 `ᠭ᠍` 会自动清成 `ᠭ`，避免 `ᠭ` 被误加字形符。
- 高级清理：选中文字后可清除字形选择符，修复误插入的隐藏字形符。

## macOS 上避免乱码的关键

1. 默认使用项目内置的 `Noto Sans Mongolian`。也可以在系统里安装 `MongolianOriginal` 作为备用字体。
2. 优先用 Chromium 内核浏览器打开本应用；如果 Safari 显示方向异常，切到 Chrome 或 Edge。
3. 不要把文本转换成私有编码或图片，始终保存为 UTF-8 Unicode 纯文本。
4. 后缀和变体需要保留隐藏控制字符，比如 FVS、MVS、NNBSP。侧栏里的“编码检查”就是为排查这类“看不见但影响字形”的字符准备的，默认折叠。

## 参考

- Noto Sans Mongolian: https://notofonts.github.io/noto-docs/specimen/NotoSansMongolian/
- Noto Mongolian 字体构建: https://notofonts.github.io/mongolian/
- macOS 传统蒙古文键盘里的 FVS/MVS/NNBSP: https://www.studymongolian.net/technical/mongolian-keyboard-for-macos/
- Unimongol 对传统蒙古文竖排方向的说明: https://www.unimongol.org/download.html
- WebKit 竖排蒙古文历史问题: https://bugs.webkit.org/show_bug.cgi?id=112488
