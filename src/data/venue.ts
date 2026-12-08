import type { Room } from './types';

/** Match a program room ("Coral 3-5") to venue info, exact first, then by prefix ("Coral"). */
export function roomBuilding(rooms: Room[], name: string): Room | undefined {
  const n = name.toLowerCase();
  return rooms.find((r) => n === r.name.toLowerCase()) ?? rooms.find((r) => n.startsWith(r.name.toLowerCase()));
}
