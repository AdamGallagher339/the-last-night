import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoomLimitError, RoomManager } from './RoomManager';

const HOUR = 3_600_000;
afterEach(() => vi.useRealTimers());

describe('RoomManager (online)', () => {
  it('each room has its own random host token and creating does not change the active room', () => {
    const m = new RoomManager({ joinBaseUrl: 'x' });
    const a = m.createHosted();
    const b = m.createHosted();
    expect(a.hostToken).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hostToken).not.toBe(b.hostToken);
    expect(m.active()).toBeUndefined();
    expect(m.get(a.code)).toBe(a);
  });
  it('refuses new rooms at the cap', () => {
    const m = new RoomManager({ joinBaseUrl: 'x', maxRooms: 2 });
    m.createHosted();
    m.createHosted();
    expect(() => m.createHosted()).toThrow(RoomLimitError);
  });
  it('expires rooms that stay unoccupied for the idle time, and cleans its timer', () => {
    vi.useFakeTimers();
    const occupied = new Set<string>();
    const m = new RoomManager({ joinBaseUrl: 'x', idleMs: 2 * HOUR, isOccupied: (r) => occupied.has(r.code) });
    const removed: string[] = [];
    m.addOnRemove((r) => removed.push(r.code));
    const idle = m.createHosted();
    const busy = m.createHosted();
    occupied.add(busy.code);
    const stop = m.startSweeper(60_000);
    vi.advanceTimersByTime(2 * HOUR - 120_000);
    expect(m.get(idle.code)).toBe(idle);
    vi.advanceTimersByTime(4 * 60_000);
    expect(m.get(idle.code)).toBeUndefined();
    expect(m.get(busy.code)).toBe(busy);
    expect(removed).toEqual([idle.code]);
    stop();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('someone connecting resets the idle clock', () => {
    vi.useFakeTimers();
    let occupied = false;
    const m = new RoomManager({ joinBaseUrl: 'x', idleMs: 2 * HOUR, isOccupied: () => occupied });
    const room = m.createHosted();
    const stop = m.startSweeper(60_000);
    vi.advanceTimersByTime(HOUR + 120_000);
    occupied = true;
    vi.advanceTimersByTime(60_000);
    occupied = false;
    vi.advanceTimersByTime(HOUR + 120_000);
    expect(m.get(room.code)).toBe(room);
    stop();
  });
});
