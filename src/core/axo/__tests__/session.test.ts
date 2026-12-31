import { describe, expect, it } from 'vitest';
import { SCENES } from '../scenes';
import { createSession, findPearls, meetFriend, nextScene, pearlsLeft } from '../session';
import type { Session } from '../session';

function findAll(session: Session): Session {
  return findPearls(session, session.found.map((_, i) => i));
}

describe('session', () => {
  it('starts in the first scene with every pearl still hidden', () => {
    const session = createSession();
    expect(session).toMatchObject({ scene: 0, phase: 'collecting' });
    expect(pearlsLeft(session)).toBe(SCENES[0].pearls.length);
  });

  it('can start straight in a later scene', () => {
    const session = createSession(2);
    expect(session).toMatchObject({ scene: 2, phase: 'collecting' });
    expect(pearlsLeft(session)).toBe(6);
  });

  it('asks for four, then five, then six pearls', () => {
    expect(SCENES.map((s) => s.pearls.length)).toEqual([4, 5, 6]);
  });

  it('keeps collecting until the last pearl is found', () => {
    const session = findPearls(createSession(), [0, 1]);
    expect(session.phase).toBe('collecting');
    expect(pearlsLeft(session)).toBe(SCENES[0].pearls.length - 2);
  });

  it('calls the friend out once the tray is full', () => {
    expect(findAll(createSession()).phase).toBe('friend');
  });

  it('cannot meet a friend who has not come out yet', () => {
    expect(meetFriend(createSession()).phase).toBe('collecting');
  });

  it('moves on to the next scene after the reunion', () => {
    const session = nextScene(meetFriend(findAll(createSession())));
    expect(session).toMatchObject({ scene: 1, phase: 'collecting' });
    expect(pearlsLeft(session)).toBe(5);
  });

  it('ends in the finale after the last scene', () => {
    let session = createSession();
    for (let i = 0; i < SCENES.length; i += 1) {
      session = nextScene(meetFriend(findAll(session)));
    }
    expect(session.phase).toBe('finale');
  });

  it('only leaves a scene once its friend is met', () => {
    expect(nextScene(findAll(createSession()))).toMatchObject({ scene: 0, phase: 'friend' });
  });
});
