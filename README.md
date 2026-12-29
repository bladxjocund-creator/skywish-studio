# 焰语 · 烟花贺卡工作室

倒数三秒，夜空里亮起你写的名字。把它做成十秒竖屏视频，或者送出一张可以亲手点亮烟花的互动贺卡。跨年、生日，或是想给某个人一个小惊喜时，都可以用。

![焰语编辑器，江畔上空的金色烟花拼出 2027，两侧可以更换模板、文字和烟花效果](preview.png)

## 下载

| 你想做什么 | 下载后怎么用 |
| --- | --- |
| [直接制作贺卡，下载 Windows 离线包](https://github.com/bladxjocund-creator/skywish-studio/raw/refs/heads/main/Skywish-Windows.zip) | 解压后双击 `焰语.exe`，或用新版 Edge、Chrome 打开 `焰语.html` |
| [修改程序，下载项目源码](https://github.com/bladxjocund-creator/skywish-studio/raw/refs/heads/main/Skywish-Source.zip) | 解压后在根目录运行 `node build.cjs`，生成离线网页版 |

使用软件无需登录或联网。Windows 启动器没有代码签名，它会把内嵌页面写到 `%LOCALAPPDATA%\SkywishStudio`，优先用本机的 Edge 或 Chrome 打开独立窗口。如果系统提示未知发布者，可以直接打开包里的 HTML 文件。

## 先送给「小满」一场烟花

点「打开工程」，选 Windows 包「样例」里的 [小满-跨年.skywish](小满-跨年.skywish)，再点「重播」。倒数结束后，江畔上空会出现粉色爱心烟花。把「小满」换成对方的名字，改一句祝福，再点一下夜空试试。

也可以从「跨年之夜」「心动一刻」「生日许愿」开始，搭配江畔、雪夜或自己的照片。**切换模板会替换当前文字、背景和效果。** 想保留这版，请先点「保存工程」，下次打开下载的 `.skywish` 文件就能接着改。

## 选一种方式送出去

- **竖屏视频**适合发短视频。默认导出 1080 × 1920、30 帧每秒、10 秒无声 MP4。浏览器不支持逐帧编码时会尝试实时录制，可能生成 WebM。请保持页面在前台，实时录制的帧率和时长会受设备性能影响。
- **互动贺卡**是独立的 HTML 文件。对方用浏览器打开就能重播、点按夜空放烟花。如果聊天应用限制打开网页文件，可以改发视频或图片。
- **高清海报**会自动选取烟花绽放的画面，保存为 1080 × 1920 的 PNG 图片。

手动点出的烟花只用于即时互动。导出视频和海报时会按设置重新绘制。照片只在本机处理，个人背景会随工程、贺卡和导出画面一起保存，请先确认可以分享。

[查看完整使用说明](使用说明.txt)

## 从源码构建

用 Node.js 18 或更高版本在项目根目录运行以下命令。无需安装 npm 依赖。

```sh
node build.cjs
```

用浏览器打开生成的 `outputs/焰语.html`。`index.html` 是构建模板，里面的样式、脚本和图片占位符由 [build.cjs](build.cjs) 填入。

如需 Windows 启动器，请在安装了 .NET Framework 4.x C# 编译器的 Windows 电脑上完成上一步，再用 PowerShell 运行以下命令。

```powershell
powershell.exe -NoProfile -File .\build.ps1
```

生成的 `outputs/焰语.exe` 已内嵌离线页面。修改前端后，重新执行两步构建即可更新启动器。

编辑界面与工程读写见 [editor.js](editor.js)，烟花和文字粒子见 [sky.js](sky.js)，预览与贺卡共用 [scene.js](scene.js)，视频编码与封装见 [movie.js](movie.js)。
