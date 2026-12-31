import { toTrendLine } from './trend-line';

describe('toTrendLine', () => {
  function rounded(path = ''): string {
    return path.replace(/0\.\d+/g, (height) => Number(height).toFixed(2));
  }

  it('has nothing to draw with fewer than two months', () => {
    expect(toTrendLine([])).toBeNull();
    expect(toTrendLine([{ month: '2026-11', index: 120 }])).toBeNull();
  });

  it('starts at zero, with the highest value near the top', () => {
    const chart = toTrendLine([
      { month: '2026-10', index: 200 },
      { month: '2026-11', index: 100 },
    ]);

    expect(chart?.baseHeight).toBeCloseTo(0.46);
    const heights = [...(chart?.line ?? '').matchAll(/L\d+ ([\d.]+)/g)].map(
      ([, y]) => 1 - Number(y),
    );
    expect(heights[0]).toBeCloseTo(0.92);
    expect(heights[1]).toBeCloseTo(0.46);
  });

  it('keeps the average of the base year inside the chart when every value is below it', () => {
    const chart = toTrendLine([
      { month: '2026-10', index: 50 },
      { month: '2026-11', index: 80 },
    ]);

    expect(chart?.baseHeight).toBeCloseTo(0.92);
  });

  it('finds the highest and the lowest month, the latest one if several are equal', () => {
    const chart = toTrendLine([
      { month: '2026-01', index: 90 },
      { month: '2026-02', index: 130 },
      { month: '2026-03', index: 90 },
      { month: '2026-04', index: 130 },
      { month: '2026-05', index: 110 },
    ]);

    expect(chart?.highest).toEqual({ month: '2026-04', index: 130 });
    expect(chart?.lowest).toEqual({ month: '2026-03', index: 90 });
  });

  it('counts the months across the turn of the year', () => {
    const chart = toTrendLine([
      { month: '2025-12', index: 184 },
      { month: '2026-01', index: 92 },
      { month: '2026-02', index: 46 },
    ]);

    expect(chart?.length).toBe(2);
    expect(chart?.hasGap).toBe(false);
    expect(rounded(chart?.line)).toBe('M0 0.08L0 0.08L1 0.54L2 0.77');
    expect(chart?.first.month).toBe('2025-12');
    expect(chart?.last.month).toBe('2026-02');
  });

  it('stops the line and the area at a missing month, and keeps its room', () => {
    const chart = toTrendLine([
      { month: '2026-01', index: 184 },
      { month: '2026-02', index: 92 },
      { month: '2026-05', index: 46 },
    ]);

    expect(chart?.length).toBe(4);
    expect(chart?.hasGap).toBe(true);
    expect(rounded(chart?.line)).toBe('M0 0.08L0 0.08L1 0.54M4 0.77L4 0.77');
    expect(rounded(chart?.area)).toBe('M0 1L0 0.08L1 0.54V1ZM4 1L4 0.77V1Z');
  });
});
