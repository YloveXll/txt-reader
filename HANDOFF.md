# 交接单（新会话从这里开始读）

> 最后更新：2026-12-04 23:35，4b 自动同步进行中（客户端+云函数已就绪，等 API Key 与 HTTP 域名），应用版本 **0.7.4**
> 这份文件存在的唯一目的：让一个**没有任何上下文的新会话**在五分钟内接手本项目。

---

## 0. 一句话

只给一个人用的 TXT 小说阅读器（PWA），Windows Edge + iPhone 双端，目标是**阅读进度两端口自动接上**。
形态已按方案 v3.2 改为**分页翻页**（不是滚动）。桌面端已能：导入《龙族》全本、干净切章、分页阅读、调排版、按字记住位置、导出整库、生成/粘贴进度码、可安装 PWA。

**已经在公网跑起来了**：<https://ylovexll.github.io/txt-reader/>

## 1. 立刻能跑起来

| 项 | 值 |
|---|---|
| 仓库 | <https://github.com/YloveXll/txt-reader>（公开，`main`） |
| 工作副本 | `D:\projects\txt-reader` |
| **正式入口（CloudBase，主）** | <https://reader-d8g4lhd5a34aa64d3-1549656129.tcloudbaseapp.com> → 自动跳到 `/app/index.html`；环境 `reader-d8g4lhd5a34aa64d3` |
| 公网地址（GitHub Pages，演练入口） | <https://ylovexll.github.io/txt-reader/> → 自动跳到 `/app/index.html` |
| 本地服务 | `D:\dsh\node.exe tools/serve.js 8099` → <http://127.0.0.1:8099/>（8098 是另一个 origin，等于全新库） |
| 树 | `D:\dsh\node.exe`（v26.14.0） |
| SSH 私钥 | `D:\dsh\.ssh-keys\gh_txtreader`（22 端口不通，**必须走 443**） |
| 真书 | `C:\Users\hongyuan\Downloads\龙族全本（龙族Ⅰ-龙族Ⅳ+龙族前传）江南.txt`（6.39MB / 2,276,138 字） |

```powershell
cd D:\projects\txt-reader

# 六套测试，共 67 条，必须直接跑文件（见坑 4）
D:\dsh\node.exe tests/split.test.js      # 18
D:\dsh\node.exe tests/backup.test.js     # 9
D:\dsh\node.exe tests/snaps.test.js      # 8
D:\dsh\node.exe tests/rdcode.test.js     # 14
D:\dsh\node.exe tests/reader-map.test.js # 10
D:\dsh\node.exe tests/swipe.test.js      # 8

# 全书切章诊断（现在吃参数，别的机器也能跑）
D:\dsh\node.exe tools/diag-split.js "C:\Users\hongyuan\Downloads\龙族全本（龙族Ⅰ-龙族Ⅳ+龙族前传）江南.txt"

# 推送（22 端口不通，改成 443 走 ssh.github.com）
$env:GIT_SSH_COMMAND='ssh -p 443 -i D:/dsh/.ssh-keys/gh_txtreader -o UserKnownHostsFile=D:/dsh/.ssh-keys/known_hosts'
git push ssh://git@ssh.github.com:443/YloveXll/txt-reader.git main

# 部署到 CloudBase 正式入口（只用 CLI，别碰控制台上传——见坑 26）
# 首次要先 tcb login：终端给用户码，在已登录腾讯云的浏览器里填码授权
$env:USERPROFILE='D:\dsh\home'; $env:HOME='D:\dsh\home'; $env:npm_config_cache='D:\dsh\npm-cache'
D:\dsh\node.exe tools/build-dist.js
npx -y -p @cloudbase/cli@2 tcb hosting deploy D:\projects\txt-reader\dist / -e reader-d8g4lhd5a34aa64d3
# 部署后必做：15 个文件逐个 SHA256 比对 + 四探针（只认公网 URL，别信控制台表格）
```

## 2. 代码结构

