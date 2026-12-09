import { UserRole, UserRoles } from './role';

describe('UserRole', () => {
  describe('when input is invalid', () => {
    it('throws an error', () => {
      expect(() => UserRole.create('invalid')).toThrowError(
        'Invalid role: invalid',
      );
    });
  });

  describe('when input is valid', () => {
    it('sets the value', () => {
      expect(UserRole.create('admin').getValue()).toEqual('admin');
      expect(UserRole.create('adopter').getValue()).toEqual('adopter');
      expect(UserRole.create('owner').getValue()).toEqual('owner');
    });
  });

  describe('equals', () => {
    it('returns true for same roles', () => {
      const role1 = UserRole.create(UserRoles.Admin);
      const role2 = UserRole.create(UserRoles.Admin);

      expect(role1.equals(role2)).toBe(true);
    });

    it('returns false for different roles', () => {
      const role1 = UserRole.create(UserRoles.Admin);
      const role2 = UserRole.create(UserRoles.Owner);

      expect(role1.equals(role2)).toBe(false);
    });
  });

  describe('role type getters', () => {
    it('returns true for isOwner when role is owner', () => {
      const role = UserRole.create(UserRoles.Owner);
      expect(role.isOwner).toBe(true);
      expect(role.isAdopter).toBe(false);
      expect(role.isAdmin).toBe(false);
    });

    it('returns true for isAdopter when role is adopter', () => {
      const role = UserRole.create(UserRoles.Adopter);
      expect(role.isAdopter).toBe(true);
      expect(role.isOwner).toBe(false);
      expect(role.isAdmin).toBe(false);
    });

    it('returns true for isAdmin when role is admin', () => {
      const role = UserRole.create(UserRoles.Admin);
      expect(role.isAdmin).toBe(true);
      expect(role.isOwner).toBe(false);
      expect(role.isAdopter).toBe(false);
    });
  });

  describe('when the role is admin', () => {
    it('is admin but neither owner nor adopter', () => {
      const role = UserRole.create('admin');

      expect(role.isAdmin).toBe(true);
      // 管理员只负责审核，不参与送养与领养
      expect(role.isOwner).toBe(false);
      expect(role.isAdopter).toBe(false);
    });
  });

  describe('isMember', () => {
    it('is true for owner and adopter but false for admin', () => {
      expect(UserRole.create('owner').isMember).toBe(true);
      expect(UserRole.create('adopter').isMember).toBe(true);
      // 管理员只审核，不算社区成员
      expect(UserRole.create('admin').isMember).toBe(false);
    });
  });
});
