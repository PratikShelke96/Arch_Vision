import type { PlanWall, Room } from "./types";

export function deriveWalls(rooms: Room[], plotWidth: number, plotLength: number): PlanWall[] {
  const segments: PlanWall[] = [];
  const keys = new Set<string>();
  const add = (x1: number, y1: number, x2: number, y2: number, exterior: boolean) => {
    const key = `${x1},${y1},${x2},${y2}`;
    if (keys.has(key)) return;
    keys.add(key);
    segments.push({ x1, y1, x2, y2, exterior });
  };

  for (const room of rooms) {
    add(room.x, room.y, room.x + room.w, room.y, room.y === 0);
    add(room.x, room.y + room.h, room.x + room.w, room.y + room.h, room.y + room.h === plotLength);
    add(room.x, room.y, room.x, room.y + room.h, room.x === 0);
    add(room.x + room.w, room.y, room.x + room.w, room.y + room.h, room.x + room.w === plotWidth);
  }

  return segments;
}