```
index.html           仓库根，跳转页（Pages 短网址靠它）
app/index.html       阅读器界面（ES module，必须走 http/https，不能 file://）
src/split.js         切章：脏标题、目录页判据（runMax 断串）、卷名与标题归一化
src/reader.js        分页引擎：三章窗口连续排版（章末无缝）、偏移↔页、nextPage/prevPage、refit/setLayout
src/decode.js        编码判定：整本严格 utf-8 → 失败才 gb18030
src/store.js         IndexedDB：book / pos / cfg / snaps
src/backup.js        导出整库 / 导入整库（schema 校验，纯函数）
src/snaps.js         最近 5 条位置快照（去抖、上限、文案，纯函数）
src/sync.js          4b 同步：同步码(Crockford Base32)/HKDF+AES-GCM/冲突决策/去抖（纯函数）
src/rdcode.js        进度码编解码：crc32 / simhash32 / titleSeqRoot / anchorHash（纯函数）
manifest.webmanifest PWA 清单（start_url/scope 用相对路径）
sw.js                Service Worker（导航网络优先、静态缓存优先、清旧缓存；VERSION 必须跟 APP_VERSION 一起 bump）
icon-180.png / icon-512.png
tools/serve.js       本地静态服务器（含 .webmanifest MIME）
tools/diag-split.js  全书诊断（读 argv[2] / BOOK_PATH）
tools/perf/          首屏排版耗时测量台（server.js + index.html，见 docs/性能基线-大章首屏-2026-12-03.md）
cloudfunctions/sync/ 4b 云函数（云函数 V2 / Nodejs24.11）：HMAC roomId + 限速 + put/get
cloudbaserc.json     云函数部署配置（envId + functions[].memorySize，V2 只接受 1024/2048/3072/4096）
tools/build-dist.js  打包部署产物到 dist/（14 文件 92.9KB，统一 LF、自动查根路径引用）
tests/*.test.js      五套单测（node:test，59 条）
tests/*.selfcheck.html  真书自检页：pager（分页往返）/ window（章末无缝 13 项）/ backup（整库往返）/ pwa（manifest+SW）
dev/index.html       早期单文件原型，旧切章逻辑，仅参考
docs/                方案 v3、v3.1 落实、v3.2 落实、修复记录、4a 提案、章末无缝提案、评审存档
```

## 3. 当前进度

**已完成（都有测试或自检支撑）**

