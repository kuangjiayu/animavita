import FollowUp from './follow-up';

export const REPUTATION_BASE = 100;
export const PENALTY_PER_MISSED = 10;

export type Reputation = {
  score: number;
  missedCount: number;
  completedCount: number;
  pendingCount: number;
};

/**
 * 领养信誉分：满分 100，每次错过回访扣 10 分，最低 0。
 * 全部由已有的回访记录推导出来，不额外存字段——
 * 规则改了（比如改成扣 15 分）也只需要改这里，历史数据自动跟着变。
 */
export function calculateReputation(
  followUps: FollowUp[],
  now = new Date(),
): Reputation {
  let missedCount = 0;
  let completedCount = 0;
  let pendingCount = 0;

  for (const followUp of followUps) {
    const state = followUp.windowState(now);

    if (state === 'missed') missedCount += 1;
    else if (state === 'done') completedCount += 1;
    else pendingCount += 1;
  }

  const score = Math.max(0, REPUTATION_BASE - missedCount * PENALTY_PER_MISSED);

  return { score, missedCount, completedCount, pendingCount };
}
