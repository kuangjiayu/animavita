import { UnauthorizedError } from '../../../../domain/errors';
import ListReports from './list-reports';

describe('ListReports', () => {
  const reportRepository = {
    countPending: jest.fn(),
    listAll: jest.fn(),
  };
  const userRepository = { getById: jest.fn() };

  const usecase = new ListReports(
    reportRepository as any,
    userRepository as any,
    {} as any,
    {} as any,
  );

  beforeEach(() => jest.clearAllMocks());

  describe('pendingCount', () => {
    it('returns the pending count for admins', async () => {
      userRepository.getById.mockResolvedValue({ role: { isAdmin: true } });
      reportRepository.countPending.mockResolvedValue(3);

      await expect(usecase.pendingCount('admin-1')).resolves.toBe(3);
      expect(reportRepository.countPending).toHaveBeenCalledTimes(1);
    });

    it('rejects members without touching the report repository', async () => {
      userRepository.getById.mockResolvedValue({ role: { isAdmin: false } });

      await expect(usecase.pendingCount('user-1')).rejects.toBeInstanceOf(
        UnauthorizedError,
      );
      expect(reportRepository.countPending).not.toHaveBeenCalled();
    });
  });
});
