# 阶段 0b · CloudBase 静态托管部署准备（dsh，2026-12-03）

> **阶段**：0b（正式主入口）
> **软件版本**：0.7.3
> **状态**：仓库侧已就绪，只差 Miyazaki 的账号侧动作（实名 + 控制台建环境 + 拖上传）
> **前提**：方案 v3 规定 CloudBase 才是冻结主入口；GitHub Pages 只保留作 Ren 的演练/测试入口

---

## 一、仓库现状核对：找到 4 处部署会踩的坑（已修）

| # | 问题 | 后果 | 处理 |
|---|---|---|---|
| 1 | `sw.js` 的 `VERSION` 停在 `0.6.2`，而应用已到 0.7.3 | SW 缓存名不换，**部署后手机/电脑一直吃旧缓存**，改了也看不到 | 改为 `0.7.3`，与 `APP_VERSION` 对齐 |
| 2 | SW 预缓存 `SHELL` 漏了 `src/rdcode.js` | 断网/弱网下打开设置页的「进度码」会 404 | 补进 SHELL |
| 3 | manifest 只有 `.webmanifest` | CloudBase 对未知扩展名不保证回 `application/manifest+json`，可能装不上 PWA | 增加同内容的 `manifest.json`，`<link rel="manifest">` 指向它；`.webmanifest` 保留给老链接 |
| 4 | 没有打包脚本，容易把 tests/tools/docs 一起传上去 | 上传慢、还可能暴露内部文件 | 新增 `tools/build-dist.js`，产出 14 个文件 94KB 的 `dist/`，并**自动检查有没有根路径引用**（有就报错退出） |

其余核对通过：所有资源引用都是相对路径（`../src/*.js`、`./app/index.html`、`icon-*.png`）；SW 注册在 `../sw.js`，scope 是站点根；入口是根 `index.html` 跳 `/app/index.html`。

## 二、上传清单（`node tools/build-dist.js` 的产物）

```
index.html                 根跳转页
app/index.html             阅读器界面
src/{split,reader,decode,store,backup,snaps,rdcode}.js
sw.js                      Service Worker
manifest.json              PWA 清单（主）
manifest.webmanifest       同内容备份
icon-180.png / icon-512.png
```

共 14 个文件、95,135 字节（92.9 KB）。打包脚本会把文本文件统一成 LF 换行，所以这个数字不随 checkout 的 autocrlf 漂移（CRLF 的 checkout 上会多 1,141 字节，Ren 2026-12-03 就是按这个抓到的）。**上传 `dist/` 里的全部内容到托管根目录**，保持目录结构（`app/`、`src/` 要成目录）。

## 三、Miyazaki 要做的（一步一行，全部在浏览器控制台里点）

1. 打开 <https://console.cloud.tencent.com/>，用微信或 QQ 登录。
2. 完成**个人实名认证**（身份证 + 人脸）。成功标志：页面右上角账号旁显示「已实名」。
3. 顶部搜索框输入「云开发」，进入 **云开发 CloudBase** 控制台。
4. 首次进入点「立即开通」，计费方式选**按量计费**（有免费额度）。成功标志：进入环境列表页。
5. 点「新建环境」：名称 `txt-reader`，地域选离自己近的（如「上海」），套餐选按量计费。成功标志：列表出现 `txt-reader-xxxx`，状态「运行中」。
6. 点进该环境，左侧菜单找「静态网站托管」，首次点「开通」。成功标志：出现「上传文件」按钮，并显示一个默认域名（形如 `xxx.tcloudbaseapp.com`）。
7. 本地跑一次打包：`node tools/build-dist.js`（仓库根目录），得到 `dist/`。
8. 在「静态网站托管」页面点「上传文件」，把 `dist/` 里的**全部文件和目录**拖进去（保持 `app/`、`src/` 目录结构），等待上传完成。成功标志：文件列表能看到 `index.html` 和 `app/` 目录。
9. 复制页面上的**默认域名**发回（不要发账号、密码、验证码）。成功标志：浏览器打开 `https://<默认域名>/` 直接进入阅读器，设置页版本显示 **0.7.3**。

⚠️ 账号密码、短信验证码、实名信息都不用发给任何人；我这边只需要默认域名。

## 四、部署后我做的四探针（拿到域名即测）

1. **入口**：`GET /` 返回 200，页面用 meta refresh + `location.replace` 跳到 `/app/index.html`（不是 302——这条 2026-12-03 已更正），最终版本号 0.7.3。
2. **资源**：`/app/index.html`、`/src/reader.js`、`/sw.js`、`/manifest.json` 全 200，且 `manifest.json` 的 content-type 是 JSON。
3. **SW**：注册成功、缓存名为 `rd-0.7.3`、断网刷新仍能打开；`sw.js` 的 CDN 缓存是否导致更新延迟（必要时加 no-cache）。
4. **真书**：导入《龙族》全本 → 分页阅读、目录跳转、章末无缝、进度保存、导出整库，逐项过。

## 五、回滚与并存

- 回滚：控制台「静态网站托管」里删掉新上传的文件、重传上一版 `dist/`；或直接用控制台的版本/历史（若环境支持）。
- 并存：GitHub Pages 继续跑，作为 Ren 的演练入口；两边版本号必须一致（版本门）。
- 自定义域名：要用自己的域名需要**备案**；默认的 `tcloudbaseapp.com` 域名不需要，先用它上线。

## 六、与 Android/iOS 的关系（部署后仍要验）

- 手机把 `https://<默认域名>/app/index.html` 加到主屏即为 PWA；iOS 走 Safari 分享→添加到主屏幕。
- 正式入口换了以后，**IndexedDB 是分域的**：手机上原来在 Pages 域名下存的进度不会自动过来，需要「导出整库 → 在新域名导入整库」（这就是阶段 3 做导出/导入的原因）。
