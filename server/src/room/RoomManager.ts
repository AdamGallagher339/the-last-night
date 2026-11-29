import { generateRoomCode } from './code';
import type { RoomSnapshot } from '../persist/types';
import { Room, type RoomHooks } from './Room';

export interface RoomManagerOptions {
  joinBaseUrl: string;
  hooks?: RoomHooks;
  /** Online mode: refuse `createHosted` beyond this many rooms. Unlimited when unset. */
  maxRooms?: number;
  /** Online mode: a room unoccupied for this long is removed by the sweeper. Never expires when unset. */
  idleMs?: number;
  /** Whether anyone (a host or a connected phone) is attached to the room right now. */
  isOccupied?: (room: Room) => boolean;
  now?: () => number;
}

export class RoomLimitError extends Error {
  constructor() {
    super('room limit reached');
  }
}

/** Owns all rooms. Local mode uses one "active" room; online mode binds each host to its own room by code. */
export class RoomManager {
  private readonly rooms = new Map<string, Room>();
  private readonly idleSince = new Map<string, number>();
  private readonly removeListeners: ((room: Room) => void)[] = [];
  private activeCode?: string;

  constructor(private readonly options: RoomManagerOptions) {}

  /** Adds a start hook without replacing existing ones; applies to current and future rooms. */
  addOnStart(fn: (room: Room) => void): void {
    const previous = this.options.hooks?.onStart;
    this.options.hooks = {
      ...this.options.hooks,
      onStart: (room) => {
        previous?.(room);
        fn(room);
      },
    };
  }

  /** Lets the transport say who counts as in a room (host socket or connected phone) for idle expiry. */
  setOccupancy(fn: (room: Room) => boolean): void {
    this.options.isOccupied = fn;
  }

  /** Called after a room is deleted (expiry or `remove`), so the game layer can stop that room's timers. */
  addOnRemove(fn: (room: Room) => void): void {
    this.removeListeners.push(fn);
  }

  create(): Room {
    const room = this.add();
    this.activeCode = room.code;
    return room;
  }

  /** Online: a room that is not "the active one"; its host holds `room.hostToken`. */
  createHosted(): Room {
    if (this.options.maxRooms !== undefined && this.rooms.size >= this.options.maxRooms) throw new RoomLimitError();
    return this.add();
  }

  private add(): Room {
    let code = generateRoomCode();
    while (this.rooms.has(code)) code = generateRoomCode();
    const room = new Room(code, this.options);
    this.rooms.set(code, room);
    return room;
  }

  /** Boot: puts a saved room back under its own code. Players start disconnected; the host and phones re-attach. */
  restore(snapshot: RoomSnapshot): Room {
    if (this.rooms.has(snapshot.code)) throw new Error('duplicate room code');
    const room = new Room(snapshot.code, this.options, snapshot);
    this.rooms.set(room.code, room);
    return room;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  active(): Room | undefined {
    return this.activeCode ? this.rooms.get(this.activeCode) : undefined;
  }

  /** The room the host screen controls; created on first use. */
  ensureActive(): Room {
    return this.active() ?? this.create();
  }

  all(): Room[] {
    return [...this.rooms.values()];
  }

  remove(code: string): void {
    const room = this.rooms.get(code);
    if (!room) return;
    this.rooms.delete(code);
    this.idleSince.delete(code);
    if (this.activeCode === code) this.activeCode = undefined;
    for (const fn of this.removeListeners) fn(room);
  }

  /** Deletes rooms that have been unoccupied for `idleMs`. A room that someone is in resets its idle clock. */
  sweep(): void {
    const { idleMs, isOccupied } = this.options;
    if (idleMs === undefined || !isOccupied) return;
    const now = (this.options.now ?? Date.now)();
    for (const room of this.all()) {
      if (isOccupied(room)) {
        this.idleSince.delete(room.code);
        continue;
      }
      const since = this.idleSince.get(room.code) ?? now;
      this.idleSince.set(room.code, since);
      if (now - since >= idleMs) this.remove(room.code);
    }
  }

  /** Runs `sweep` on an unref'd interval; the returned function stops it. */
  startSweeper(everyMs = 60_000): () => void {
    const timer = setInterval(() => this.sweep(), everyMs);
    timer.unref();
    return () => clearInterval(timer);
  }
}
