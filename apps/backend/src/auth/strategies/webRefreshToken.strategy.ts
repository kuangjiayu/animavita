import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { WEB_REFRESH_COOKIE, WEB_SESSION_COOKIE } from '../web-auth.cookies';
import { JwtPayload } from './accessToken.strategy';

export type WebRefreshPayload = JwtPayload & {
  refreshToken: string;
  sessionId: string;
};

@Injectable()
export class WebRefreshTokenStrategy extends PassportStrategy(
  Strategy,
  'jwt-web-refresh',
) {
  constructor(readonly configService: ConfigService) {
    super({
      jwtFromRequest: (req: Request) =>
        req.cookies?.[WEB_REFRESH_COOKIE] ?? null,
      secretOrKey: configService.get<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: any): WebRefreshPayload {
    const refreshToken = req.cookies?.[WEB_REFRESH_COOKIE];
    const sessionId = req.cookies?.[WEB_SESSION_COOKIE];

    if (!refreshToken || !sessionId) {
      throw new UnauthorizedException('Missing refresh session');
    }

    return { ...payload, refreshToken, sessionId };
  }
}
