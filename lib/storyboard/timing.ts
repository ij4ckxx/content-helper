export function distributeTiming(duration: number, count: number) {
  if (count <= 0) return [];
  return Array.from({ length: count }, (_, index) => ({
    start: Number(((duration * index) / count).toFixed(2)),
    end: index === count - 1 ? duration : Number(((duration * (index + 1)) / count).toFixed(2)),
  }));
}

export function calculateImageTimings(sceneDuration: number, customDurations: readonly (number | null)[]) {
  const usesCustomTiming = customDurations.some((duration) => duration !== null);
  if (!usesCustomTiming) return { timings: distributeTiming(sceneDuration, customDurations.length), customValid: true };
  const complete = customDurations.every((duration): duration is number => duration !== null && duration > 0);
  const total = complete ? customDurations.reduce<number>((sum, duration) => sum + (duration ?? 0), 0) : 0;
  if (!complete || Math.abs(total - sceneDuration) > .005) return { timings: distributeTiming(sceneDuration, customDurations.length), customValid: false };
  let elapsed = 0;
  const timings = customDurations.map((duration, index) => { const start = elapsed; elapsed += duration ?? 0; return { start: Number(start.toFixed(2)), end: index === customDurations.length - 1 ? sceneDuration : Number(elapsed.toFixed(2)) }; });
  return { timings, customValid: true };
}
