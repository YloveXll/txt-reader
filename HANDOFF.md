# 交接单（新会话从这里开始读）

> 最后更新：2026-12-03，提交见 `git log -1`
> 这份文件存在的唯一目的：让一个**没有任何上下文的新会话**在五分钟内接手本项目。

---

## 0. 一句话

只给一个人用的 TXT 小说阅读器（PWA），Windows Edge + iPhone 双端，目标是**阅读进度两端口自动接上**。现在能做到：桌面端导入《龙族》全本、干净切章、按块渲染、调排版、记住位置（精度到字、重开不漂）。还没做：双端同步、PWA 安装、真机验证。

## 1. 立刻能跑起来

| 项 | 值 |
|---|---|
| 仓库 | https://github.com/YloveXll/txt-reader （公开，main） |
| 工作副本 | `D:\projects\txt-reader`（**就是这里**，已 clone 好，可直接开工） |
| 旧工作区 | `D:\dsh\txt-reader` —— **已损坏，别碰**（见第 5 节第 6 条） |
| SSH 私钥 | `D:\dsh\.ssh-keys\gh_txtreader`；known_hosts 在同目录 |
| Node | `D:\dsh\node.exe`（v26.14.0），npm 同目录 |
| 真书 | `C:\Users\hongyuan\Downloads\龙族全本（龙族Ⅰ-龙族Ⅳ+龙族前传）江南.txt`（6.39MB / 235 万字 / UTF-8） |

```powershell
# 跑测试（必须直接跑文件，见坑 4）
D:\dsh\node.exe tests/split.test.js        # 期望 17 条全绿

# 起本地服务并打开 http://127.0.0.1:8099/
D:\dsh\node.exe tools/serve.js 8099

# 全书切章诊断
D:\dsh\node.exe tools/diag-split.js
```

## 2. 代码结构

```
app/index.html      阅读器界面（ES module，必须走 http，不能 file://）
src/split.js        切章：脏标题、目录页判据、卷名归一化、标题归一化
src/reader.js       按块渲染 + 字符锚定定位（探针/还原同一条线，精度到字）
src/decode.js       编码判定：整本严格 utf-8 → 失败才 gb18030
src/store.js        IndexedDB 存书与进度
tools/serve.js      本地静态服务器
tools/diag-split.js 全书诊断
tests/split.test.js 17 条用例
dev/index.html      早期单文件原型，用旧切章逻辑，仅作参考
docs/               方案 v3、v3.1 落实情况、评审存档、修订清单、修复记录
```

## 3. 当前进度

**已完成**
- 切章（脏标题 / 目录页 / 卷名归一化 / 章号解析 / 标题归一化），断串判据按 v3.2 用「串内最大正章号」
- **阅读形态：分页翻页**（v3.2 条1–4）：宽屏双页（≥900px）、窄屏单页，全端无滚动；翻页入口只有 `nextPage`/`prevPage`（点击三分区、方向键/空格/PageUp·Down、滚轮、右键退页）
- 逐字定位：分页下的「偏移 → 页」与「页首字 → 偏移」双向换算；改字号/行距/窗口尺寸按字符回位
- 目录按部折叠、字号/行距/字体/三主题、进度本地记忆（`offsetGranularity: "char"`，码元）
- 编码判定、IndexedDB 存书与进度、本地服务器
- **阶段 3 全齐**：保存三保险（500ms 节流 + `visibilitychange`/`pagehide`）、**最近 5 条位置快照 +「回到上一个位置」**（规则在 `src/snaps.js`，可测）、**常亮 Wake Lock**（手势开、切回前台自动重获、失败静默降级）、**`storage.persist()` 状态显示**、**导出整库 / 导入整库**（`src/backup.js`，一文件含书+进度+设置+schema，导入先判 schema）
- **阶段 4a 进度码**：`src/rdcode.js`（纯函数）+ 设置页「复制/粘贴进度码」；格式 `RDR1-1-chars-simhash-titleSeqRoot-chapterNum-titleHash-offset-anchorHash-seq-crc32`；
  章号 >=0 十进制、**尾声/后记写 `E`、取不到写 `N`**（负数会撞 `-` 分隔符，Ren 裁定的硬规定）；整码实测 **68 字符**；防倒退默认取消
  `deviceSeq` 口径（Ren 已批准为合规偏差）：**导出时 +1**，不是每次保存 +1——这正好对齐 v3.1 里 `lastAckedSeq`「上次导出时的序号」语义；
  防倒退比的是**位置**不是 seq，不受影响
