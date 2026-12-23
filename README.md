<h1 align="center">
  <br>
  <img src="https://i.imgur.com/amrsFJK.png" alt="Animavita" height="110" width="110">
  <br>
  <b>Animavita · 宠物领养平台</b>
  <br>
</h1>

<p align="center">
  Vue 3 Web + NestJS + MongoDB 的全栈领养闭环
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3-42b883?style=flat-square&logo=vue.js" alt="Vue 3">
  <img src="https://img.shields.io/badge/NestJS-9-e0234e?style=flat-square&logo=nestjs" alt="NestJS">
  <img src="https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb" alt="MongoDB">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker" alt="Docker">
</p>

> 本仓库 fork 自 [animavita/animavita](https://github.com/animavita/animavita) 的 **v2** 分支，保留上游的 Expo 移动端与 NestJS 后端架构。  
> 本 fork 新增了 **Vue 3 Web 端**，并把领养、回访、社区、内容审核、管理后台和生产部署补成完整闭环。

---

## 项目展示

> 以下画面均由本仓库当前代码在本地实际运行后录制，演示数据使用真实宠物照片。动图展示关键操作，点击动图可查看对应的高清静帧。

<p align="center">
  <img src="./docs/assets/demo/pet-list.png" alt="Animavita 宠物列表：Max、Luna、Mittens、Rocky、Buddy 的宠物卡片" width="100%">
</p>

<p align="center"><sub><b>宠物列表</b> · 送养人 / 领养人分角色视图，支持物种、性别、体型、年龄段筛选与收藏</sub></p>

| 领养人：填写问卷并提交申请 | 送养人：查看问卷与信誉分后审批 |
| :---: | :---: |
| [![领养人填写并提交领养问卷](./docs/assets/demo/apply-questionnaire.gif)](./docs/assets/demo/apply-questionnaire-detail.png) | [![送养人查看领养申请详情并同意领养](./docs/assets/demo/owner-approve.gif)](./docs/assets/demo/owner-approval-detail.png) |
| 申请领养前先填写住房、陪伴时长、养宠经验与家人意见；提交后按钮变为「已申请」。 | 审批抽屉同时展示领养问卷与领养信誉分；同意后状态变为「已同意」，并自动生成回访任务。 |

<p align="center">
  <img src="./docs/assets/demo/community.png" alt="Animavita 宠物社区：六张宠物图文帖子卡片" width="100%">
</p>

<p align="center"><sub><b>宠物社区</b> · 图文发帖、点赞收藏、评论回复；让领养之外的交流也有地方发生</sub></p>

| 领养回访 | 内容管理后台 |
| :---: | :---: |
| ![领养回访：第 7 / 30 / 90 天三条待完成任务](./docs/assets/demo/follow-ups.png) | ![内容管理后台：待处理与已忽略的举报记录](./docs/assets/demo/admin-reports.png) |
| 领养成功后自动生成第 7 / 30 / 90 天回访任务，当天 24 小时窗口内可提交近况。 | 独立管理员角色只做审核：处理举报、下架宠物、删除内容，并保留每次处理记录。 |

---

## 目录

- [项目展示](#项目展示)
- [这个项目是什么](#这个项目是什么)
- [功能完成度](#功能完成度)
- [设计亮点](#设计亮点)
- [技术栈与架构](#技术栈与架构)
- [快速开始](#快速开始)
- [生产部署](#生产部署)
- [内容审核与合规](#内容审核与合规)
- [测试与质量](#测试与质量)
- [已知边界与下一步](#已知边界与下一步)
- [目录结构](#目录结构)
- [上游与许可](#上游与许可)

## 这个项目是什么

Animavita 是一个宠物领养平台。它不是“点一下就把宠物带走”的电商，而是一条需要双方确认的链路：

```
送养人发布宠物
      ↓
领养人发现 / 收藏 / 立即沟通
      ↓
填写领养问卷（住房、经验、陪伴时间、家人意见）
      ↓
送养人审批（查看问卷 + 领养信誉分）
      ↓
同意 / 拒绝（拒绝会级联结束同一宠物的其他待处理申请）
      ↓
领养成功
      ↓
第 7 / 30 / 90 天回访（24 小时窗口）
      ↓
逾期扣分，形成领养信誉分
```

围绕这条主链路，还有社区（发帖 / 评论 / 点赞 / 收藏 / 通知）和审核（关键词 / 可插拔云审核 / 举报 / 管理后台）。

### 本 fork 的主要工作

上游 v2 提供了 Expo 移动端、NestJS 基础架构和宠物/领养的核心实体。在这个骨架上，本 fork 主要完成了：

- **Web 端从 0 到 1**：Vue 3 + Vite + Pinia + Element Plus，覆盖宠物列表/详情、领养申请与审批、回访、社区、聊天、通知、管理后台等页面。
- **领养闭环**：领养问卷、审批详情、同意/拒绝级联、取消二次确认。
- **领养后回访**：7/30/90 天、24 小时窗口、成长记录、信誉分。
- **社区**：发帖、游标分页、点赞/收藏、评论/回复、我的点赞/收藏、通知。
- **内容审核与治理**：关键词 + 可插拔 HTTP/腾讯云审核、举报、独立 admin 角色、管理后台。
- **工程化**：生产 Docker 编排、Nginx、健康检查、迁移/种子脚本、单测与类型检查。


## 功能完成度

| 模块 | 已完成的能力 |
| --- | --- |
| **账号** | 注册（选择送养人 / 领养人）、登录、刷新令牌、登出；**登出后 access token 立即失效** |
| **宠物** | 发布（必带照片）、状态机（待领养 / 已领养 / 已下架）、软删除、附近 + 物种/性别/体型/年龄四维筛选、收藏、图片失败兜底 |
| **领养** | 领养问卷、一人一宠只能申请一次、取消二次确认、审批详情（含问卷与信誉分）、同意 / 拒绝、拒绝级联 |
| **回访** | 第 7 / 30 / 90 天三条回访、当天 24 小时提交窗口、提前/逾期拦截、成长记录、信誉分（100 − 10 × 逾期次数，最低 0） |
| **沟通** | 会话列表、消息、未读数、送养人从审批抽屉发起会话、5 秒轮询 |
| **社区** | 发帖（最多 9 图）、游标分页信息流、点赞 / 收藏（幂等）、评论 / 回复、我的点赞 / 我的收藏、通知中心 |
| **审核** | 关键词黑名单、可插拔 HTTP 审核、腾讯云 TMS/IMS provider（代码与单测完成，演示环境未配置真实密钥）、举报（不能举报自己） |
| **管理后台** | 独立 `admin` 角色；举报处理（已处理记录保留）、宠物下架、帖子/评论删除、待处理举报红点 |
| **工程** | Docker Compose 生产编排、Nginx 反代、健康检查、环境变量校验、迁移脚本、演示数据脚本、单元测试 |

> 除腾讯云审核的真实密钥联调外，以上能力均已在演示环境走通；审核部分的状态见[内容审核与合规](#内容审核与合规)。

## 设计亮点

这一节是项目里最值得讲的部分：每个功能背后都对应一个具体问题和取舍。

### 1. 领养是“带问卷的决策流程”，不是一键申请

- **做法**：申请领养前必须填写住房情况、养宠经验、每天陪伴时长、家人是否同意、补充说明；送养人在审批抽屉里看到问卷、领养人信息和信誉分，再决定同意/拒绝。
- **为什么**：宠物领养是不可逆的生命决策，只靠一句“我想领养”无法判断。问卷把双方需要的信息前置，减少冲动领养和后续退养。
- **取舍**：多了一步表单，会降低申请转化率；但对领养场景，质量比数量重要。

### 2. 回访窗口在查询时计算，不依赖定时任务

- **做法**：每条回访只存 `dueAt`，`opensAt`（当天 00:00）、`closesAt`（+24h）和 `windowState(now)` 都是运行时推导；数据库不存“今天是否可提交”。
- **为什么**：不需要 cron / 消息队列，也不会出现“定时任务没跑，状态就不对”的问题；多实例部署时天然一致。
- **取舍**：每次查询多一次时间计算；换来的是没有调度器的运维成本和状态漂移。

### 3. 信誉分是派生值，不落库

- **做法**：`score = max(0, 100 - 10 × 逾期未提交次数)`，由回访记录实时计算。
- **为什么**：避免“分数字段”和真实回访记录不一致；补交、撤销、数据修复后分数自动正确。
- **取舍**：每次看信誉分要聚合回访记录；当前数据量很小，完全够用。

### 4. 存储与审核都做成可插拔 Provider

- **做法**：`ImageStorage` 和 `ContentModerationProvider` 都是端口 + DI token，`modules/*.module.ts` 里按环境变量绑定实现：

  ```
  图片存储：local（默认） / S3 兼容对象存储（OSS / COS / MinIO）
  内容审核：keyword（默认） / 通用 HTTP / 腾讯云 TMS + IMS
  ```

- **为什么**：本地开发零配置就能跑；上线时只改环境变量，不改业务代码；也避免把某一家云厂商写死。
- **取舍**：多了一层抽象和配置；但 `core/` 不依赖 Mongoose / AWS SDK，测试可以注入 mock，长期维护成本更低。

### 5. 管理员是独立角色，不是“超级用户”

- **做法**：`admin` 只做审核，不能发布宠物、申请领养、发帖、点赞、收藏、举报或发起沟通；成员动作统一挂在路由层的 `MemberGuard` 上，前端再按角色隐藏入口。
- **为什么**：一开始把 admin 做成“owner + 审核权限”，结果管理员既不能发布宠物，又能从管理后台跳到宠物详情去点“立即沟通”。**把权限收敛到一个 guard，比在每个按钮上判断角色更难漏。**
- **取舍**：管理员不能参与社区互动；换来的是权限边界清晰、审计简单。

### 6. 举报处理完不消失，且处理是幂等的

- **做法**：`GET /reports` 返回全部记录，待处理排前面；处理时记录 `handledAction`（忽略 / 删除内容）和 `handledAt`；重复处理不会覆盖第一次的动作，也不会二次删除内容。
- **为什么**：后台需要能回看“我上次忽略了什么”，而不是处理完就查无此条；重复点击/网络重试也不能造成二次删除。
- **取舍**：列表会变长；用状态标签和排序解决，不做物理删除。

### 7. 图片审核不必先搬对象存储

- **做法**：本地 `/uploads/xxx.png` 读文件转 base64，走腾讯云 IMS 的 `FileContent`；`http(s)` 图片走 `FileUrl`。
- **为什么**：上传上限是 5MB，base64 后约 6.7MB，仍在腾讯云 10MB 限制内；不用为了审核再引入对象存储、CDN 和迁移脚本。
- **取舍**：以后把上传上限提到 7.5MB 以上，就需要改成 URL / 对象存储。

### 8. 部署即代码，且每一步可验证

- **做法**：`docker-compose.prod.yml` 编排 web(Nginx) + backend + MongoDB；`deploy.ps1` 检查 Docker、校验 `.env.prod` 没有 `change-me`、等待后端 healthy、请求 `/api/v1/health`；图片和数据库都落在命名卷。
- **为什么**：把“能跑”变成“一条命令能重复跑”，避免上线时靠记忆拼命令。
- **取舍**：多维护一份生产编排和脚本；但换来的是可重复、可交接的部署流程。

### 9. 工程质量：测试 + 可访问性

- **测试**：后端 34 个 suite / 198 条单测，前端 4 个文件 / 17 条测试；关键边界（回访窗口、重复处理、管理员权限、图片兜底）都有覆盖。
- **可访问性**：跳过导航链接、路由切换后焦点归位、`prefers-reduced-motion` 关闭动效、宠物卡片支持键盘 Enter/空格打开。
- **取舍**：测试和 a11y 不直接产生功能，但能防止“改一个功能坏另一个”。

## 技术栈与架构

| 层 | 技术 |
| --- | --- |
| Web | Vue 3.5、Vite、TypeScript、Pinia、Vue Router 4、Element Plus、Vitest |
| API | NestJS 9、Mongoose 6、MongoDB 7、JWT、argon2 |
| 部署 | Docker Compose、Nginx、命名卷、健康检查 |
| 测试 | Jest + mongodb-memory-server、Vitest + @vue/test-utils |

后端是 Clean Architecture，依赖方向只能向内：

```
infra/  ──▶  core/application/  ──▶  core/domain/
(controllers, Mongo, S3, SDK)   (usecases, ports)   (entities, value objects)
```

| 目录 | 职责 | 约束 |
| --- | --- | --- |
| `core/domain/` | 实体、值对象、领域错误 | 不依赖 Mongoose / Express / AWS SDK |
| `core/application/` | 用例、仓储/服务端口 | 只依赖 `core/domain` |
| `infra/` | Controller、Mongo 仓储、S3、腾讯云 SDK | 可以依赖任意层 |
| `modules/` | NestJS 模块，端口绑定实现 | 依赖注入的装配处 |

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

完整业务规则见 [CONTEXT.md](./CONTEXT.md)，架构决策见 [docs/adr/](./docs/adr/)。

## 快速开始

### 本地开发

前置：Node 22、pnpm 12（`corepack` 会按 `packageManager` 自动切换）、MongoDB。

```bash
corepack pnpm install

# 1. 配置后端环境变量
cp apps/backend/.env.example apps/backend/.env
#   Windows: Copy-Item apps\backend\.env.example apps\backend\.env
#   填 MONGODB_URI、JWT_ACCESS_SECRET、JWT_REFRESH_SECRET

# 2. 启动 MongoDB（已有本机 Mongo 可跳过）
docker compose up -d mongodb

# 3. 启动后端（默认 3000）
corepack pnpm --filter backend start:dev

# 4. 配置前端接口地址后启动 Web（默认 5173）
#    apps/web/.env: VITE_API_URL=http://localhost:3000/api/v1
corepack pnpm --filter web dev
```

演示账号（`seed-demo` 会创建 owner / adopter；密码都是 `Password123`）：

| 账号 | 角色 |
| --- | --- |
| `owner@email.com` | 送养人（种子脚本创建） |
| `adopter@email.com` | 领养人（种子脚本创建） |
| `admin@email.com` | 管理员（仅审核；新环境先注册这个邮箱，再执行下面的命令） |

```bash
# 把已注册账号设成管理员：owner / adopter / admin
docker exec animavita_backend node scripts/set-role.cjs admin@email.com admin
```

灌演示数据：

```bash
node apps/backend/scripts/seed-demo.mjs http://localhost:3000
```

### 生产部署

```powershell
Copy-Item deploy\.env.prod.example deploy\.env.prod
# 替换 MONGO_ROOT_PASSWORD / JWT_ACCESS_SECRET / JWT_REFRESH_SECRET
powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1
```

默认站点：`http://localhost:8080`。服务组成：

| 服务 | 作用 |
| --- | --- |
| `web` | Nginx + Vue 构建产物；SPA 回退、静态缓存、`/api` 与 `/uploads` 反代 |
| `backend` | NestJS API；`/api/v1/health` 供健康检查 |
| `mongodb` | 数据库；数据与上传图片都在命名卷 |

上线前必改：`CORS_ORIGIN`、`JWT_ACCESS_SECRET`、`JWT_REFRESH_SECRET`、`MONGO_ROOT_PASSWORD`。所有变量见 [deploy/.env.prod.example](deploy/.env.prod.example)。

## 内容审核与合规

### 三层闸门

| 能力 | 实现 |
| --- | --- |
| 关键词审核 | 发帖 / 评论前匹配黑名单，命中直接 `422` 并提示具体词；词表在 `core/domain/moderation/banned-words.ts` |
| 可插拔审核 | 默认关键词；配 `CONTENT_MODERATION_URL` 走通用 HTTP；配 `TENCENT_SECRET_ID/KEY` 走腾讯云 TMS + IMS |
| 举报 + 后台 | 用户举报帖子/评论；管理员在 `/admin` 处理，删除内容会级联清理评论/点赞/收藏/通知 |

### 腾讯云审核的真实状态

腾讯云 TMS/IMS 的 provider 已经写完：

- 文本：UTF-8 转 base64 调 `TextModeration`，`Block` / `Review` 都拒绝；
- 图片：本地 `/uploads` 读文件转 base64，公网 URL 走 `FileUrl`；
- 9 张图并发审核；外部审核故障时，本地开发默认放行，生产编排默认拒绝（`CONTENT_MODERATION_FAIL_OPEN`）；
- 13 条单测覆盖通过 / 拒绝 / Review / BizType / 本地图片 / 缺图 / 并发 / fail-open / fail-closed。

**但演示环境没有配置真实密钥，线上实际跑的是关键词版。**  
腾讯云链路用 mock 和假密钥验证过 SDK 调用与失败处理，**没有真实成功调用过**；配置方式见 `.env.prod.example`，填 key 后不需要改代码。

```dotenv
TENCENT_SECRET_ID=
TENCENT_SECRET_KEY=
TENCENT_REGION=ap-guangzhou
TENCENT_TMS_BIZ_TYPE=
TENCENT_IMS_BIZ_TYPE=
```

### 协议与隐私

- `/terms` 用户协议、`/privacy` 隐私政策；
- 注册时必须勾选同意；
- 举报、内容删除、管理员角色边界都有服务端校验（前端隐藏只是体验）。

## 测试与质量

```bash
# 后端：Jest + mongodb-memory-server
corepack pnpm --filter backend test

# 前端：Vitest + @vue/test-utils
corepack pnpm --filter web test

# 类型检查
corepack pnpm --filter backend check-types
corepack pnpm --filter web build      # 内含 vue-tsc
```

当前结果：

| 范围 | 结果 |
| --- | --- |
| 后端单测 | **34 suites / 198 tests** 全绿 |
| 前端单测 | **4 files / 17 tests** 全绿 |
| 类型检查 | backend / web 均通过 |

测试重点：回访 24 小时窗口、信誉分计算、重复处理幂等、管理员权限边界、关键词审核、图片兜底、请求层 401 刷新逻辑。

## 已知边界与下一步

| 边界 | 说明 |
| --- | --- |
| 聊天是 5 秒轮询 | 没有 WebSocket；实时性要求更高时再换 |
| 附近列表最多 50 条 | 没有全文搜索 / 城市维度分页 |
| 图片默认存本地卷 | 单机可用；多实例需要切 S3 兼容对象存储 |
| 审核覆盖发帖/评论 | 宠物备注、聊天消息暂未接入 |
| 腾讯云未真实联调 | provider 与单测完成，缺账号密钥；线上目前是关键词 |
| 无 CI/CD | 部署靠 `deploy.ps1`，后续可接 GitHub Actions |
| 管理员无独立审计日志 | 举报处理有动作/时间记录，其他后台操作暂未留痕 |

下一步优先级：公网域名 + HTTPS → 真实内容安全密钥 → WebSocket → 搜索/分页 → CI。

## 目录结构

```
apps/web                 Vue 3 + Vite + Pinia + Element Plus
apps/backend             NestJS API（Clean Architecture）
  src/core/domain        实体、值对象、领域错误
  src/core/application   用例、端口
  src/infra              Controller、Mongo、S3、腾讯云 SDK
  src/modules            NestJS 模块与端口绑定
  scripts                迁移 / 种子 / 冒烟测试脚本
apps/mobile              上游 Expo 移动端（保留）
deploy                   nginx.conf、.env.prod.example、deploy.ps1
docker-compose.yml       本地开发编排
docker-compose.prod.yml  生产编排
```

## 上游与许可

- 上游项目：[animavita/animavita](https://github.com/animavita/animavita)（v2 分支）
- 领域词汇与业务规则：[CONTEXT.md](./CONTEXT.md)
- 架构决策：[docs/adr/](./docs/adr/)
- 贡献指南：[CONTRIBUTING.md](./CONTRIBUTING.md)
- 许可证：[GPL-2.0](./LICENSE.md)

本 fork 的新增部分（Web 端、领养问卷/回访/信誉分、社区、内容审核与管理后台、生产部署）按同一许可证发布。
