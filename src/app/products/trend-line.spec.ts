import { toTrendLine } from './trend-line';

describe('toTrendLine', () => {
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
      { month: '2025-12', index: 100 },
      { month: '2026-01', index: 100 },
      { month: '2026-02', index: 100 },
    ]);

    expect(chart?.length).toBe(2);
    expect(chart?.hasGap).toBe(false);
    expect(chart?.line.match(/M/g)).toHaveLength(1);
    expect(chart?.first.month).toBe('2025-12');
    expect(chart?.last.month).toBe('2026-02');
  });

  it('stops the line and the area at a missing month, and keeps its room', () => {
    const chart = toTrendLine([
      { month: '2026-01', index: 100 },
      { month: '2026-02', index: 100 },
      { month: '2026-05', index: 100 },
    ]);

    expect(chart?.length).toBe(4);
    expect(chart?.hasGap).toBe(true);
    expect(chart?.line.replace(/ 0\.\d+/g, ' y')).toBe('M0 yL0 yL1 yM4 yL4 y');
    expect(chart?.area.replace(/ 0\.\d+/g, ' y')).toBe('M0 1L0 yL1 yV1ZM4 1L4 yV1Z');
  });
});
