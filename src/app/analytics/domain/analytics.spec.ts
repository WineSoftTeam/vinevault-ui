import { customHistoryRange } from './analytics';

describe('Analytics custom ranges', () => {
  const now = Date.parse('2026-11-28T12:00:00Z');
  it('normalizes timezone-aware dates without losing their instant', () => {
    expect(customHistoryRange('2026-11-27T07:00:00-05:00', '2026-11-28T07:00:00-05:00', now)).toEqual({ start: '2026-11-27T12:00:00.000Z', end: '2026-11-28T12:00:00.000Z' });
  });
  it('allows exactly 30 days', () => {
    expect(customHistoryRange('2026-10-29T12:00:00Z', '2026-11-28T12:00:00Z', now)).not.toBeNull();
  });
  for (const [start, end] of [['', ''], ['invalid', '2026-11-28'], ['2026-11-28', '2026-11-27'], ['2026-11-28', '2026-11-28'], ['2026-11-27', '2026-11-29'], ['2026-10-28', '2026-11-28']]) {
    it(`rejects invalid range ${start} to ${end}`, () => expect(customHistoryRange(start, end, now)).toBeNull());
  }
});
