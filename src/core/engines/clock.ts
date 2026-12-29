export interface Clock {
  now(): number;
}

export const systemClock: Clock = {
  now: () => Date.now(),
};

export function createControlledClock(initialMs: number): {
  now: () => number;
  advanceBy: (ms: number) => void;
  set: (ms: number) => void;
} {
  let current = initialMs;
  return {
    now: () => current,
    advanceBy: (ms: number) => {
      current += ms;
    },
    set: (ms: number) => {
      current = ms;
    },
  };
}

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
export const GRACE_PERIOD_MS = 12 * HOUR_MS;
export const CLOCK_BACKWARD_TOLERANCE_MS = 60 * 1000;

export function detectClockTampering(now: number, lastSeenTimestamp: number): boolean {
  if (!lastSeenTimestamp || lastSeenTimestamp <= 0) return false;
  return now < lastSeenTimestamp - CLOCK_BACKWARD_TOLERANCE_MS;
}

export function formatRemainingTime(ms: number): string {
  if (ms <= 0) return '0m';
  const totalMinutes = Math.floor(ms / (60 * 1000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}
