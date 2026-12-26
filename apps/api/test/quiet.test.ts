import { DEFAULT_PREFS } from '@moose/shared';
import { expect, it } from 'vitest';
import { afterQuiet } from '../src/alerts.ts';

const p = { ...DEFAULT_PREFS, tz: 'America/Toronto' }, at = (s: string) => Date.parse(s), out = (s: string, more = {}) => new Date(afterQuiet({ ...p, ...more }, at(s))).toISOString().slice(0, 16);
it('holds alerts until morning, in your own time zone', () => {
  expect(out('2026-01-10T17:00:00Z')).toBe('2026-01-10T17:00'); // noon
  expect(out('2026-01-11T03:30:00Z')).toBe('2026-01-11T13:00'); // 22:30 to 08:00
  expect(out('2026-01-11T07:15:00Z')).toBe('2026-01-11T13:00'); // 02:15
  expect(out('2026-01-11T13:00:00Z')).toBe('2026-01-11T13:00'); // 08:00 sharp
});
it('handles daytime quiet hours, none at all, and nonsense time zones', () => {
  expect(out('2026-01-10T17:00:00Z', { from: '09:00', to: '17:00' })).toBe('2026-01-10T22:00');
  expect(out('2026-01-11T03:30:00Z', { quiet: false })).toBe('2026-01-11T03:30');
  expect(out('2026-01-11T03:30:00Z', { tz: 'Moose/Bog' })).toBe('2026-01-11T08:00');
});
