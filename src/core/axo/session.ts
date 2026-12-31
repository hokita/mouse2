import { SCENES } from './scenes';

export type Phase = 'collecting' | 'friend' | 'reunion' | 'finale';

export interface Session {
  scene: number;
  found: readonly boolean[];
  phase: Phase;
}

function startScene(scene: number): Session {
  return { scene, found: SCENES[scene].pearls.map(() => false), phase: 'collecting' };
}

export function createSession(scene = 0): Session {
  return startScene(scene);
}

export function pearlsLeft(session: Session): number {
  return session.found.filter((found) => !found).length;
}

export function findPearls(session: Session, indexes: readonly number[]): Session {
  if (session.phase !== 'collecting') {
    return session;
  }
  const found = session.found.map((was, index) => was || indexes.includes(index));
  const phase = found.every(Boolean) ? 'friend' : 'collecting';
  return { ...session, found, phase };
}

export function meetFriend(session: Session): Session {
  return session.phase === 'friend' ? { ...session, phase: 'reunion' } : session;
}

export function nextScene(session: Session): Session {
  if (session.phase !== 'reunion') {
    return session;
  }
  const next = session.scene + 1;
  return next < SCENES.length ? startScene(next) : { ...session, phase: 'finale' };
}