- **切章**：脏标题剥离、目录页判据（含 v3.2 的 runMax 断串）、卷名归一化、章号解析、标题归一化
- **阅读形态（v3.2 条1–4）**：分页翻页，宽屏双页（视口 ≥900px）/窄屏单页，全端无滚动；翻页入口统一为 `nextPage`/`prevPage`（点击三分区、方向键/空格/PageUp·Down、滚轮 260ms 节流、右键退页）
- **定位（v3.2 条2/条7）**：进度只存「章 idx + 章内偏移（UTF-16 码元，行首字）」；偏移↔页双向换算；改字号先取位置再改样式再 `refit(keep)`；`offsetGranularity:"char"`，旧档按 `"para"` 解释
- **阶段 3 全齐**：保存三保险（500ms 节流 + `visibilitychange` + `pagehide`）、最近 5 条位置快照 + 「回到上一个位置」、常亮 Wake Lock、`storage.persist()` 状态、**导出整库/导入整库**
- **阶段 4a 进度码**：`src/rdcode.js` + 设置页「复制/粘贴进度码」；格式见第 5 节
- **PWA**：manifest + SW + 图标 + 更新提示条（前台只提示，转后台才自动 reload）
- **公网部署**：GitHub Pages（Source = `main` / `(root)`，加 `.nojekyll` 关掉 Jekyll，根 `index.html` 做跳转）
- **章末无缝（方案 A）已落地**（0.7.0，Ren 2026-12-03 裁定）：三章窗口连续排版 + 读到尾巴前追加下一章（不重排已排好的列）+ 标题 2 行规则 + 全书完；详见 docs/章末无缝-落实-2026-12-03.md`n- 测试 **59 条全绿**（新增 reader-map 10 条）；整库真书体积 **6,718,184 字节 = 6.41MB**
- **首屏排版耗时基线**（2026-12-03，`tools/perf/`，详见 `docs/性能基线-大章首屏-2026-12-03.md`）：最长章 63,899 字首屏 **171–188ms**（冷、一次性），同章再排 14–17ms；三章窗口 11.8–13.4 万字一次排版 **32–53ms**；JS 堆 13.9MB；整本 fetch 13–34ms + decode 19–23ms + 切章 13–25ms

**进行中：4b 自动同步（目标 0.8.0）**

- 设计（Ren 2026-12-04 裁定，九条口径不许改）：一个云函数 + 一个集合；同步码 128 位 → Crockford Base32 26 字符；服务端只存 oomId = HMAC-SHA256(盐, code)；客户端 HKDF(code) + AES-GCM 后才上云；每设备一条；限速每 IP 10/min、单房间 30/min；不静默跳（>1 屏才提示）；冲突弹一次选择、默认高亮更远；换码迁移；设置页只同步位置不同步设置
- 已完成：云函数 cloudfunctions/sync（HMAC roomId / 限速 / put-get / hello，**已部署，CLI 实测三种 action 通过**）；src/sync.js（同步码、HKDF+AES-GCM、冲突决策、去抖，**20 条单测全绿**）；设置页「自动同步」区（生成/填写码、状态、上次同步时间）；上报/拉取接线（persist 去抖 3s 上报、开书与回前台拉取）；自定义提示/冲突弹窗（标出更远的一条）
- **卡在两处 Miyazaki 的账号动作**：① 函数配置开「API Key 设置」（下发 CLOUDBASE_APIKEY，V2 不自动下发，没有它只能内存兜底）；② 拿到 HTTP 访问域名填进 SYNC_ENDPOINT（或 localStorage['rd.sync.endpoint']）
- 版本仍 0.7.4（4b 未端到端打通前不升 0.8.0）
**未完成**

- **页码语义（方案 A）已落地**（0.7.1）：顶栏显示「本章 x/y 页」，`onPages(p, total)` 现在是章内页码，`reader.chapterPage` 可查；见 `docs/章末无缝-落实-2026-12-03.md` §五
- **触摸修复（0.7.4）**：手机端无法滑动翻页、中间 1/3 连点误开目录 → 加横向滑动翻页（阈值 40px / 横向主导 1.2 倍，判据在 `src/swipe.js`，单测 8 条）、点击分区改左右各半屏（中间不再开目录）、滑动后 500ms 吃掉 click、面板打开时不响应滑动；顺带把「章名晚一屏」统一到 `chapterPageInfo()` 单一来源。真机自测：点右/左半屏、点正中（不翻目录）、左滑/右滑、轻点不误判、竖划不误判，全部符合预期。
- **CloudBase 正式入口已上线**（2026-12-03 21:45）：
  - 域名 **https://reader-d8g4lhd5a34aa64d3-1549656129.tcloudbaseapp.com**（根路径跳 `/app/index.html`）；**2026-12-03 23:55 已用 tcb CLI 部署到 0.7.4**，15 文件全量哈希一致
  - 环境 `reader` / `reader-d8g4lhd5a34aa64d3`，上海，体验版，到期 2027-06-03
  - 上传方式：控制台「静态网站托管」逐文件传（体验版的「上传文件夹」是付费功能）；**校验一律以公网 URL 为准**，别看控制台表格（查过一次目录读错，白折腾半小时）
  - 四探针全过：入口 200+跳转+版本 0.7.3 / 资源 MIME 正确 / SW `rd-0.7.3` 且预缓存含 rdcode / 线上导入《龙族》全本渲染正常（117 章，序章 1–2/3）
  - 待办：手机把新域名加到主屏；旧 Pages 域名下的进度要用「导出整库→导入整库」迁过来（IndexedDB 按域分区）
- **真机验证**：iPhone 侧排版/触摸/PWA 安装/SW 更新策略都还没验（大章首屏耗时已在桌面 headless 测出基线，见 §3；iPhone 真机数字仍缺）
- 目录去重（《黑月之潮（上）》源文件收了两版，1–7 重号）列为后续

**已验证通过（Miyazaki 真窗口实测，2026-12-03）**

- 0.6.2 的三处修复：复制进度码有可见反馈、粘贴进度码可跳转、「回到上一个位置」生效、常亮失败有诊断文案 —— **全部确认没问题**
- 更早：分页翻页的四种输入（方向键/滚轮/点击分区/右键）、章末翻章、改字号后同页、窄窗裁剪修复 —— 均已实机确认

**修复包 v1（9 项）——已收尾（2026-12-05 / 0.9.5 / a0d3e02）**

- 9 项全部通过并部署真机验收（A1 kind 进 payload、A2 两行各归各+徽标跟位置、A3 模块名、A4 书名清洗、A5 提示行、B6 全站按下反馈、B7 目录当前章、B8 设置页四组+液态玻璃开关+应用内弹窗、第 9 项 adopt 单一 target）。
- 版本轨迹：0.9.2（v1 主体）→ 0.9.3（第 9 项 target + 落地校验 + 探针）→ 0.9.4（目录行/卷头 0.97 + 开关轻点拉伸）→ 0.9.5（恢复拖动弹簧，pulse 只给轻点）。
- 单测 115 条；正式入口 20 文件哈希全一致。
- 遗留：第 9 项根因未闭合（真机已成功），探针 `rd.sync.adoptLast` / `rd.sync.adoptRetry` 留线上；再复现时取这两个值定位。
**打磨一 同步进度弹窗 v3.7（手机端）——已结案（0.9.1 / 280c013 / 2026-12-05）**

- Ren 复核通过：`src/syncdlg.js` 的 `.dot.off`（#DD6A5F 静态、0.6/0.18）与本机行恒 on 已补齐；单测 101 条全绿。
- Pages 测试入口 0.9.1；**正式 CloudBase 入口已于 2026-12-05 13:32 部署到 0.9.1**（17 文件哈希全一致；SW 已更新 `src/syncdlg.js` 预缓存，老客户端需一次刷新/前台切换）。

**0.9.0 同步进度弹窗 v3.7（手机端）**

- 规格：Ren 2026-12-05 定稿《同步进度弹窗规格 v3.7》，数值全部照抄，不许自由发挥；§0 不动判定逻辑与触发时机。
- 实现：`src/syncdlg.js`（弹窗组件 + 纯函数）、`tests/syncdlg.test.js`（10 条单测）、`tests/sync-dialog.preview.html`（预览页，截图用）。
- 载荷扩展：加密 blob 里增加 `deviceName` 与 `lastSeen`（服务端与表结构未改，仍只见密文）；心跳 60s 一次复用 put 通道。
- 设置页新增「设备名称」模块（上限 20 字，对方设备上显示）。
- 本地验证：两设备同码 → 弹窗标题「Windows上的进度更新」、领先行带「最新」徽标、副文「在线 · 刚才读到这里」、主按钮「接着读第 2 章」；点主按钮跳到第 2 章 20/128 并弹玻璃 toast「书页已翻至第 2 章」；快划 60px 关闭、慢拖 60px 弹回；遮罩随拖线性变淡（60px 时 0.82 相对值）。
- 已知未做：电脑端弹窗（规格明确本轮不做，Miyazaki 之后自己设计）；真机帧率与手感（§10.6 由 Miyazaki 本人测）。

## 4. 关键数字基线（改规则前后必须对比）

```
候选标题 351 / 判为目录 229 / 成章 117 / 分部 7 / 脏标题 1
最长章 63,899   超过 2 万字 47   耗时 13ms
各部长章数：12 / 21 / 23 / 11 / 24 / 17 / 9（前传）
```

- 2026-12-03 变更：116→117、230→229。原因：目录串末尾的「尾声」把 `prevNum` 覆盖成 -1，正文重启到「第一章」断不了串，前传第一章「下午茶」6,303 字被并进目录页丢掉。判据改成跟「串内最大正章号 runMax」比较后修正。
- 「超 2 万字 47」与 Ren 的 EPUB 版 48 的差：只有「第二十一章 小丑」——我这边 19,778、他那版 20,176，正好跨在 2 万阈值两侧。其余 45 章一一对上（我方每章短约 2%，版本差异）。
- 整库文件体积 **6.41MB**（UTF-8 字节）。别再写成 2.25MB——那是 UTF-16 码元数，中文每字少算 2 字节。

## 5. 已定案的规则（Ren 裁定过，不许自行改）

- **进度码格式**：`RDR1-<v>-<chars>-<simhash8>-<titleSeqRoot8>-<chapterNum>-<chapterTitleHash8>-<offset>-<anchorHash8>-<deviceSeq>-<crc32>`
  - 字符集 `A-Z0-9-`，十进制明文，整码 <400 字符（实测 68）
  - **章号：`>=0` 写十进制、尾声/后记写 `E`、取不到写 `N`**（负数会撞 `-` 分隔符，这是硬规定）
  - `titleSeqRoot` = 各章 `normalizeTitle()` 用 `\u0001` 连接后 crc32；`chapterTitleHash` = 本章归一化标题 crc32
  - `anchorHash` = 光标前 40 字去空白标点后 crc32（**保留「去标点」，Ren 明确不改**）
  - `deviceSeq` = **导出时 +1**（对齐 v3.1 `lastAckedSeq` 语义，Ren 批准的偏差）
  - 校验失败一律明确报错，不静默错位；防倒退先比位置、默认取消
- **分页定位口径**：同一字**落在当页**即可，**不要求页首**，**不许**在锚点强制断页（Miyazaki 拍板）
- **双页断点 900px、栏间距 48px**（我定的，Ren 已报备接受）
- 零依赖无构建（ES module）、Node + node:test、2 万字只作渲染阈值、目录保留全部母章

## 6. 已知坑（每条都踩过）

1. 编码判定不能「截断前 64KB 试解」，会切在汉字中间误判 GBK；必须整本严格试解。
2. 目录页紧贴正文首章，只按「相邻无正文成串」会吃掉每部首章；加「正数章号回退即断串」。
3. 标题会被上句尾巴污染（「组长第十章」），要允许 1–4 字前缀剥离。
4. `node --test tests/` 在本机会 spawn EPERM，必须 `node tests/xxx.test.js` 直接跑。
5. ES module 不能 `file://` 打开，必须走 `tools/serve.js`。
6. `D:\dsh\txt-reader` 权限已损坏，**别碰**；项目在 `D:\projects\txt-reader`。
7. 探针与还原必须同一条线；`readOffset()` 返回 null 时**放弃保存**，不能写 0（否则重开跳章首）。
8. 探针 x 不能贴在文字左缘外侧（首行 2em 缩进会吸到上一行），取「段落左缘 + 46px」。
9. 分页坐标两套：`flow.getBoundingClientRect().left` 已被平移（可能为负），算列号要用 `originLeft()`；`caretRangeFromPoint` 只吃视口坐标。
10. 改字号必须先取位置再改样式（反过来漂 3.5 万字）。
11. `.panel`（设置/目录）的 `z-index` 高于 `#hint` 时，提示会被面板整个盖住——所有反馈都要同时写进面板里的 `#cfgmsg`。
12. Edge 的 `navigator.clipboard.writeText()` 可能既不 resolve 也不 reject，必须加超时（1.5s）+ `execCommand` 兜底。
13. `#stage` 的 `overflow:hidden` 只裁到 **padding 边**，内边距会露出上一页尾巴；要另加无内边距的 `#view` 作裁剪盒。
14. Wake Lock 失败多为页面无焦点或浏览器省电/效率模式；失败时要打出 `可见/焦点/安全上下文`。
15. bsk 守护进程**必须从沙箱外启动**：`bsk daemon start --foreground` 作为后台作业、且 **danger-full-access**，否则守护进程继承受限令牌、建不了命名管道（客户端会 `access denied` 或 `IPC read timed out`）。守护进程起来后客户端同样要在沙箱外跑。
16. 浏览器窗口在后台时 `document.hidden=true`，rAF 与滚动事件都不派发，测量会失真；必要时用 Win32 `SetForegroundWindow` 拉到前台。
17. 给 bsk 传含中文的 JS 会被 PowerShell 按 GBK 重编码，脚本一律纯 ASCII（中文用 `String.fromCodePoint`）。
18. 用 PowerShell 改写含中文的文件会让 UTF-8 变乱码（已酿过一次事故：`版本` → `鐗埰湰`）。**改文件用编辑器工具，或用 `[System.IO.File]::ReadAllText/WriteAllText` + UTF8 编码**。
19. 本机代理在 `127.0.0.1:7890`（FlClash）；系统代理被关掉时浏览器直连 github 会超时。SMTP 直连 Gmail 被墙（DNS 也投毒），发信用 DSH 邮件插件（Gmail 正常）或 QQ SMTP 587 走 STARTTLS。
20. **「跟着页走」的显示（章节名、页码）必须在翻页当帧用布局算**，不能等动画结束再 caret 取字反查：连续分栏下 `offsetAtPage()` 在动画未落定时会停在上一章，章名因此滞后（Ren 2026-12-03 点测：回翻到第 60 章最后一跨页，标题短暂仍显示第 61 章）。改法：用 `chapterPageInfo().ch`（当前页前面最近的那个章标题列）直接驱动标题，0.7.2 已修；自检第 10 项守着它。

