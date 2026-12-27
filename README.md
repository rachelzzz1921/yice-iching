# 易测

让天下没有难做的决策。易经六爻在线问卜：问事 → 起卦 → 解读 → 追问。

此前的阿里云演示服务器已停用。网页版保留导览、账号、会员与 AI 解读，离线体验包从同一组页面和动效组件构建。两者的差异与验收步骤见 [原版交互与验收](docs/原版交互与验收.md)。

## 直接下载

| 文件 | 使用方法 |
| --- | --- |
| [易测_原版交互.html](offline/易测_原版交互.html) | 推荐体验。点 GitHub 文件页的「Download raw file」，保存后用浏览器打开。无需安装依赖。 |
| [yice.sqlite3](database/yice.sqlite3) | 下载后可直接查询六十四卦、三百八十四爻、变卦文案、问事和解读资料。详见 [数据字典与查询示例](database/README.md)。 |
| [易测_旧版单页_20260922.html](offline/易测_旧版单页_20260922.html) | 早期单页存档，供对照。 |
| [PostgreSQL 脚本](backend/sql/) | 服务端业务结构与迁移。正式部署前请检查公开的预设兑换码并配置独立密钥。 |

## 从源码构建原版交互

在 `iching-oracle` 目录安装项目依赖后，运行 `npm run build:html`。用浏览器打开 `dist-standalone/易测_原版交互.html`，无需启动后台。文件可独立复制，包含首页、八页导览、四式起卦、本地解读、卦档、学习和偏好设置。账号、支付与云端追问只在网页版提供。

## 产品能力

- **沿路看看**：流程、样例解读、四式起卦说明
- **四式起卦**：铜钱、蓍草、梅花、直书
- **五类问事**：事业、家庭、情感、健康、际遇
- **解读**：本地卦辞引擎秒出；可选云端大模型润色 / 深入追问 / 全 AI 解读
- **账号**：游客试用、邮箱注册、会员兑换、管理后台 `/admin`

## 技术栈

| 部分 | 方案 |
|------|------|
| 前端 | React 19 · TanStack Start / Router · Vite |
| 后端 | Express · Postgres · Redis · JWT |
| 解读 | 本地卦辞库 + 硅基流动 DeepSeek（可选） |
| 部署 | Docker Compose · Nginx |

```
iching-oracle/   前端（问卜主流程、Pitch、会员、后台）
backend/         认证、额度、会员、管理 API
deploy/          生产部署脚本与 Nginx
```

## 本地运行

```bash
cd iching-oracle
npm install
npm run build          # 生成卦辞库，并打后端解读包

cp ../backend/.env.example ../backend/.env
# 可选：填 STEP_API_KEY（硅基流动）。不填则纯本地解读。

cd ..
docker compose up -d postgres redis
cd backend && npm install && npm run dev

cd ../iching-oracle
cp .env.example .env
npm run dev
```

- 前端：http://localhost:8080
- 后端：http://localhost:3001

生产部署见 `deploy/LIGHTWEIGHT.md`。密钥只写在 `.env` / `deploy/.env.prod`，不要提交。
