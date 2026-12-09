import Report from './report';

describe('Report', () => {
  const base = {
    reporterId: 'user-1',
    targetType: 'post',
    targetId: 'post-1',
    reason: 'spam',
  };

  it('starts as pending without a handled action', () => {
    const report = Report.create(base);

    expect(report.status).toBe('pending');
    expect(report.handledAction).toBeNull();
    expect(report.handledAt).toBeNull();
  });

  it('records the action and time when handled', () => {
    const report = Report.create(base);

    report.handle('remove');

    expect(report.status).toBe('handled');
    expect(report.handledAction).toBe('remove');
    expect(report.handledAt).toBeInstanceOf(Date);
  });

  it('keeps the first result when handled twice', () => {
    const report = Report.create(base);

    report.handle('remove');
    const firstHandledAt = report.handledAt;
    report.handle('dismiss');

    expect(report.handledAction).toBe('remove');
    expect(report.handledAt).toBe(firstHandledAt);
  });

  it('restores stored handling fields', () => {
    const handledAt = new Date('2026-12-09T10:00:00.000Z');
    const report = Report.create({
      ...base,
      status: 'handled',
      handledAction: 'dismiss',
      handledAt,
    });

    expect(report.status).toBe('handled');
    expect(report.handledAction).toBe('dismiss');
    expect(report.handledAt).toEqual(handledAt);
  });
});