21. **CloudBase 体验版的「上传文件夹」是付费功能**（按钮灰掉、提示升级套餐）；「上传文件」的隐藏 file input 可以绕过按钮直接塞文件，但**一次塞多个会把上传队列卡死在 0%**，只能一个文件一次（`DOM.setFileInputFiles` 单文件 → 触发 change）。
22. **部署校验一律以公网 URL 为准，不要看控制台文件表格**：表格显示的目录可能与实际上传前缀不同步（我读错过一次，白耗半小时）。每传一个就 `curl` 一次目标 URL，比表格可靠。
23. **章名与页码必须同源**：`chapterPageInfo()` 是唯一来源（0.7.4 起 caret 只用于取字偏移，不再反查章号）。历史坑：两条路径在「新章标题落在跨页右页」时给出不同答案，表现为页码已重置、章名晚一屏（Ren 2026-12-03 观察项，0.7.4 已修）。

## 7. 协作规则与通道

- 角色：**Ren** 出方案/数据结构/验收；**dsh** 实现与实测；**Miyazaki** 拍板 + 真机。
- 每份报告三样：**提交号 + 方案版本 + 变更摘要**；数字变动必须交代出处（Ren 会复算）。
- **固定条款**：收到 Ren 的裁定/通知 → 先回「是否认同」；认同就立刻开工；不认同就**立刻停手**、发邮件说明不认同哪条与原因，等 Miyazaki 裁决；不许一味接受、不许「先干再说」。

