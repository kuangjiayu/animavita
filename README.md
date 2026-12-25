<h1 align="center">
  <br>
  <img src="https://i.imgur.com/amrsFJK.png" alt="Animavita" height="110" width="110">
  <br>
  <b>Animavita · 宠物领养平台</b>
  <br>
</h1>

<p align="center">
  Vue 3 Web + NestJS + MongoDB 的宠物领养平台二次开发
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3-42b883?style=flat-square&logo=vue.js" alt="Vue 3">
  <img src="https://img.shields.io/badge/NestJS-9-e0234e?style=flat-square&logo=nestjs" alt="NestJS">
  <img src="https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb" alt="MongoDB">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker" alt="Docker">
</p>

本仓库 fork 自 [animavita/animavita](https://github.com/animavita/animavita) 的 **v2** 分支，保留上游的 Expo 移动端、NestJS 后端和核心领养模型。二次开发主要增加了 Vue 3 Web 客户端，并补充领养申请、回访、社区、聊天、通知、内容审核和管理后台所需的业务与工程能力。

当前默认分支为 `feat/animavita-web`，包含 Web 架构升级、Query 缓存迁移、统一上传流程和浏览器 E2E。

---

## 项目展示

以下截图和动图由当前分支在本地演示环境录制，数据由仓库内的种子脚本生成。点击动图可查看对应静帧。

<p align="center">
  <img src="./docs/assets/demo/pet-list.png" alt="Animavita 宠物列表：Max、Luna、Mittens、Rocky、Buddy 的宠物卡片" width="100%">
</p>

<p align="center"><sub><b>宠物列表</b>：送养人与领养人使用不同数据范围，支持物种、性别、体型、年龄段筛选和收藏。</sub></p>

| 领养人填写申请 | 送养人审批申请 |
| :---: | :---: |
| [![领养人填写并提交领养问卷](./docs/assets/demo/apply-questionnaire.gif)](./docs/assets/demo/apply-questionnaire-detail.png) | [![送养人查看领养申请详情并同意领养](./docs/assets/demo/owner-approve.gif)](./docs/assets/demo/owner-approval-detail.png) |
| 申请时填写住房、陪伴时间、养宠经验、家人意见和补充说明。 | 审批抽屉显示问卷、申请人信息和信誉分；同意后生成回访任务。 |

<p align="center">
  <img src="./docs/assets/demo/community.png" alt="Animavita 宠物社区：六张宠物图文帖子卡片" width="100%">
</p>

<p align="center"><sub><b>宠物社区</b>：图文发帖、点赞、收藏、评论回复，以及我的点赞和收藏视图。</sub></p>

| 领养回访 | 内容管理后台 |
| :---: | :---: |
| ![领养回访：第 7 / 30 / 90 天三条待完成任务](./docs/assets/demo/follow-ups.png) | ![内容管理后台：待处理与已忽略的举报记录](./docs/assets/demo/admin-reports.png) |
| 同意领养后生成第 7、30、90 天任务，任务在到期当天 24 小时内可提交。 | 管理员可处理举报、下架宠物、删除内容；举报处理结果保留在列表中。 |

---

## 目录

- [项目概述](#项目概述)
- [二次开发内容](#二次开发内容)
- [功能范围](#功能范围)
- [关键实现](#关键实现)
- [技术栈与架构](#技术栈与架构)
- [本地运行](#本地运行)
- [生产部署](#生产部署)
- [内容审核](#内容审核)
- [测试与质量](#测试与质量)
- [已知限制](#已知限制)
- [目录结构](#目录结构)
- [上游与许可](#上游与许可)

## 项目概述

Animavita 是一个宠物领养信息平台。送养人发布宠物，领养人浏览、收藏或发起沟通，填写问卷后提交领养申请，由宠物送养人决定同意或拒绝。平台不负责线下交接，也不确认宠物最终是否完成交接。

主要业务流程如下：

```text
送养人发布宠物
      ↓
领养人浏览、收藏或发起沟通
      ↓
填写领养问卷
      ↓
送养人查看问卷和领养信誉分
      ↓
同意或拒绝申请
      ↓
同意后生成第 7 / 30 / 90 天回访任务
      ↓
领养人在到期当天提交回访，逾期计入信誉分
```

同一只宠物同时只能有一条被同意的申请。同意某条申请后，宠物状态变为 `adopted`，其他待处理申请以 `pet_adopted` 为原因自动拒绝。申请被拒绝或取消后不能恢复，同一领养人也不能再次申请同一只宠物。

除领养流程外，系统还提供社区、站内聊天、通知、举报和管理后台。

## 二次开发内容

上游 v2 提供 Expo 移动端、NestJS 基础结构和宠物、领养申请的核心领域模型。本 fork 在此基础上完成了以下工作：

- **Web 客户端**：Vue 3、Vite、Pinia、Vue Router、Element Plus 和 TanStack Vue Query，覆盖宠物、领养申请、回访、社区、聊天、通知、举报及管理后台。
- **业务补充**：领养问卷、申请审批与级联拒绝、领养后回访、信誉分、社区互动、站内聊天、通知中心、举报处理和角色权限。
- **Web 会话与数据层**：refresh token 存入 HttpOnly Cookie，access token 仅保存在内存；写请求使用 CSRF token；服务端状态统一由 Query Cache 管理，账号切换时清空缓存。
- **内容治理**：关键词拦截、可插拔 HTTP 审核、腾讯云 TMS/IMS provider、举报和管理员审核。
- **工程化**：共享 DTO、Docker Compose 生产编排、Nginx 反向代理、环境变量校验、健康检查、单元测试、后端 e2e 和浏览器 e2e。

更细的迁移记录见 [PROGRESS.md](./PROGRESS.md)，会话和缓存设计见 [ADR-0008](./docs/adr/0008-web-session-cookies.md) 与 [ADR-0009](./docs/adr/0009-web-query-cache.md)。

## 功能范围

| 模块 | 当前能力 |
| --- | --- |
| 账号 | 注册时选择送养人或领养人；登录、刷新会话、退出；Web 端使用 Cookie 会话、CSRF 和内存 access token |
| 宠物 | 发布宠物（至少一张照片）、待领养/已领养/已下架状态、软删除、附近列表与筛选、收藏、图片加载失败占位 |
| 领养 | 领养问卷、一人一宠仅可申请一次、取消确认、审批详情、同意/拒绝、级联拒绝其他待处理申请 |
| 回访 | 第 7/30/90 天任务、到期当天 24 小时提交窗口、逾期和未开放状态、成长记录、领养信誉分 |
| 沟通 | 会话列表、消息历史、未读数、从宠物详情或审批详情创建会话、5 秒轮询 |
| 社区 | 图文发帖（最多 9 张图）、游标分页、点赞/收藏、评论/回复、我的点赞/收藏、通知 |
| 举报与审核 | 用户举报帖子和评论；管理员删除内容或忽略举报；待处理数量显示在管理入口 |
| 管理后台 | 独立 `admin` 角色；查看和处理举报（可删除被举报的帖子或评论），下架宠物，删除帖子 |
| 工程 | 共享类型、类型检查、ESLint、单元测试、后端 e2e、浏览器 e2e、生产 Docker 编排和部署脚本 |

腾讯云审核 provider 已实现并通过单测，但仓库内没有真实密钥，演示环境实际使用关键词审核。详见[内容审核](#内容审核)。

## 关键实现

### 领养申请包含问卷

领养申请需要填写住房情况、养宠经验、每日陪伴时间、家人是否同意和补充说明。送养人在审批时同时看到问卷、申请人信息和信誉分，再决定是否同意。相比只提交一个申请状态，这会增加表单步骤，但能给审批提供实际依据。

申请状态只允许从 `pending` 进入 `accepted`、`denied` 或 `cancelled`，之后不能修改。同意申请时，系统在同一事务内更新宠物状态，并将其他待处理申请标记为级联拒绝。

### 回访窗口在读取时计算

回访记录只保存计划时间 `dueAt`、提交状态和内容。`opensAt`、`closesAt` 与 `windowState` 在读取时计算：`dueAt` 对应当天 00:00 开始，持续 24 小时。

这样做不需要额外的定时任务，也不会依赖后台任务更新状态。前提是部署环境中的后端进程使用一致时区。

### 信誉分由回访记录计算

信誉分不单独存储，计算公式为：

```text
score = max(0, 100 - 10 × 逾期次数)
```

信誉分会根据回访记录实时计算，因此数据修复或状态变化后不需要额外同步。当前数据量下，聚合查询的成本可以接受。

### Web 会话与 Query Cache

Web 端不把 refresh token 写入 `localStorage`。refresh token 保存在 HttpOnly Cookie 中，access token 只保存在内存；刷新会话和退出登录需要 CSRF token。并发 401 共用一个刷新请求，避免重复刷新和重复提交。

服务端数据统一使用 TanStack Vue Query 缓存。各 feature 维护自己的 API、query key、query 和 mutation；跨模块共享的数据通过同一个 query 获取，例如会话列表同时为聊天页和顶栏未读数提供数据。登录、退出和会话失效时清空 Query Cache，避免账号之间串用数据。

具体约束见 [ADR-0008](./docs/adr/0008-web-session-cookies.md) 和 [ADR-0009](./docs/adr/0009-web-query-cache.md)。

### 存储与审核使用端口抽象

`ImageStorage` 和 `ContentModerationProvider` 定义在应用层，通过依赖注入绑定具体实现：

```text
图片存储：local（默认） / S3 兼容对象存储
内容审核：keyword（默认） / 通用 HTTP / 腾讯云 TMS + IMS
```

本地开发默认使用磁盘和关键词审核，不需要云账号。配置相应环境变量后可以切换到对象存储或外部审核服务。`core/` 不依赖 Mongoose、AWS SDK 或腾讯云 SDK，测试可以直接注入替代实现。

### 管理员权限与成员权限分离

`admin` 只用于内容审核，不能发布宠物、申请领养、发帖、互动、举报或发起聊天。成员操作统一由 `MemberGuard` 限制，服务端用例再校验角色和数据归属；前端隐藏入口只用于避免无效操作。

### 举报记录保留处理结果

`GET /reports` 返回待处理和已处理记录，待处理项排在前面。处理举报时记录 `handledAction`（`remove` 或 `dismiss`）和 `handledAt`；重复处理已经结束的举报会直接返回第一次的结果，不会再次删除内容。

删除帖子会同时清理评论、互动和关联通知。删除评论会更新帖子评论数。管理员后续仍需查看之前的处理结果，因此举报记录不物理删除。

### 图片审核不依赖对象存储

腾讯云图片审核 provider 对本地 `/uploads` 文件使用 `FileContent`，对公网 URL 使用 `FileUrl`。单张上传上限为 5 MB，转成 base64 后约 6.7 MB，低于腾讯云 10 MB 限制，因此本地存储模式无需先迁移到对象存储。

如果以后把上传上限提高到约 7.5 MB 以上，需要调整当前的文件读取方式。

### 部署步骤可重复执行

`docker-compose.prod.yml` 定义 Web（Nginx）、后端和 MongoDB 三个服务。`deploy.ps1` 会检查 Docker、生产环境变量和占位值，等待后端健康检查通过，再请求 `/api/v1/health` 验证服务。

数据库和上传图片使用命名卷。部署前仍需人工配置域名、证书和正式密钥。

## 技术栈与架构

| 层 | 技术 |
| --- | --- |
| Web | Vue 3.5、Vite、TypeScript、Pinia、Vue Router 4、Element Plus、TanStack Vue Query |
| API | NestJS 9、Mongoose 6、MongoDB 7、JWT、argon2 |
| 共享层 | `@animavita/types`、`@animavita/validation-schemas` |
| 部署 | Docker Compose、Nginx、命名卷、健康检查 |
| 测试 | Jest + mongodb-memory-server、Vitest + @vue/test-utils、Playwright |

后端采用 Clean Architecture，依赖方向只能向内：

```text
infra/  ──▶  core/application/  ──▶  core/domain/
(controllers, Mongo, S3, SDK)   (usecases, ports)   (entities, value objects)
```

| 目录 | 职责 | 约束 |
| --- | --- | --- |
| `core/domain/` | 实体、值对象、领域错误 | 不依赖 Mongoose、Express 或云 SDK |
| `core/application/` | 用例、仓储/服务端口 | 只依赖 `core/domain/` |
| `infra/` | Controller、Mongo 仓储、S3、腾讯云 SDK | 可以依赖任意内层 |
| `modules/` | NestJS 模块与端口绑定 | 依赖注入的装配处 |

```mermaid
flowchart LR
  B[Browser / Vue SPA] --> N[Nginx]
  N -->|/api/v1, /uploads| C[NestJS Controllers]
  C --> U[Usecases]
  C --> F[(uploads volume)]
  U --> D[Domain Entities]
  U --> R[Mongo Repositories]
  R --> M[(MongoDB)]
  U --> S[Storage Provider]
  U --> A[Moderation Provider]
```

业务术语和边界见 [CONTEXT.md](./CONTEXT.md)，架构决策见 [docs/adr/](./docs/adr/)。

## 本地运行

前置环境：Node 22、pnpm 12（由 `packageManager` 指定）和 MongoDB。也可以使用 Docker Compose 启动 MongoDB。

```bash
corepack pnpm install

# 1. 配置后端
cp apps/backend/.env.example apps/backend/.env
# Windows: Copy-Item apps\backend\.env.example apps\backend\.env
# 填写 MONGODB_URI、JWT_ACCESS_SECRET、JWT_REFRESH_SECRET

# 2. 启动 MongoDB；本机已有 MongoDB 可跳过
docker compose up -d mongodb

# 3. 启动后端，默认端口 3000
corepack pnpm --filter backend start:dev

# 4. 配置 apps/web/.env：
#    VITE_API_URL=http://localhost:3000/api/v1
corepack pnpm --filter web dev
```

`seed-demo` 会创建送养人和领养人账号，密码均为 `Password123`：

| 账号 | 角色 | 来源 |
| --- | --- | --- |
| `owner@email.com` | 送养人 | `seed-demo` 创建 |
| `adopter@email.com` | 领养人 | `seed-demo` 创建 |
| `admin@email.com` | 管理员 | 新环境先注册该邮箱，再用 `set-role.cjs` 设置角色 |

设置管理员：

```bash
docker exec animavita_backend node scripts/set-role.cjs admin@email.com admin
```

写入演示数据：

```bash
node apps/backend/scripts/seed-demo.mjs http://localhost:3000
```

## 生产部署

```powershell
Copy-Item deploy\.env.prod.example deploy\.env.prod
# 替换 MONGO_ROOT_PASSWORD、JWT_ACCESS_SECRET、JWT_REFRESH_SECRET
powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1
```

默认访问地址为 `http://localhost:8080`。服务组成：

| 服务 | 职责 |
| --- | --- |
| `web` | Nginx 托管 Vue 构建产物，处理 SPA 回退、静态缓存、`/api` 和 `/uploads` 反向代理 |
| `backend` | NestJS API，通过 `/api/v1/health` 提供健康检查 |
| `mongodb` | MongoDB，数据库和上传图片保存在命名卷中 |

上线前至少需要修改 `CORS_ORIGIN`、`JWT_ACCESS_SECRET`、`JWT_REFRESH_SECRET` 和 `MONGO_ROOT_PASSWORD`。完整变量见 [deploy/.env.prod.example](deploy/.env.prod.example)。

## 内容审核

内容审核分为三个环节：

| 环节 | 实现 |
| --- | --- |
| 关键词审核 | 发帖和评论前匹配黑名单，命中时返回 `422` 并指出命中的词；词表位于 `core/domain/moderation/banned-words.ts` |
| 外部审核 | 默认使用关键词；配置 `CONTENT_MODERATION_URL` 后使用通用 HTTP 服务；配置腾讯云密钥后使用 TMS + IMS |
| 举报与后台 | 用户举报帖子和评论，管理员在 `/admin` 处理；删除内容时清理相关评论、互动和通知 |

### 腾讯云审核状态

腾讯云 TMS/IMS provider 已实现以下逻辑：

- 文本内容以 UTF-8 转 base64 调用 `TextModeration`，`Block` 和 `Review` 均拒绝；
- 本地 `/uploads` 图片读取后通过 `FileContent` 提交，公网图片通过 `FileUrl` 提交；
- 多张图片并发审核；
- 外部审核不可用时，本地开发默认放行，生产编排默认拒绝；由 `CONTENT_MODERATION_FAIL_OPEN` 控制；
- 13 条单测覆盖通过、拒绝、Review、BizType、本地图片、缺图、并发、fail-open 和 fail-closed。

演示环境没有配置真实腾讯云密钥，当前运行的是关键词审核。腾讯云链路通过 mock 和假密钥验证了 SDK 调用与失败处理，但没有真实成功调用记录。配置以下变量后不需要修改代码：

```dotenv
TENCENT_SECRET_ID=
TENCENT_SECRET_KEY=
TENCENT_REGION=ap-guangzhou
TENCENT_TMS_BIZ_TYPE=
TENCENT_IMS_BIZ_TYPE=
```

### 协议与隐私

- Web 提供 `/terms` 用户协议和 `/privacy` 隐私政策；
- 注册时必须同意协议；
- 举报、内容删除、管理员权限均有服务端校验，前端隐藏入口只用于改善交互。

## 测试与质量

在仓库根目录运行：

```bash
# 类型检查、lint 和所有单元测试
corepack pnpm verify

# Web 生产构建
corepack pnpm build:web

# 后端 e2e
corepack pnpm backend test:e2e

# 浏览器 e2e
corepack pnpm test:web:e2e
```

GitHub Actions 的 `Run verification` 工作流在 pull request 和 `feat/**` 分支 push 时执行上述检查。浏览器 e2e 使用一次性 MongoDB 副本集、本地磁盘上传和真实 NestJS API，不依赖 Docker 或外部对象存储。

当前验证结果：

| 范围 | 结果 |
| --- | --- |
| 后端单测 | 34 suites / 198 tests |
| 移动端单测 | 30 suites / 283 tests |
| Web 单测 | 25 files / 113 tests |
| 后端 e2e | 3 suites / 37 tests |
| 浏览器 e2e | 4 条主流程 |
| 静态检查 | backend、mobile、web 类型检查与 ESLint 通过 |

测试重点包括回访窗口、信誉分计算、举报幂等、管理员权限、内容审核降级、图片校验、401 刷新、Query 缓存失效、Cookie 会话恢复和主要浏览器流程。

Web 端还包含以下可访问性处理：跳过导航链接、路由切换后焦点回到主内容区、`prefers-reduced-motion` 下关闭动效，以及宠物卡片支持 Enter 和空格打开。

## 已知限制

| 限制 | 当前实现 |
| --- | --- |
| 聊天使用 5 秒轮询 | 尚未接入 WebSocket；对实时性要求更高时需要替换传输方式 |
| 附近列表上限 | 当前没有全文搜索和城市维度分页 |
| 图片默认存本地卷 | 单实例可用；多实例部署需要使用 S3 兼容存储 |
| 审核范围 | 当前覆盖帖子和评论，宠物备注和聊天消息尚未接入 |
| 腾讯云未真实联调 | provider 和单测已完成，缺少真实账号密钥 |
| 管理员审计 | 举报处理记录了动作和时间；下架宠物、删除帖子等操作暂未写入独立审计日志 |
| 自动发布 | `Run verification` 只负责验证，不自动构建和发布镜像 |
| 领养详情申请状态 | 详情接口暂未返回是否已申请，Web 页面先用本地状态表示 |

后续工作按优先级包括：域名与 HTTPS、真实内容安全密钥、WebSocket、搜索与分页、多实例对象存储和完整管理审计。

## 目录结构

```text
apps/web                 Vue 3 + Vite + Pinia + Element Plus
  src/features           API、Query、Mutation 和模块类型
  e2e                    Playwright 浏览器测试
apps/backend             NestJS API（Clean Architecture）
  src/core/domain        实体、值对象、领域错误
  src/core/application   用例、端口
  src/infra              Controller、Mongo、S3、腾讯云 SDK
  src/modules            NestJS 模块与端口绑定
  scripts                种子、角色设置和 E2E 启动脚本
apps/mobile              上游 Expo 移动端
shared                   共享 DTO 与校验规则
deploy                   nginx.conf、环境变量示例、部署脚本
docker-compose.yml       本地开发编排
docker-compose.prod.yml  生产编排
```

## 上游与许可

- 上游项目：[animavita/animavita](https://github.com/animavita/animavita)（v2 分支）
- 领域词汇与业务规则：[CONTEXT.md](./CONTEXT.md)
- 架构决策：[docs/adr/](./docs/adr/)
- 贡献指南：[CONTRIBUTING.md](./CONTRIBUTING.md)
- 许可证：[GPL-2.0](./LICENSE.md)

本 fork 新增部分遵循同一许可证。
