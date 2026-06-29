# 准大学生第一台电脑落地指南 · 动态演示播放器

这是一个用于自媒体口播视频的 HTML 动态演示项目。
它不是普通网页，也不是传统 PPT，而是一个围绕“准大学生第一台电脑落地指南”制作的动态演示播放器。

这个项目的意义：

1. 把一个视频选题从想法落成可播放作品；
2. 用 HTML / CSS / JS 替代传统 PPT 做口播配套画面；
3. 通过音频时间轴驱动画面、字幕和案例卡；
4. 形成一个可复用的知识视频演示制作流程；
5. 作为后续自媒体内容生产和可验证作品积累的起点。

## 项目简介

这是一个用于口播视频配合的本地 HTML 动态演示项目。
它不是普通网页，也不是传统 PPT，而是一个跟随音频时间轴自动播放的动态演示系统。

当前主题是“准大学生第一台电脑落地指南：选购不是参数竞赛”。项目将口播内容拆成多个 Scene，通过本地音频时间驱动画面推进、字幕显示和 Case Card 弹出，适合录屏后进入剪映 / Premiere 做最终视频。

## 为什么做这个项目

这个项目来自一个真实的视频创作需求：
我想做一期面向准大学生的“第一台电脑落地指南”，但普通 PPT 太静态，剪映里手动堆动画又难维护，所以尝试用 HTML 构建一个可以跟随口播自动播放的动态演示系统。

它解决的问题不是单纯“做一个网页”，而是：

* 让口播内容有结构化画面配合；
* 让案例解释时有弹窗承接；
* 让字幕、音频、动画能够按时间轴同步；
* 让视频制作从一次性手工剪辑，变成可复用的工程化流程。

## 项目亮点

* 音频时间轴驱动演示画面；
* 自动字幕同步；
* 多 Scene 动态切换；
* Case Card 案例弹窗；
* 支持手动调试和自动播放；
* 支持快进、快退、字幕偏移校准；
* 本地服务器一键启动；
* 适合录屏后导入剪映 / Premiere 做最终视频；
* 可扩展为其他知识类口播视频模板。

## 核心功能

* 16:9 横版动态演示画面；
* 音频时间轴自动驱动画面；
* 字幕同步显示；
* 案例卡弹出；
* 支持手动调试；
* 支持快进 / 快退；
* 支持本地服务器运行；
* 可用于录屏、剪辑、教学演示和视频制作。

## 适用场景

* 口播视频配套画面；
* 知识类视频动态演示；
* 电脑入门指南；
* 本地 HTML 动画项目；
* 后续扩展为自动渲染视频。

## 快速启动

Windows 用户双击：

```text
run_preview.bat
```

它会自动启动本地服务器，并打开浏览器：

```text
http://localhost:5173/index.html
```

不要直接双击 `index.html`。
原因是 `file://` 环境下浏览器可能无法加载 JSON、音频和时间轴数据。

## GitHub Pages 在线演示

如果仓库已开启 GitHub Pages，可以直接打开 Pages 链接查看演示。

由于浏览器通常会限制自动播放音频，在线演示打开后可能需要先点击页面或按 `A` / `Space` 才能开始播放声音。页面资源都使用相对路径，适合部署在 GitHub Pages 的仓库根目录。

## 快捷键

* `A`：自动播放模式；
* `Space` / `K`：播放 / 暂停；
* `J`：后退 20 秒；
* `L`：前进 20 秒；
* `←` / `→`：自动模式下前后 5 秒，手动模式下切换 step；
* `[` / `]`：字幕偏移校准；
* `T`：显示 / 隐藏调试信息；
* `R`：重播。

## 项目结构

```text
laptop-demo/
├── index.html
├── README.md
├── LICENSE
├── .gitignore
├── run_preview.bat
├── serve_with_range.py
├── data/
│   ├── subtitles.json
│   ├── visualTimeline.json
│   ├── corrected_transcript.txt
│   └── original_subtitles.srt
├── assets/
│   ├── audio/
│   ├── images/
│   └── videos/
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── scenes.js
│   ├── timeline.js
│   ├── subtitles.js
│   ├── player.js
│   ├── animation.js
│   └── debug.js
└── tools/
    ├── build_subtitles.py
    └── validate_project.py
```

目录用途：

* `assets/`：音频、图片、视频素材；
* `data/`：字幕和画面时间轴数据；
* `css/`：样式文件；
* `js/`：播放器、时间轴、动画、字幕逻辑；
* `tools/`：数据生成和校验脚本；
* `exports/`：导出视频或录屏文件，不建议提交到 GitHub。

## 数据说明

* `data/subtitles.json`：最终字幕数据；
* `data/visualTimeline.json`：画面时间轴；
* `data/corrected_transcript.txt`：校对后的口播文本；
* `data/original_subtitles.srt`：旧字幕时间参考，用于重新生成字幕草稿；
* `js/scenes.js`：场景和案例卡配置；
* `assets/audio/voice.mp3` / `voice.m4a`：口播音频，当前项目允许公开。

## 工具脚本

检查项目结构、时间轴和字幕数据：

```text
python tools\validate_project.py
```

从校对稿和旧 SRT 重新生成字幕草稿：

```text
python tools\build_subtitles.py
```

注意：`build_subtitles.py` 会覆盖 `data/subtitles.json`。如果字幕已经人工校对过，不要随手运行它。

## 注意事项

1. 请通过本地服务器运行；
2. 不建议直接双击 `index.html`；
3. 如果音频无法播放，检查浏览器权限或下载器拦截；
4. 如果字幕不同步，可使用字幕偏移调节；
5. 公开仓库中包含口播音频，别人可以下载音频文件；
6. GitHub Pages 在线演示可能需要用户点击后才允许播放音频。

## 后续计划

* 支持更多主题模板；
* 支持媒体案例卡；
* 支持自动导出视频；
* 支持 GitHub Pages 展示版；
* 支持更完整的字幕对齐工具。

## License

MIT License
