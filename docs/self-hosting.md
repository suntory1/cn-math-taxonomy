# 自部署

本 fork 将上游公开网站最后一个版本 `601356aa39a9770e979819889846f6885ca9a468` 恢复到最新数据分支上。首次恢复核对的数据提交为 `df661a0ad3853065ad2d988101aa06a61eba1b38`（2026-12-09）：11 学科、4,234 个知识点、6,671 条先修关系、17,104 道题。`data/` 保持上游原样。

这是浏览器端应用：图谱、诊断、孩子档案、错题本、期末复习和每日英语均可静态部署；本地学习记录保存在浏览器 localStorage，可在孩子档案页导出备份与导入恢复。默认不显示登录入口，不向原作者 API 或统计服务发送请求。不同设备之间不会自动同步。

## Docker

需要 Docker 与 Docker Compose 插件。首次构建需要联网下载基础镜像；容器运行时只提供本地静态文件。

```bash
git clone https://github.com/suntory1/cn-math-taxonomy.git
cd cn-math-taxonomy
git switch restore/self-hosted-site
docker compose up -d --build
```

打开 http://localhost:8080 。默认仅监听 `127.0.0.1`，适合在宿主机的 Nginx/Caddy 后配置域名和 HTTPS。修改端口、公开域名或绑定地址时可以使用环境变量：

```bash
SITE_URL=https://math.example.com PORT=8080 docker compose up -d --build
```

`SITE_URL` 是构建参数，用于分享元数据、知识点静态页、sitemap；改域名后需要重新构建。需要局域网直接访问时显式设置 `BIND_ADDRESS=0.0.0.0`。PWA 安装和离线功能需要 HTTPS 或 localhost。页面的安装清单使用 `crossorigin="use-credentials"`，兼容 NPM 等反代的 Basic Auth 保护。当前支持部署到域名根路径，不支持 `/cn-math-taxonomy/` 这类子目录。

停止：`docker compose down`。浏览器中的学习记录不会因此删除；清理浏览器站点数据会删除本机记录，请先导出备份。

## 静态托管

只需要 Node.js 22+ 构建，无需安装 npm 依赖：

```bash
SITE_URL=https://math.example.com npm run build
# 本机预览，需要 Python 3
npm run preview
```

将 `dist/` 的内容发布到自己的 Nginx、Caddy、Cloudflare Pages 或其他静态托管服务。构建只复制网站文件和运行需要的数据，不把 `.git`、API、研究脚本或测试文件暴露到站点。知识点页面同时支持 `/kp/cnm_221.html`；无扩展名 `/kp/cnm_221` 需要服务器支持 clean URLs，Nginx 示例见 `deploy/nginx.conf`。

Cloudflare Pages 的 Git 构建设置：构建命令 `npm run build`，输出目录 `dist`，环境变量 `SITE_URL` 填自己的根域名。CLI 部署脚本也已去掉原作者账号：

```bash
export CLOUDFLARE_ACCOUNT_ID=自己的账号ID
export CLOUDFLARE_PROJECT_NAME=自己的Pages项目名
export CLOUDFLARE_API_TOKEN=自己的令牌
export SITE_URL=https://math.example.com
bash scripts/deploy-cf.sh
```

脚本不会使用原作者的 Cloudflare 项目或账号；请先创建自己的 Pages 项目。

## 同步上游数据

网站与数据保存在同一分支，可继续合并上游的数据更新。上游已迁出网站，正常后续合并会保留本 fork 恢复的文件；若上游再次改动相同路径，仍须按实际冲突处理。

```bash
git remote add upstream https://github.com/xiaoyang111222/cn-math-taxonomy.git
git fetch upstream
git merge upstream/main
python3 scripts/sync-figures.py
npm test
npm run build
docker compose up -d --build
```

已经添加过 upstream 时省略第一行。同步脚本只补齐当前题库引用的本地 WebP，已有文件不重复下载，并生成 `assets/fig/SOURCES.json`（来源 URL 与 SHA-256）。首次恢复的 92 张图片来自原站公开的 Pages 资源地址，已随本 fork 保存；日常构建和运行不依赖原站。未来新增图片如果无法下载，构建会明确报缺图，不能只更新题目引用后忽略资源。图片更新后也请检查和提交新增文件。

每次构建按网站和数据内容生成新的 service worker 缓存标识。用户升级后需要在线打开一次，离线访问过的资源随后可从本机缓存读取。

## 可选云同步与已知范围

`api/` 保留历史 Cloudflare Worker + D1 + 邮箱验证码实现，但不是 Docker 静态容器的一部分，也没有自动部署。需要云同步时自行创建 D1、配置邮件服务、初始化 `api/schema.sql`、设置 Worker 的允许来源与密钥，并在 `api/wrangler.toml` 中替换示例数据库 ID。历史周报还在 `api/lib.js` 的 `WRONGBOOK_URL`、`DIGEST_UNSUB_BASE` 以及 `api/worker.js` 的退订完成页中保留原站链接，启用前需要改为自己的地址。新建库使用完整 schema；`api/migrations/0001_digest.sql` 仅供旧库升级。

前端可以在自己的浏览器显式设置 `localStorage.setItem('cnmApiBase', 'https://api.example.com')` 后刷新，或在各页面的 `assets/account.js` 前设置 `window.CNM_API_BASE`。只有配置 API 后才启用登录与同步。访问统计在 `assets/stats-config.js`，默认两项为空。

网站功能停留在迁出前的公开版本。最新题库的内联 SVG 和本地 WebP 均可显示，「旧版课时」可按正确册次分组。所有新版教材映射文件均随数据发布，但教材切换支持人教版、沪教版小学数学及本 fork 新增的冀教版小学数学（目录级对应草稿，详见 [冀教版来源说明](jijiao-primary-math.md)）；新增浙教版、外研版以及初高中映射尚未接入版本切换界面。原站的外部资源链接保留为可选跳转，私有网站后续功能不在恢复范围内。

原作者：肖杨；来源：https://github.com/xiaoyang111222/cn-math-taxonomy 。保留原始 CC BY-NC 4.0 与第三方 vendor 许可，个人学习、教学、研究可按许可非商业使用，商用须另行取得作者授权。本站是 fork 的修改版本，不代表原作者站点。

## 验证

GitHub Actions 保留上游原有的数据 CI；网站完整回归需在本地或自己的 CI 中执行。`npm test` 运行数据校验与全部无需浏览器的历史回归；`npm run build` 检查缺图并生成网站。需要真实浏览器时设置 `CHROME` 后运行 `tests/test_children_browser.js`、`tests/test_english_browser.js`；对已启动的构建产物运行：

```bash
BASE_URL=http://127.0.0.1:8080 CHROME=/path/to/chrome node tests/test_selfhost_browser.js
```

这项检查覆盖 11 学科首页计数、图谱、诊断、本地 WebP、分享域名与 PWA 离线首页，并检查页面异常和外站请求。浏览器测试使用临时隔离资料，不修改日常浏览器。
