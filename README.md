# 心情日记 · Mood Journal

一个用 **Node + Express + lowdb** 写的互动情绪日记：每天选一个心情表情、随手写两句，数据存在本地 JSON 数据库里。

## 对应作业要求

| 作业要求 | 实现位置 |
| --- | --- |
| Route 1：在 `/` 返回静态 HTML 页面 | `server.js` 的 `app.get('/')` → `public/index.html` |
| Route 2：客户端 `fetch()` 发 POST 到 `/new-data` | `public/app.js` 的 `form.addEventListener('submit')` |
| Route 2：服务端 `app.post()` 接收并存进 lowdb | `server.js` 的 `app.post('/new-data')` |
| Route 2：返回“已成功保存”的响应 | 返回 `201 { ok: true, message: 'Saved to the database.' }` |
| Route 3：客户端 `fetch()` 发 GET 到 `/data` | `public/app.js` 的 `loadEntries()` |
| Route 3：服务端 `app.get()` 从数据库取数据 | `server.js` 的 `app.get('/data')` |
| Route 3：把数据返回给客户端 | 返回 `{ ok, count, entries }`，前端渲染成时间线 |
| 用 lowdb 存储 | `JSONFilePreset('db.json', { moods: [] })`，数据落在 `db.json` |

## 文件结构

```
WK7/
├─ server.js           Express 服务器 + 三条路由 + lowdb 初始化
├─ db.json             lowdb 的数据库文件（初始为空）
├─ package.json        依赖与 start 脚本
└─ public/
   ├─ index.html       页面结构
   ├─ style.css        样式
   └─ app.js           前端逻辑（fetch POST / fetch GET / 渲染）
```

## 本地运行

1. 在这个文件夹里打开终端，安装依赖（只需一次）：

   ```bash
   npm install
   ```

2. 启动服务器：

   ```bash
   npm start
   ```

3. 浏览器打开 `http://localhost:3000`，选表情 → 写点字 → 点 “Log today”（页面文案是英文的，代码注释也是英文）。

> 如果 3000 端口被别的项目占着，用 `PORT=3100 npm start`（Windows PowerShell 先执行 `$env:PORT=3100`，再 `npm start`），然后访问 `http://localhost:3100`。

## 部署到 GitHub + Railway

**第一步：代码已经在 GitHub 上**

仓库地址：https://github.com/Hannah-yihan/WK7（main 分支已包含全部代码）。

以后改完代码想在 VSCode 里继续推送，先克隆一次：

```bash
git clone https://github.com/Hannah-yihan/WK7.git
```

**第二步：部署到 Railway**

1. 打开 [railway.app](https://railway.app)，用 GitHub 登录。
2. **New Project → Deploy from GitHub repo** → 选 `WK7`。
3. Railway 会自动识别 Node 项目（`npm install` + `npm start`），等构建完成后在 **Settings → Networking → Generate Domain** 生成公开链接。
4. 打开这个公开链接，再完整点一遍“选表情 → 提交 → 看列表”，确认线上也能存能读。
5. 把链接贴到课程 Notion 的 Weekly Homework 页面，注意截止时间。

## 几个提醒

- **数据存在 `db.json` 里**，本地测试时会积累测试记录。想清空就把 `db.json` 改回 `{"moods": []}`。
- Railway 的容器磁盘是临时的，**每次重新部署后数据会回到仓库里 `db.json` 的状态**，这属于正常现象，不影响作业评分（课程重点是 POST/GET 链路能跑通）。
- 所有用户输入在前端都用 `escapeHtml()` 转义后再插入页面，避免把 HTML 当内容渲染出来。
- `node_modules/` 已在 `.gitignore` 里，不会提交到仓库。