- **PWA**：`manifest.webmanifest`（相对 `start_url`/`scope`）+ `sw.js`（导航网络优先、静态缓存优先）、图标、更新提示条（G14：前台只提示）
- **整库文件体积（真书 117 章 / 2,276,138 字）= 6,718,184 字节 = 6.41MB**（UTF-8 字节，`Buffer.byteLength` 实测）。
  早前报告里写的 2.25MB 是**错的**：那是 `JSON 字符串 length / 1048576`，量的是 UTF-16 码元数，中文每字少算 2 字节。
  自检页已改成 `TextEncoder` 字节数，并保留 `jsonMBByCodeUnit` 一栏当反面参照。
- 测试 **49 条**全绿（split 18 + backup 9 + snaps 8 + rdcode 14）；自检页：`tests/pager.selfcheck.html`（分页往返）、`tests/backup.selfcheck.html`（整库往返）、`tests/pwa.selfcheck.html`（manifest/SW）

**未完成**
- 章末无缝拼接（方案里没定义，Ren 要求先出提案，未批）
- 真机验证（等 CloudBase 部署）；真机首屏排版耗时待回传；PWA 安装与离线、SW 更新策略待真机验

## 4. 切章基线数字（改任何规则前后都要对比这组）

```
候选标题 351 / 判为目录 229 / 成章 117 / 分部 7 / 脏标题 1
最长章 63,899   超过 2 万字 47   耗时 13ms
```

> 2026-12-03 变更：116 → 117、230 → 229。原因：目录串末尾的「尾声」(num=-1) 会把 `prevNum` 覆盖成 -1，
> 正文重启到「第一章」时断串条件不成立，前传第一章（下午茶，6,303 字）被并进目录串丢掉。
> 判据改为与「串内已出现过的最大正章号 runMax」比较后修正。Ren 已在云端独立复跑确认，见
> `docs/v3.2-落实-2026-12-03.md`、`docs/修复-重开位置偏移-2026-12-03.md`。

已知内容事实（不是切章错误）：源文件把《黑月之潮（上）》收了两版（`24175 龙族Ⅲ·黑月之潮（上）` 与
`26703 正传：黑月之潮（上）`），所以该部 23 章里有 1–7 重号。将来做目录去重时拿它当样本。

## 5. 已知坑（每条都踩过，别再踩）

