# 前端生产镜像：pnpm 构建 → Nginx 托管静态文件
FROM node:22.23.4 AS build
RUN npm i -g pnpm@12.18.0

WORKDIR /app

# 先只拷贝依赖清单，利用 Docker 层缓存：源码改动不会导致重新装依赖
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/
COPY patches ./patches
RUN pnpm install --frozen-lockfile

COPY apps/web ./apps/web

# 构建时注入后端地址；同域部署时留空即可（走相对路径 /api/v1）
ARG VITE_API_URL=
ENV VITE_API_URL=$VITE_API_URL

RUN pnpm --filter web build

FROM nginx:1.27-alpine AS runtime
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
