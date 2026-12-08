import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import UserSessionRepository, {
  USER_SESSION_REPOSITORY,
} from '../../core/application/repositories/user-session.repository';

export type JwtPayload = {
  sub: string;
  email: string;
  sessionId: string;
};

@Injectable()
export class AccessTokenStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    readonly configService: ConfigService,
    @Inject(USER_SESSION_REPOSITORY)
    private readonly sessionRepository: UserSessionRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    // 只验签名不够：退出登录会删除会话，此时手上的 access token 仍在有效期内，
    // 必须核对会话是否还存在，否则「退出」之后旧令牌还能继续访问。
    const session = await this.sessionRepository.getById(payload.sessionId);

    if (!session || session.userId !== payload.sub) {
      throw new UnauthorizedException('Session expired');
    }

    return payload;
  }
}