### 补记坑（24–31，按时间顺序）

24. **触摸手势判据只在 touchend 算一次**：早期在 touchmove 里预置「已用」标记，会把 touchend 的翻页整个吃掉（自测表现为滑动完全不翻页）。一次手势天然只有一次 touchend，不需要额外加锁。
25. **移动端点击分区不能留中间区**：手机上中间 1/3 太大、连点第二下就跳目录；0.7.4 改左右各半屏，目录只走按钮。滑动判据（最小 40px、横向主导 1.2 倍）在 `src/swipe.js` 里可调。
26. **CloudBase 静态托管部署必须用官方 CLI**：体验版「上传文件夹」付费、「上传文件」也可能被判付费，且程序化点击进不去子目录（SPA 内部路由）。做法：`npx -y -p @cloudbase/cli@3 tcb hosting deploy <dist> / -e <envId>`；跑之前把 `USERPROFILE`/`HOME`/`TEMP`/`TMP`/`npm_config_cache` 都指到可写目录（否则 EPERM）。首次 `tcb login`（终端给用户码，在已登录腾讯云的浏览器里填码授权）。
27. **云函数 V2 环境必须用 `@cloudbase/cli@3`（3.9.x）**：v2 CLI（2.12.x）只面向云函数 V1（SCF），对 V2 环境一律报 `ResourceNotFound.Namespace`——不是环境没开。v3 才有 `fn`/`db`/`routes` 等适配 V2 的子命令。
32. **写样式别只写「在线」态**：0.9.0 的呼吸灯只写了 `.dot.on` 规则，`.dot.off` 一行没有、`#DD6A5F` 全仓 0 次，结果离线灯完全不可见；同时本机行复用了对方的 `online` 变量，对方离线时本机行会跟着变红。教训：**成对状态必须成对写规则**，并且用单测把颜色/透明度数值钉住（`tests/syncdlg.test.js` 现有 3 条断言样式文本里有 `.dot.off` 与具体色值）。
33. **报告口径必须对着代码核一遍再发**：0.9.0 的完成报告里写了「离线 animation:none、opacity .6/.18、色 #DD6A5F」，但代码里根本没有这段——Ren 拿代码一对就抓到了。规矩：**凡是报告里出现的行为描述，发信前用 grep/实测验证一次**，不许凭实现意图写结论。
28. **部署云函数前的环境变量**：`USERPROFILE`/`HOME`、`TEMP`/`TMP`、`npm_config_cache` 全部指到可写目录，否则打包时报 `.cloudbase_temp_*` EPERM。V2 的 `memorySize` 只接受 1024/2048/3072/4096（1024 最小档）；`--httpFn` 会要求 `scf_bootstrap`（Web 函数形态），普通 HTTP 用 `routes` 或事件调用。
29. **云函数 V2 环境的数据库是 PostgreSQL**：`app.database()`（文档型）会报 `This environment has no document database instance`，必须用 `app.rdb()`。建表：`tcb api tcb ExecutePGSql`（body 里 `{EnvId, Sql}`）；**DSH 里 PowerShell 会吞 JSON 引号**，改用 `node tools/runcli.js args.json`（node 直接 spawn `npx-cli.js`，避开 `.cmd` 的 EINVAL）。写入用 `rdb().from("progress").upsert(row,{onConflict:"id"})`，行里**不能带 `_id`**；查询 `select("*").eq("room_id", ...)`。
30. **网关系统域名不能从 CLI 加路由**：`tcb routes add` 报 `is a system internal domain, manual creation or modification is not supported`，只能在控制台加。
31. **跨域白名单已验证覆盖 `…tcloudbaseapp.com`**：从 CloudBase 静态托管域名调网关 `/sync`，预检 204 + ACAO、POST 200。只有 GitHub Pages（`ylovexll.github.io`）不在白名单，属已知限制（Ren 认可）。所以「同源 `/app` 路由」不是必需的，`SYNC_ENDPOINT` 用「网关域名走相对 `/sync`、托管域名走绝对地址」的分支即可。
- 邮件：
  - 发给 Ren：`muse-for-miyazaki@muse.ai`（**直接发这里，不要回 QQ**）。DSH 邮件插件（Gmail 账号）已验证可发。
  - 备用：QQ `2232865878@qq.com` 走 `smtp.qq.com:587 + STARTTLS`（Ren 的方案包有时经 QQ 转来，正文有 `DSH-Key` 头）