1. **编码判定不能用「截断前 64KB + fatal 试解」**：64KB 边界会切在三字节汉字中间，必然误判成 GBK，整本乱码。必须整本严格试解。
2. **目录页紧贴着正文首章**，只按「相邻标题行无正文就成串」会把每部首章一起吃掉。加判据：**正数章号回退即断串**（目录递增，正文重新从 1 数）。
3. **标题会被上一句尾巴污染**（真书里是「组长第十章」），正则匹配不到，导致整章并入上一章、造出 8.8 万字的假巨章。修法：允许 1–4 字前缀（不含标点/数字/字母），剥离后按标题处理。
4. **`node --test tests/` 在本机会 spawn EPERM**（沙箱不许开管道），必须 `node tests/split.test.js` 直接跑。
5. **ES module 不能用 file:// 打开**，浏览器会拦跨源，必须走 `tools/serve.js`。
6. **`D:\dsh\txt-reader` 的文件权限已损坏**：文件只给上一个会话的 AppContainer 身份写权限，当前身份（含 danger-full-access）都写不进、删不掉。ACL 修复脚本只修目录不修文件，解决不了。**新会话直接用 `D:\projects\txt-reader`**。
7. **`D:\dsh` 现在是邮件专用工作区**（见 AGENTS.md），本项目在 `D:\projects\`。
8. 修改已有文件、git push 需要 `danger-full-access`。
9. **读写位置的探针与还原必须同一条线**：探针取点若落在段间距/尾部按钮/正文容器内边距上，`closest('[data-o]')` 为 null；此时**绝不能把位置存成 0**，否则下次重开直接跳章首。`readOffset()` 返回 null 时 `persist()` 必须放弃本次保存。
10. **探针的 x 不能贴在段落文字左缘外侧**：首行有 2em 缩进，光标会歧义地吸到上一行末尾，每重开一次往前漂一行。取 `段落左缘 + 46px`（文字内部）。
11. **自动化真机验证要先把浏览器窗口拉到前台**：标签页 `document.hidden === true` 时浏览器不派发 `requestAnimationFrame` 与 scroll 事件，所有"重开恢复"测量都会得出假的「回章首」结论。
12. **通过 PowerShell 给 bsk 传含中文的 JS 会被按 GBK 重编码**，脚本直接语法错。注入脚本一律写成纯 ASCII（用 `String.fromCodePoint` 造中文）。
13. **分页的坐标有两套**：`flow.getBoundingClientRect().left` 是**已平移**的（可能为负），算「第几列」必须用 `originLeft()`（= 当前 rect.left + 平移量）；而 `caretRangeFromPoint` 只吃**视口坐标**（= originLeft + 屏内列号 × 列步长）。混用会静默返回 0 或错一页。
14. **改字号必须先取位置再改样式**：先改 CSS 变量再 `position()`，拿到的是新排版下标、旧页号算出的偏移，实测漂 3.5 万字。
15. **bsk 守护进程在本机的沙箱 Job 里起不来**（`Job Object does not allow breakaway`），分页自检改用无头 Edge + `--dump-dom`（`tests/pager.selfcheck.html?ch=N`，结果写在 `document.title` 的 `SELFCHECK {...}` 里）。注意 `--dump-dom` 会在页面跑完前就转储，必须靠 `--virtual-time-budget` 给足时间，且每次换一个 `--user-data-dir`，否则实例互相顶掉。

## 6. 协作规则（三方）

- **Ren**：出方案、数据结构、验收清单；不碰本机。**dsh**：实现、调试、回传实测。**Miyazaki**：拍板 + 真机。
- 每份报告必须三样：**提交号 + 方案版本 + 变更摘要**。
- **数字变动必须交代原因**；Ren 会重算核验。写结论前先打印中间量。
- 方案文档：`docs/方案v3.md`；修订与落实情况：`docs/v3.1落实情况-2026-12-02.md`、`docs/更正-超长章不是合并造成的-2026-12-02.md`、`docs/修复-重开位置偏移-2026-12-03.md`（含两条待 Ren 追认）。
- 已定案：零依赖无构建（ES module）、Node + node:test、目录保持全部母章、2 万字只作渲染阈值、进度码字段十进制明文 + `-` 分隔 + crc32 8 位大写。

## 7. 下一步（按优先级）

1. **真机/真窗口验分页**：`node tools/serve.js 8099` → 桌面 Edge 开 http://127.0.0.1:8099/ ，验双页、翻页四种输入、改字号不跳；iPhone 侧等 0b 部署。
2. **等 Ren 复核 v3.2 落实报告**（`docs/v3.2-落实-2026-12-03.md` 第七节三条待确认：双页断点 900px、改字号容差、方案文档码点表述）。
3. **章末无缝**：需要全局字符偏移，属定位模型改动，先提 Ren 批。
4. **阶段 3 导出整库**（origin 迁移唯一通道）+ **阶段 4a 进度码**（书指纹与数字编码方式待 Ren 给）。
5. **阶段 0b 真机**：CloudBase 部署（需用户实名认证），四探针；部署当天回传日期给 Ren 设续期提醒。
6. 目录去重（黑月之潮（上）两版重复）列为后续，Ren 已记为已知事实。

## 8. 新会话开场白（复制这句）

> 读 `D:\projects\txt-reader\HANDOFF.md`，按里面的"下一步"继续。项目是 TXT 阅读器，Ren 出方案、你实现、我拍板。
