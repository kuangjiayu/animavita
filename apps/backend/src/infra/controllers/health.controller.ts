import { Controller, Get } from '@nestjs/common';

/**
 * 健康检查：给容器编排、Nginx 与云平台探活用。
 * 不查数据库——数据库挂了应该由业务接口暴露，健康检查只回答「进程是否活着」。
 */
@Controller('api/v1/health')
export class HealthController {
  private readonly startedAt = Date.now();

  @Get()
  check() {
    return {
      status: 'ok',
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
      timestamp: new Date().toISOString(),
    };
  }
}