- 定时任务：曾建过「每 15 分钟全量扫描未读并按固定条款处理」（id `schedule-0e316540-…`），**当前是 paused**；要恢复用 `schedule_edit` 把 `active` 设回 true。

## 8. 下一步（按优先级）

1. **等 Ren 复验 0.7.1（页码语义方案 A）**：章末无缝 0.7.0 已被 Ren 判定通过（8 条验收全过、无错误编号）；0.7.1 只加了「本章 x/y 页」，等复验。给错误编号就按编号修。
2. **真机剩余项**：iPhone 侧（排版/触摸翻页/PWA 安装/离线/SW 更新）+ 章末无缝的真机观感（跨章翻页有没有跳、标题有没有孤行）。大章首屏耗时已有桌面 headless 基线（§3、`docs/性能基线-大章首屏-2026-12-03.md`），iPhone 真机数字待补。桌面 Edge 真窗口那批（分页输入、改字号、进度码、回到上一个位置、常亮诊断）已验完。
3. **0b CloudBase**：Miyazaki 实名后建环境部署，四探针，部署当天把日期回传 Ren 设续期提醒。
4. 目录去重（《黑月之潮（上）》两版重复）。

## 9. 新会话开场白（复制这句）

> 读 `D:\projects\txt-reader\HANDOFF.md`，按里面的「下一步」继续。项目是 TXT 阅读器，Ren 出方案、你实现、我拍板。规矩照第 7 节：认同就开工、不认同就停手发信等裁决。
