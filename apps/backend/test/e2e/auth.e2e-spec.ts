import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';

import * as request from 'supertest';
import * as cookieParser from 'cookie-parser';

import {
  TestMongoDataServicesModule,
  closeInMongodConnection,
} from '../utils/in-memory-mongo';
import { createUserMock } from '../mocks/user';
import { AuthModule } from '../../src/modules/auth.module';
import { AuthService } from '../../src/auth/auth.service';
import { UserModule } from '../../src/modules/user.module';
import SignIn from '../../src/core/application/usecases/common/sign-in/sign-in';
import UserSessionRepository, {
  USER_SESSION_REPOSITORY,
} from '../../src/core/application/repositories/user-session.repository';

const setup = async () => {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      TestMongoDataServicesModule,
      UserModule,
      AuthModule,
      ConfigModule.forRoot({ isGlobal: true }),
    ],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.use(cookieParser());
  const service = moduleFixture.get<AuthService>(AuthService);
  const signInUsecase = moduleFixture.get<SignIn>(SignIn);
  const sessionRepository = moduleFixture.get<UserSessionRepository>(
    USER_SESSION_REPOSITORY,
  );

  await app.init();

  return {
    app,
    service,
    signInUsecase,
    sessionRepository,
  };
};

const tomorrow = () => {
  const date = new Date();
  return date.setDate(date.getDate() + 1);
};

const readSetCookies = (headers: Record<string, unknown>): string[] => {
  const raw = headers['set-cookie'];
  if (!raw) return [];
  return Array.isArray(raw) ? (raw as string[]) : [String(raw)];
};

const cookieValue = (
  headers: Record<string, unknown>,
  name: string,
): string | undefined => {
  const prefix = `${name}=`;
  const cookie = readSetCookies(headers).find((value) =>
    value.startsWith(prefix),
  );
  if (!cookie) return undefined;
  return decodeURIComponent(cookie.slice(prefix.length).split(';')[0]);
};

