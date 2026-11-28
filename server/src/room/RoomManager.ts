import { generateRoomCode } from './code';
import { Room, type RoomHooks } from './Room';

export interface RoomManagerOptions {
  joinBaseUrl: string;
  hooks?: RoomHooks;
}

/** Owns all rooms. Today the server uses one active room; nothing outside this class assumes that. */
export class RoomManager {
  private readonly rooms = new Map<string, Room>();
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

  create(): Room {
    let code = generateRoomCode();
    while (this.rooms.has(code)) code = generateRoomCode();
    const room = new Room(code, this.options);
    this.rooms.set(code, room);
    this.activeCode = code;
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
}
