export function distributeTiming(duration: number, count: number) {
  if (count <= 0) return [];
  return Array.from({ length: count }, (_, index) => ({
    start: Number(((duration * index) / count).toFixed(2)),
    end: index === count - 1 ? duration : Number(((duration * (index + 1)) / count).toFixed(2)),
  }));
}
