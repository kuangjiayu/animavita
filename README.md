<h1 align="center">
  <br>
  <img src="https://i.imgur.com/amrsFJK.png" alt="Animavita" height="125" width="125">
  <br>
  <img src="https://i.imgur.com/iSizpPl.png" alt="Animavita" height="45" width="">
  <br><br>
</h1>

<p align="center">A minimal, clean and beautiful mobile app to help people find the closest pet friend to adopt, rescue lives and change the world.</p>

<p align="center"><i>"How to save a life?" - The Fray</i> </p>

<p align="center">
  <a href="https://animavita.pet">
    <img src="https://img.shields.io/badge/_Website-animavita.pet-green?style=for-the-badge" alt="Website">
  </a>
</p>

<p align="center">
  <a href="https://discord.gg/BHHz77rhb6">
    <img src="https://img.shields.io/discord/829042103295410197?color=%237289DA&label=Animavita&logo=discord&logoColor=white" alt="Discord">
  </a>
  <a href="http://makeapullrequest.com">
    <img src="https://img.shields.io/badge/contribuition-welcome-brightgreen.svg" alt="PRs Welcome">
  </a>
  <a href="https://saythanks.io/to/wendelfreitas">
      <img src="https://img.shields.io/badge/SayThanks.io-%E2%98%BC-1EAEDB.svg">
  </a>
<a href="https://www.repostatus.org/#wip"><img src="https://www.repostatus.org/badges/latest/wip.svg" alt="Project Status: WIP – Initial development is in progress, but there has not yet been a stable, usable release suitable for the public." /></a>  
</p>

## :blush: **Why?**

Animavita is a combination of two Latin words, ‘Animal’ and ‘Vitae’, which means respectively ‘Animal’ and ‘Life’. This is an idea to create or animate something that was born a while ago, when I realized that facebook is used to publicize adoption and also ask for help for animals that lives on the streets.

Animavita's purpose is not to change how people use facebook to the activities described above, but to centralize the helpful information in a single application. Anyone can make an adoption request, but it doesn’t mean that the pet will be automatically adopted. It means that the person interested can talk to the person who registered the pet, allowing both sides to have a conversation, and the user to research and decide his favorite pet.

## :dizzy: **Roadmap**

