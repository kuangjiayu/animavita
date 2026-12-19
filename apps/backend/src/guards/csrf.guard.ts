import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import { Request } from 'express';
import { WEB_CSRF_COOKIE, WEB_CSRF_HEADER } from '../auth/web-auth.cookies';

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const cookieToken = request.cookies?.[WEB_CSRF_COOKIE];
    const headerToken = request.get(WEB_CSRF_HEADER);

    if (
      !cookieToken ||
      !headerToken ||
      !timingSafeEqual(digest(cookieToken), digest(headerToken))
    ) {
      throw new ForbiddenException('Invalid CSRF token');
    }

    return true;
  }
}
