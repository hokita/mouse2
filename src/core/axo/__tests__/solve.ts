import { areaOf } from '../trek';
import type { Lock } from '../trek';
import { FRIEND_SPOTS, wallLocks } from '../stages';
import { find, joinFriend, lightLamp, passPads, passRoof, push, raiseRoof, seat, wakeFish } from '../quest';
import type { Quest } from '../quest';
import { FRIENDS } from '../trek';

export function joinUpTo(quest: Quest, wall: number): Quest {
  return FRIENDS.filter((look) => areaOf(FRIEND_SPOTS[look].x) <= wall).reduce(joinFriend, quest);
}

const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

export function solveLock(quest: Quest, lock: Lock): Quest {
  switch (lock.kind) {
    case 'door':
      return range(lock.finds.length).reduce((q, i) => find(q, lock.id, i), quest);
    case 'push':
      return push(quest, lock.id);
    case 'fish':
      return wakeFish(quest, lock.id);
    case 'pads':
      return passPads(range(lock.pads.length).reduce((q, i) => seat(q, lock.id, i), quest), lock.id);
    case 'roof':
      return passRoof(raiseRoof(quest, lock.id));
    case 'lamps':
      return range(lock.lamps.length).reduce((q, i) => lightLamp(q, lock.id, i), quest);
    case 'blocks': {
      const found = range(lock.finds.length).reduce((q, i) => find(q, lock.id, i), quest);
      const lit = range(lock.lamps.length).reduce((q, i) => lightLamp(q, lock.id, i), found);
      return range(lock.pads.length).reduce((q, i) => seat(q, lock.id, i), lit);
    }
  }
}

function solveWall(quest: Quest, wall: number, pick: (lock: Lock) => boolean = () => true): Quest {
  const locks = wallLocks(wall);
  const lock = locks.find(pick) ?? locks[0];
  return solveLock(joinUpTo(quest, wall), lock);
}

export function solveUpTo(quest: Quest, walls: number, pick?: (lock: Lock) => boolean): Quest {
  return range(walls).reduce((q, wall) => solveWall(q, wall, pick), quest);
}
