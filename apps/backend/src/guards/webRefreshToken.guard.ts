import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class WebRefreshTokenGuard extends AuthGuard('jwt-web-refresh') {}
