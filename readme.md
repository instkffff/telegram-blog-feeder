# telegram-blog-feeder 代码库 Wiki

一个轻量级的「博客 → Telegram」自动推送工具：定期抓取指定站点（`b.cornradio.org`）的归档页，解析新文章，存入 SQLite 数据库，再通过 Telegram Bot 推送到指定频道，已推送文章不会重复发送。

- 语言：JavaScript（ESM，Node.js）
- 数据库：SQLite（`better-sqlite3`）
- 抓取：`crawler`
- 推送：`telegraf`（Telegram Bot API）
- 配置：`dotenv`（读取 `config.env`）

---

## 1. 目录结构

``` txt
telegram-blog-feeder/
├── kasusa.js            # 入口：启动 Bot、定时任务编排
├── config.env           # 运行配置（BOT_TOKEN / CHANNEL_ID，勿提交）
├── articleList.db       # SQLite 数据文件（自动生成/已存在）
├── lib/
│   ├── fetch.js         # 抓取归档页，解析并入库新文章
│   ├── send.js          # 读取待发送文章列表
│   └── url.js           # URL 拼接工具
├── sqlite/
│   ├── db.js            # 数据库连接与初始化
│   ├── init.js          # 建表脚本（legacy）
│   ├── insert.js        # 插入/标记已发送
│   └── read.js          # 查询文章与 ID 列表
├── tool/
│   └── defaultArticleList.js  # 一次性全量抓取（初始化/补录）
└── package.json
```

---

## 2. 数据模型

数据库 `articleList.db`，表 `articleList`：

| 字段   | 类型    | 说明                     |
| ------ | ------- | ------------------------ |
| `ID`   | INTEGER | 主键，自增               |
| `TIME` | TEXT    | 文章发布时间（页面文本） |
| `TITLE`| TEXT    | 文章标题                 |
| `URL`  | TEXT    | 文章相对/绝对链接        |
| `SEND` | INTEGER | 是否已推送：`0` 未发 / `1` 已发 |

> 注意：`sqlite/init.js` 中建表语句使用的是 `id`（小写），而 `insert.js` / `read.js` 使用的是 `ID`（大写）。SQLite 列名不区分大小写，因此实际可正常工作；但建议统一为 `ID`。

---

## 3. 运行流程

``` txt
kasusa.js
  ├─ dotenv 读取 config.env
  ├─ new Telegraf(BOT_TOKEN)          # 创建 Bot 实例
  ├─ sendArticle(sendList())          # 立即推送一次待发送文章
  ├─ setInterval(fetch, 3600000)      # 每小时抓取新文章
  └─ setInterval(sendArticle, 3600000)# 每小时推送一次待发送文章
```

1. **抓取**：`lib/fetch.js` 访问 `https://b.cornradio.org/archives/`，解析 `article a` 链接数量，与数据库已有文章数比较；若有新增，按倒序解析新文章并 `insert`（`SEND = 0`）。
2. **推送**：`lib/send.js` 取出 `SEND = 0` 的文章，逐条调用 Telegram `sendMessage`（Markdown 格式），成功后 `setSend(id)` 标记为 `1`；每条间隔 5 秒（避免触发 Telegram 限流）。
3. **循环**：两个独立的 1 小时定时器，分别负责抓取与推送。

---

## 4. 模块详解

### 4.1 入口 [kasusa.js](kasusа.js)

- 依赖 `lib/fetch.js` 的 `fetch`、`lib/send.js` 的 `sendList`、`sqlite/insert.js` 的 `setSend`、`lib/url.js` 的 `getTelegramUrl`。
- `markdown(TITLE, URL, TIME)`：生成 Telegram Markdown 消息（标题、时间、分隔线、文章链接）。
- `sendArticle(unsend)`：遍历待发送文章，逐条发送；成功则标记 `SEND = 1`，失败仅记录日志（不标记，下次重试）；每条后 `await` 5 秒。
- 两个 `setInterval` 均为 3600000 ms（1 小时）。

### 4.2 抓取 [lib/fetch.js](lib/fetch.js)

