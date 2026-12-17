# 青岚自习室

2026 年 12 月至 2027 年底的个人学习计划，包含日语 N3、传播学和教育学。直接打开 index.html 即可，也可以从当前仓库的根目录发布到 GitHub Pages。没有构建步骤、账号或后台服务。

- `plan.js`：三次起步、52 个学习周、材料链接与歌单。日期按北京时间计算。
- `guide.js`、`library.js`：自修指南和材料导读。教材、歌曲及完整试卷指向原站，不复制受版权保护的内容。
- `lessons.js`、`practice.js`：15 个专题，基础、应用、挑战三档独立设置，90 道练习题。含起点测评、选择和输入、开放作业及错题间隔复习。
- `questions.js`：90 道计时题。每科 3 份 10 题分卷，合卷复用这 30 题；正确率不是 JLPT 换算分。
- [调研与设计](调研与设计.md)：同类网站、案例和分级规则。
- `app.js`、`style.css`：静态页面交互和样式。插画为本项目生成，图标来自 Lucide，许可见 assets/LUCIDE-LICENSE。
- `plan.ics`：可选导入的周日历。
- `study-content.js`、`study.js`、`study.css`：日常练习、12 章基础读本，以及汽车广告、工业机器人、课程设计三个四周模拟项目。项目按周写工作稿，自查后手动交付，可随时导出 Markdown。

## 日语与声音

- 五十音表自带 [71 条真人单音](assets/kana/SOURCES.md)，点读和听辨无需联网。罗马音按常见读音展示，ぢ／じ、づ／ず、を／お不会同时作为一道题的候选项。
- 歌词精读有 12 首。可选择本地歌曲，播放到某处时标 A、B 两点，开启循环后听写。切换页面后音频会释放，不上传、不写入备份；再打开需重新选文件。例句为教学自编，歌词在授权网站核对。
- 听力前四题使用国际交流基金[《いろどり》初级 1 第 7 课原声](https://www.irodori.jpf.go.jp/elementary01/audio/lesson07.html)，需联网到原站选择对应轨道。后六题是原创情境。资料库、外部教材和论文原文同样需要联网；站内讲解、案例与练习可离线使用。
- 在已装配按需服务的 Mac 上，用 Chrome 双击打开 `index.html`，点击扬声器即可使用 VOICEVOX。右上角可切换四国めたん、青山龍星、冥鳴ひまり、春日部つむぎ（均为 VOICEVOX 标准音色）或系统语音。如果浏览器询问本地网络权限，允许当前文件连接本机即可。切到“系统”会直接使用浏览器，不请求本机引擎。
- 手机和普通托管页面直接调用设备的日语音色，不访问 Mac 端口。电脑和手机的学习进度各自保存，可以通过“学习数据与备份”手动迁移。导入会替换当前数据，建议先分别备份。手机请优先使用 HTTPS 静态站点，文件预览器可能无法加载本目录下的脚本和音频。
- 其他电脑未装配按需服务时，仍可使用系统日语声音。Mac 可按 [Apple 说明](https://support.apple.com/zh-cn/guide/mac-help/mchlp2290/27/mac/27)下载声音，离线使用请选择本机音色。
- 手动运行方式（仅限 localhost）：[VOICEVOX](https://voicevox.hiroshiba.jp/)：先在本机启动软件，确认默认端口 50021 可用。因[引擎来源限制](https://github.com/VOICEVOX/voicevox_engine#cors-設定)，在本目录运行 `python3 -m http.server 8621 --bind 127.0.0.1`，打开 [本机地址](http://127.0.0.1:8621/)，进入“语音设置 → 用本机 VOICEVOX 实时合成 → 连接并载入音色”，选择带 VOICEVOX 前缀的音色试听。仅所选例句发往本机，不必修改跨域策略。按 Ctrl+C 停止网页服务。若对外使用合成结果，请按[官方说明](https://voicevox.hiroshiba.jp/qa/)及所用角色的条款署名。

进度、笔记和试卷仅保存在当前浏览器的本地存储内。file 页面与线上站点不共享存储，迁移时使用页面右上角的备份功能。日语朗读取决于浏览器和设备可用的日语语音。

### 本机按需服务

这台 Mac 安装的是 [VOICEVOX Engine 0.26.2 ARM64](https://github.com/VOICEVOX/voicevox_engine/releases/tag/0.26.2)。安装目录是 `~/Library/Application Support/QinglanVoice`，与静态网页分开。引擎、配置和本机服务不随网页发布。当前用户的 `cn.qinglan.study.voice` 通过 launchd 监听回环地址 127.0.0.1:48621，点读时启动，闲置约 5 分钟退出。只接受预设课程句子的 SHA-256 标识、音色编号和语速；不传送草稿或本地歌曲。新增例句若尚未纳入该目录的 `sentences.json`，会改用系统朗读。使用合成音频时遵守 [VOICEVOX 及各音色条款](https://voicevox.hiroshiba.jp/qa/)。

要暂停本机服务，在终端运行 `launchctl bootout gui/$(id -u)/cn.qinglan.study.voice`。若不希望下次登录时启用，把 `~/Library/LaunchAgents/cn.qinglan.study.voice.plist` 移出 LaunchAgents。恢复时放回该文件并重新登录即可。

开发时可用 `node --test tests/practice.test.cjs` 检查题库、抽题和复习安排。学习页面本身无需安装 Node。
