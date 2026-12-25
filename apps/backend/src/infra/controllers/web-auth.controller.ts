import {
  Body,
  Controller,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CreateUserRequest, SignInRequest } from '@animavita/types';
import { AuthService } from '../../auth/auth.service';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { WebRefreshPayload } from '../../auth/strategies/webRefreshToken.strategy';
import {
  clearWebSessionCookies,
  setWebCsrfCookie,
  setWebSessionCookies,
} from '../../auth/web-auth.cookies';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import { CsrfGuard } from '../../guards/csrf.guard';
import { WebRefreshTokenGuard } from '../../guards/webRefreshToken.guard';
import SignIn from '../../core/application/usecases/common/sign-in/sign-in';

type WebSessionResponse = {
  accessToken: string;
  name: string;
};

@Controller('api/v1/auth/web')
export class WebAuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly signIn: SignIn,
  ) {}

  @Post('signUp')
  async signUp(
    @Body() user: CreateUserRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<WebSessionResponse> {
    await this.authService.signUp(user);
    return await this.startSession(user.email, user.password, res);
  }

  @Post('signIn')
  @HttpCode(200)
  async signInUser(
    @Body() user: SignInRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<WebSessionResponse> {
    return await this.startSession(user.email, user.password, res);
  }

  @Post('refresh')
  @HttpCode(200)
  @UseGuards(CsrfGuard, WebRefreshTokenGuard)
  async refresh(
    @User() user: WebRefreshPayload,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ accessToken: string }> {
    const session = await this.authService.refreshTokens(
      user.sub,
      user.sessionId,
      user.refreshToken,
    );
    setWebSessionCookies(res, session.sessionId, session.refreshToken);
    return { accessToken: session.accessToken };
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(AccessTokenGuard, CsrfGuard)
  async logout(
    @User() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ message: string }> {
    await this.authService.logout(user.sessionId);
    clearWebSessionCookies(res);
    return { message: 'User successfully logout' };
  }

  private async startSession(
    email: string,
    password: string,
    res: Response,
  ): Promise<WebSessionResponse> {
    const session = await this.signIn.execute({ email, password });
    setWebSessionCookies(res, session.sessionId, session.refreshToken);
    setWebCsrfCookie(res);
    return { accessToken: session.accessToken, name: session.name };
  }
}