- 使用 `Crawler` 抓取 `archivesUrl`（`maxConnections: 10`）。
- 回调中：
  - `Length = $("article a").length`：页面文章链接总数；
  - `IDCount = getIDList().length`：数据库已存文章数；
  - 若 `Length > IDCount`，调用 `fetchArticles($, Length - IDCount)` 解析新增；
  - 否则打印 `No new articles`。
- `fetchArticles` 从末尾向前解析 `length` 条链接，提取 `href`、标题、时间，调用 `insert`。

> 解析依赖页面 DOM 结构：`article a` → `children[0]`（含标题与时间两个子节点）。若站点结构变化，解析会失败，需同步调整选择器。

### 4.3 发送 [lib/send.js](lib/send.js)

- `sendList()`：调用 `getIDList('unsend')` 获取 `SEND = 0` 的 ID 列表，再逐条 `getArticle(ID)` 组装返回。

### 4.4 URL 工具 [lib/url.js](lib/url.js)

- `getTelegramUrl(url)`：将相对 URL 拼接为 `https://b.cornradio.org/` + `url`。

### 4.5 数据库层

- [sqlite/db.js](sqlite/db.js)：`better-sqlite3` 连接 `../articleList.db`，启用 WAL 与 `synchronous = NORMAL`。
- [sqlite/insert.js](sqlite/insert.js)：
  - `insert(article)`：插入 `TIME, TITLE, URL, SEND`，返回 `lastInsertRowid`；
  - `setSend(id)`：将 `SEND` 更新为 `1`（注意：SQL 语句使用小写 `id`，与列名 `ID` 兼容）。
- [sqlite/read.js](sqlite/read.js)：
  - `getIDList(type='all')`：`all` / `send`（`SEND = 1`）/ `unsend`（`SEND = 0`），按 `ID` 升序；
  - `getArticle(ID)`：按 ID 查询完整记录，不存在返回 `null`。
- [sqlite/init.js](sqlite/init.js)：legacy 建表脚本（使用 `sqlite3` 包，未在 `package.json` 依赖中，实际由 `db.js` 保证表存在前置条件需自行确认）。

### 4.6 工具 [tool/defaultArticleList.js](tool/defaultArticleList.js)

- 一次性全量抓取 `archives/` 页，解析所有 `article a` 并 `insert`（`SEND = 0`），用于初始化数据库或补录历史文章。
- 含被注释的 DOM 路径调试代码。

---

## 5. 配置

`config.env`（通过 `dotenv` 加载）：

```ini
BOT_TOKEN=<Telegram Bot Token>
CHANNEL_ID=@channel_username 或频道 ID
```

- `BOT_TOKEN`：从 [@BotFather](https://t.me/BotFather) 获取。
- `CHANNEL_ID`：目标频道，用户名（`@xxx`）或数字 ID。
- 两者均为空时 Bot 无法发送，需先配置。

---

## 6. 运行

```bash
npm install
# 配置 config.env
node kasusa.js
```

可选：

```bash
npm run dbinit        # 执行 sqlite/init.js 建表（legacy）
npm run default       # 执行 tool/defaultArticleList.js 全量抓取
```

> `package.json` 的 `test` 脚本为占位（`exit 1`），当前无测试。

---

## 7. 关键设计与注意事项

- **去重机制**：通过「页面链接数 vs 数据库记录数」判断是否有新增，再按差量解析；推送完成后标记 `SEND = 1` 避免重复。
- **并发/节流**：抓取 `maxConnections: 10`；推送每条间隔 5 秒，规避 Telegram 限流。
- **失败重试**：发送失败不标记 `SEND`，下一轮定时器会重试。
- **已知问题/改进建议**：
  1. `sqlite/init.js` 与 `db.js` 建表/列名大小写不一致（`id` vs `ID`），建议统一。
  2. `init.js` 使用未声明的 `sqlite3` 包，与 `better-sqlite3` 不一致。
  3. `fetch.js` 的差量逻辑依赖「链接数单调递增」，若页面分页/排序变化可能误判。
  4. `kasusa.js` 中 `sendArticle` 未 `await` 首次调用，可能与定时器并发。
  5. 无错误边界与日志持久化，建议补充日志与健壮性处理。