describe('Authentication (e2e)', () => {
  describe('/POST auth/signUp', () => {
    it('returns a successful message', async () => {
      const { app } = await setup();

      const { body } = await request(app.getHttpServer())
        .post('/api/v1/auth/signUp')
        .send(createUserMock)
        .expect(201);

      expect(body).toEqual({
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
        sessionId: expect.any(String),
        name: 'Grosbilda',
      });

      await app.close();
    });
  });

  describe('/GET auth/logout', () => {
    it('returns a successful message', async () => {
      const { app, service, signInUsecase } = await setup();

      const { accessToken } = await service.signUp(createUserMock).then(() =>
        signInUsecase.execute({
          email: createUserMock.email,
          password: createUserMock.password,
        }),
      );

      await request(app.getHttpServer())
        .get('/api/v1/auth/logout')
        .auth(accessToken, { type: 'bearer' })
        .expect(200);

      await app.close();
    });

    it('deletes session and prevents token refresh after logout', async () => {
      const { app, service, signInUsecase } = await setup();

      const { accessToken, refreshToken, sessionId } = await service
        .signUp(createUserMock)
        .then(() =>
          signInUsecase.execute({
            email: createUserMock.email,
            password: createUserMock.password,
          }),
        );

      await request(app.getHttpServer())
        .get('/api/v1/auth/logout')
        .auth(accessToken, { type: 'bearer' })
        .expect(200);

      await request(app.getHttpServer())
        .get('/api/v1/auth/refresh')
        .auth(refreshToken, { type: 'bearer' })
        .set('session-id', sessionId)
        .expect(403);

      await app.close();
    });
  });

  describe('/GET auth/refresh', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('returns new tokens and rotates refresh token', async () => {
      const { app, service, signInUsecase } = await setup();

      const { accessToken, refreshToken, sessionId } = await service
        .signUp(createUserMock)
        .then(() =>
          signInUsecase.execute({
            email: createUserMock.email,
            password: createUserMock.password,
          }),
        );

      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: tomorrow(),
      });

      const { body } = await request(app.getHttpServer())
        .get('/api/v1/auth/refresh')
        .auth(refreshToken, { type: 'bearer' })
        .set('session-id', sessionId)
        .expect(200);

      expect(body).toEqual({
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
        sessionId: expect.any(String),
      });

      expect(body.accessToken).not.toEqual(accessToken);
      expect(body.refreshToken).not.toEqual(refreshToken);
      expect(body.sessionId).toEqual(sessionId);

      await app.close();
    });

    it('fails without session-id header', async () => {
      const { app, service, signInUsecase } = await setup();

      const { refreshToken } = await service.signUp(createUserMock).then(() =>
        signInUsecase.execute({
          email: createUserMock.email,
          password: createUserMock.password,
        }),
      );

      await request(app.getHttpServer())
        .get('/api/v1/auth/refresh')
        .auth(refreshToken, { type: 'bearer' })
        .expect(422);

      await app.close();
    });

    it('fails with invalid session-id', async () => {
      const { app, service, signInUsecase } = await setup();

      const { refreshToken } = await service.signUp(createUserMock).then(() =>
        signInUsecase.execute({
          email: createUserMock.email,
          password: createUserMock.password,
        }),
      );

      await request(app.getHttpServer())
        .get('/api/v1/auth/refresh')
        .auth(refreshToken, { type: 'bearer' })
        .set('session-id', '507f1f77bcf86cd799439011')
        .expect(403);

      await app.close();
    });

    it('fails with expired/deleted session', async () => {
      const { app, service, signInUsecase, sessionRepository } = await setup();

      const { refreshToken, sessionId } = await service
        .signUp(createUserMock)
        .then(() =>
          signInUsecase.execute({
            email: createUserMock.email,
            password: createUserMock.password,
          }),
        );

      await sessionRepository.delete(sessionId);

      await request(app.getHttpServer())
        .get('/api/v1/auth/refresh')
        .auth(refreshToken, { type: 'bearer' })
        .set('session-id', sessionId)
        .expect(403);

      await app.close();
    });

    it('invalidates session when token reuse is detected', async () => {
      const { app, service, signInUsecase } = await setup();

      const { refreshToken, sessionId } = await service
        .signUp(createUserMock)
        .then(() =>
          signInUsecase.execute({
            email: createUserMock.email,
            password: createUserMock.password,
          }),
        );

      // Attacker steals the refresh token and uses it first (gets new tokens)
      const { body: attackerTokens } = await request(app.getHttpServer())
        .get('/api/v1/auth/refresh')
        .auth(refreshToken, { type: 'bearer' })
        .set('session-id', sessionId)
        .expect(200);

      // Legitimate user tries to use OLD refresh token - triggers reuse detection
      // This should invalidate the entire session
      await request(app.getHttpServer())
        .get('/api/v1/auth/refresh')
        .auth(refreshToken, { type: 'bearer' })
        .set('session-id', sessionId)
        .expect(403);

      // Critical: Attacker's NEW token should now ALSO be invalid (session deleted)
      await request(app.getHttpServer())
        .get('/api/v1/auth/refresh')
        .auth(attackerTokens.refreshToken, { type: 'bearer' })
        .set('session-id', sessionId)
        .expect(403);

      await app.close();
    });
  });

  describe('Web cookie authentication', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('signs up with HttpOnly cookies and hides the refresh token', async () => {
      const { app } = await setup();
      const agent = request.agent(app.getHttpServer());

      const response = await agent
        .post('/api/v1/auth/web/signUp')
        .send(createUserMock)
        .expect(201);

      expect(response.body).toEqual({
        accessToken: expect.any(String),
        name: 'Grosbilda',
      });
      expect(response.body.refreshToken).toBeUndefined();
      expect(response.body.sessionId).toBeUndefined();

      const cookies = readSetCookies(response.headers);
      const refresh = cookies.find((value) =>
        value.startsWith('animavita_refresh='),
      );
      const session = cookies.find((value) =>
        value.startsWith('animavita_session='),
      );
      const csrf = cookies.find((value) => value.startsWith('animavita_csrf='));

      expect(refresh).toMatch(/HttpOnly/);
      expect(refresh).toMatch(/Path=\/api\/v1\/auth/);
      expect(refresh).toMatch(/SameSite=Lax/);
      expect(session).toMatch(/HttpOnly/);
      expect(csrf).not.toMatch(/HttpOnly/);
      expect(csrf).toMatch(/Path=\/(;|$)/);

      await app.close();
    });

    it('refreshes with cookies and requires the CSRF header', async () => {
      const { app, service } = await setup();
      await service.signUp(createUserMock);

      const agent = request.agent(app.getHttpServer());
      const login = await agent
        .post('/api/v1/auth/web/signIn')
        .send({
          email: createUserMock.email,
          password: createUserMock.password,
        })
        .expect(200);

      expect(login.body).toEqual({
        accessToken: expect.any(String),
        name: 'Grosbilda',
      });

      const csrf = cookieValue(login.headers, 'animavita_csrf');
      const oldRefresh = cookieValue(login.headers, 'animavita_refresh');
      const oldAccess = login.body.accessToken;

      await agent.post('/api/v1/auth/web/refresh').expect(403);
      await agent
        .post('/api/v1/auth/web/refresh')
        .set('x-csrf-token', 'wrong-token')
        .expect(403);

      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: tomorrow(),
      });

      const response = await agent
        .post('/api/v1/auth/web/refresh')
        .set('x-csrf-token', csrf)
        .expect(200);

      expect(response.body).toEqual({
        accessToken: expect.any(String),
      });
      expect(response.body.refreshToken).toBeUndefined();
      expect(response.body.accessToken).not.toEqual(oldAccess);
      expect(cookieValue(response.headers, 'animavita_refresh')).not.toEqual(
        oldRefresh,
      );

      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .auth(response.body.accessToken, { type: 'bearer' })
        .expect(200);

      await app.close();
    });

    it('requires CSRF on logout, clears cookies and revokes the session', async () => {
      const { app, service } = await setup();
      await service.signUp(createUserMock);

      const agent = request.agent(app.getHttpServer());
      const login = await agent
        .post('/api/v1/auth/web/signIn')
        .send({
          email: createUserMock.email,
          password: createUserMock.password,
        })
        .expect(200);

      const csrf = cookieValue(login.headers, 'animavita_csrf');
      const sessionId = cookieValue(login.headers, 'animavita_session');
      const oldRefresh = cookieValue(login.headers, 'animavita_refresh');
      const accessToken = login.body.accessToken;

      await agent
        .post('/api/v1/auth/web/logout')
        .auth(accessToken, { type: 'bearer' })
        .expect(403);

      const logout = await agent
        .post('/api/v1/auth/web/logout')
        .auth(accessToken, { type: 'bearer' })
        .set('x-csrf-token', csrf)
        .expect(200);

      expect(readSetCookies(logout.headers).join(';')).toMatch(
        /animavita_refresh=;/,
      );
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .auth(accessToken, { type: 'bearer' })
        .expect(401);

      await request(app.getHttpServer())
        .post('/api/v1/auth/web/refresh')
        .set(
          'Cookie',
          `animavita_refresh=${oldRefresh}; animavita_session=${sessionId}; animavita_csrf=${csrf}`,
        )
        .set('x-csrf-token', csrf)
        .expect(403);

      await app.close();
    });
  });

  afterEach(async () => {
    await closeInMongodConnection();
  });
});
