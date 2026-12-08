# 一键部署脚本（Windows PowerShell）
#
# 用法：deploy\deploy.ps1
# 前置：已安装 Docker Desktop，且 deploy\.env.prod 已按模板填好

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$envFile = Join-Path $root 'deploy\.env.prod'

# Docker Desktop 没启动时，docker 命令会报「找不到命名管道」，这里提前给出可读提示
docker info --format '{{.ServerVersion}}' *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host 'Docker 没有运行。请先启动 Docker Desktop，等右下角图标变绿后重试。' -ForegroundColor Red
  exit 1
}

if (-not (Test-Path $envFile)) {
  Write-Host '缺少 deploy\.env.prod' -ForegroundColor Red
  Write-Host '请先复制模板并填写密钥：' -ForegroundColor Yellow
  Write-Host '  Copy-Item deploy\.env.prod.example deploy\.env.prod'
  exit 1
}

# 密钥仍是示例值时拒绝部署，避免把默认密钥带上线
$envContent = Get-Content $envFile -Raw
if ($envContent -match 'change-me') {
  Write-Host 'deploy\.env.prod 里还有 change-me 占位符，请先替换成真实密钥' -ForegroundColor Red
  exit 1
}

Write-Host '1/4 构建镜像…' -ForegroundColor Cyan
docker compose -f docker-compose.prod.yml --env-file deploy/.env.prod build
if ($LASTEXITCODE -ne 0) {
  Write-Host '镜像构建失败，请检查网络或 Docker 代理设置' -ForegroundColor Red
  exit 1
}

Write-Host '2/4 启动服务…' -ForegroundColor Cyan
docker compose -f docker-compose.prod.yml --env-file deploy/.env.prod up -d
if ($LASTEXITCODE -ne 0) {
  Write-Host '服务启动失败' -ForegroundColor Red
  exit 1
}

Write-Host '3/4 等待服务健康…' -ForegroundColor Cyan
$healthy = $false
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Seconds 3
  $status = docker inspect --format '{{.State.Health.Status}}' animavita_backend 2>$null
  if ($LASTEXITCODE -ne 0) { $status = 'creating' }
  if ($status -eq 'healthy') { $healthy = $true; break }
  Write-Host "  等待后端就绪… ($status)"
}

if (-not $healthy) {
  Write-Host '后端在 2 分钟内没有进入 healthy 状态，查看日志：' -ForegroundColor Red
  Write-Host '  docker compose -f docker-compose.prod.yml logs --tail=50 backend'
  exit 1
}

Write-Host '4/4 验证接口…' -ForegroundColor Cyan
$port = '8080'
if ($envContent -match 'WEB_PORT=(\d+)') { $port = $Matches[1] }

try {
  $health = Invoke-RestMethod "http://localhost:$port/api/v1/health" -TimeoutSec 10
  Write-Host "  健康检查：$($health.status)" -ForegroundColor Green
  Write-Host ''
  Write-Host "部署完成：http://localhost:$port" -ForegroundColor Green
} catch {
  Write-Host '接口不可达，查看 Nginx 日志：' -ForegroundColor Red
  Write-Host '  docker compose -f docker-compose.prod.yml logs web'
  exit 1
}
