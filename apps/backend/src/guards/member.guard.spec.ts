import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { MemberGuard } from './member.guard';
import UserRepository from '../core/application/repositories/user.repository';

describe('MemberGuard', () => {
  const getById = jest.fn();
  const guard = new MemberGuard({
    getById,
  } as unknown as UserRepository);

  function contextFor(payload: unknown): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user: payload }),
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => getById.mockReset());

  it('allows owners', async () => {
    getById.mockResolvedValue({ role: { isMember: true } });

    await expect(
      guard.canActivate(contextFor({ sub: 'user-1' })),
    ).resolves.toBe(true);
  });

  it('allows adopters', async () => {
    getById.mockResolvedValue({ role: { isMember: true } });

    await expect(
      guard.canActivate(contextFor({ sub: 'user-2' })),
    ).resolves.toBe(true);
  });

  it('rejects admins with 403, not 401', async () => {
    getById.mockResolvedValue({ role: { isMember: false } });

    await expect(
      guard.canActivate(contextFor({ sub: 'admin-1' })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects a request without a user id', async () => {
    await expect(guard.canActivate(contextFor(undefined))).rejects.toThrow(
      ForbiddenException,
    );
    expect(getById).not.toHaveBeenCalled();
  });

  it('rejects when the user no longer exists', async () => {
    getById.mockResolvedValue(null);

    await expect(
      guard.canActivate(contextFor({ sub: 'deleted-user' })),
    ).rejects.toThrow(ForbiddenException);
  });
});