v2 is a rebuild: a simpler Animavita with a cleaner UI and a codebase that makes new features cheap to add. The goal is to get the whole owner-to-adopter loop working end to end — post a pet, find one nearby, request it, talk it over, agree — and to find out whether the decisions in [discussion #120](https://github.com/animavita/animavita/discussions/120) hold up in practice.

Complex features like in-app chat and push notifications come later.

**→ [What's left for v2, and how far along it is](https://github.com/animavita/animavita/milestone/5)**

That milestone is the single source of truth for v2 status. It used to be a checklist here, which drifted out of step with both the issues and the code — so status now lives in one place only, where it's computed rather than typed.

## :bulb: **How the app works**

The domain — what a Pet, an Adopter, an Adoption Request and a Wishlist actually are, and the rules that govern them — is documented in **[CONTEXT.md](./CONTEXT.md)**. The decisions behind those rules, and the trade-offs they cost, are in **[docs/adr/](./docs/adr/)**.

Read both before working on adoption logic. Several decisions there deliberately differ from what the current code does.

## :package: **部署（生产环境）**

除上游的移动端之外，这份 fork 额外实现了一个 **Vue 3 Web 端**（`apps/web`），并把整站做成可容器化部署的形态：Nginx 托管前端静态文件，`/api` 与 `/uploads` 反代到后端，MongoDB 与上传目录都落在命名卷里。

### 一键部署

```powershell
# 1. 准备环境变量（密钥不要用示例值）
Copy-Item deploy\.env.prod.example deploy\.env.prod
#    按提示替换 MONGO_ROOT_PASSWORD / JWT_ACCESS_SECRET / JWT_REFRESH_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 2. 构建并启动（脚本会校验占位符、等待健康检查、验证接口）
deploy\deploy.ps1
```

默认站点地址：`http://localhost:8080`（端口由 `WEB_PORT` 控制）。

### 手工部署

```bash
docker compose -f docker-compose.prod.yml --env-file deploy/.env.prod up -d --build
```

### 服务组成

| 服务 | 作用 | 说明 |
| --- | --- | --- |
| `web` | Nginx + 前端构建产物 | SPA 路由回退、静态资源长缓存、`/api` 与 `/uploads` 反代 |
| `backend` | NestJS API | 生产构建产物，`/api/v1/health` 供健康检查 |
| `mongodb` | 数据库 | 数据在 `mongo-data` 卷；上传图片在 `uploads` 卷 |

### 上线前必须改的配置

- `CORS_ORIGIN`：改成站点的真实域名，不要留 `*`
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`：随机长字符串
- `MONGO_ROOT_PASSWORD`：强密码
- 若前后端不同域：给 `VITE_API_URL` 填后端完整地址；同域部署留空即可

### 灌演示数据

首次部署后数据库是空的，可以用脚本通过接口灌一份演示数据（不依赖 ts-node，容器内外都能跑）：

```bash
node apps/backend/scripts/seed-demo.mjs http://localhost:8080
```

会创建 owner@email.com / dopter@email.com（密码 Password123），
上传一张图片并发布三只宠物。

### 存储与审核的可切换实现

两项能力都做成了「端口 + 按环境变量选择实现」，本地零配置即可跑，上线再切真实服务：

| 能力 | 默认实现 | 配置后切换为 |
| --- | --- | --- |
| 图片存储 | 本地磁盘（`uploads` 卷） | 配 `AWS_S3_BUCKET_NAME` → S3 兼容对象存储（OSS / COS / MinIO） |
| 内容审核 | 内置关键词黑名单 | 配 `CONTENT_MODERATION_URL` → 外部内容安全服务（文本 + 图片） |

内容安全服务的协议很简单：

```http
POST {CONTENT_MODERATION_URL}
Authorization: Bearer {CONTENT_MODERATION_KEY}   # 可选

{ "text": "待审核文本" }        // 或 { "imageUrl": "https://..." }

→ 200 { "pass": true }
→ 200 { "pass": false, "reason": "疑似广告" }
```

> 这是本项目约定的简单协议，**不是腾讯云/阿里云内容安全 SDK 的直连**。
> 云厂商接口需要 TC3 签名、不同的请求体与返回结构，要接的话需要一层适配服务：
> 把 `{ text | imageUrl }` 转成厂商请求，再把结果归一化成 `{ pass, reason }`。

配置位置：

- **本地开发**：`apps/backend/.env`（`ConfigModule` 会自动读取）
- **Docker 部署**：`deploy/.env.prod`（`docker-compose.prod.yml` 已把三个变量透传给 backend）

```dotenv
CONTENT_MODERATION_URL=https://your-moderation.example.com/check
CONTENT_MODERATION_KEY=optional-bearer-token
CONTENT_MODERATION_FAIL_OPEN=true
```

`CONTENT_MODERATION_FAIL_OPEN` 控制审核服务故障时的行为：默认放行并记日志，
设为 `false` 则拒绝发布（合规要求更高的场景）。

### 数据迁移

字段或索引变更需要迁移脚本，放在 `apps/backend/scripts/`，例如：

```bash
docker compose -f docker-compose.prod.yml exec backend node scripts/migrate-pet-status.cjs
```

> 注意：`docker-compose.yml`（根目录）是**开发用**的，使用源码挂载与 `start:dev`，不要用于生产。


## :shield: **内容审核与举报**

公开平台必须能处理违规内容，本 fork 加了三道最低成本的闸门：

| 能力 | 实现 |
| --- | --- |
| 关键词审核 | 发帖 / 评论 / 回复前读取黑名单，命中直接 422 并提示具体词；词表在 `core/domain/moderation/banned-words.ts` |
| 举报 | `POST /api/v1/reports`（举报帖子或评论，不能举报自己的内容）；`GET /api/v1/reports` 与 `PATCH /:id/handle` 仅 `admin` 角色可用 |
| 协议页面 | `/terms` 用户协议、`/privacy` 隐私政策，注册时必须勾选同意 |

> 生产环境建议把关键词审核换成专业内容安全服务（文本 + 图片），并补上人工复核队列。
> 这里的实现保证「有审核、有举报、有协议」，不是完整的风控系统。

### 管理后台

`admin` 是一个**独立角色**：只做内容审核，不参与送养与领养（不能发布宠物、不能申请领养）。
`/admin` 页面仅该角色可见，顶栏出现「管理」入口，共三个标签页：

| 标签页 | 能力 |
| --- | --- |
| 举报处理 | 查看待处理举报（含被举报内容摘要）；「删除内容」会连带清理评论/点赞/收藏/通知，「忽略」仅标记已处理 |
| 宠物管理 | 搜索宠物、查看送养人、下架违规宠物（待处理申请会以「宠物已下架」结束） |
| 帖子管理 | 搜索帖子、查看互动数据、删除违规帖子或评论（覆盖审核接口漏掉的内容） |

v2 没有管理员注册入口，用脚本维护角色（管理员不参与送养/领养，也不接收通知与私信）：

```bash
# 设置角色：owner / adopter / admin
docker exec animavita_backend node scripts/set-role.cjs admin@email.com admin
```

退出重新登录后生效。演示环境里 `admin@email.com`（密码同其他演示账号）就是管理员账号，
`owner@email.com` 保持送养人身份。
> 这里的实现保证「有审核、有举报、有协议」，不是完整的风控系统。
## Contributing

Read the [contribution guidelines](https://github.com/animavita/animavita/blob/v2/CONTRIBUTING.md) before contributing.

Good places to start:

- **[`good first issue`](https://github.com/animavita/animavita/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)** — small, self-contained, and a gentle introduction to the codebase.
- **[`ready-for-agent`](https://github.com/animavita/animavita/issues?q=is%3Aissue+is%3Aopen+label%3Aready-for-agent)** — fully specified, with acceptance criteria and scope boundaries written down. Nothing left to guess at.

Some issues declare which others must land first. GitHub shows those as blocking relationships, so if an issue looks blocked, pick a different one — the frontier is whatever has no open blockers.
