import { describe, expect, it } from 'vitest';
import { LANDMARKS, HOME, freshPond, moveInPond, touchPond, readPond, writePond, allComplete, type PondSave } from '../openPond';

describe('one freely explorable pond', () => {
  it('travels directly to every landmark in reverse order, without prerequisites or drift', () => {
    let from = HOME;
    for (const place of [...LANDMARKS].reverse()) {
      for(let i=0;i<1000;i++) from=moveInPond(from,place,16);
      expect(Math.hypot(from.x-place.x,from.y-place.y)).toBeLessThan(1);
    }
    expect(moveInPond(from,from,100)).toEqual(from);
    expect(moveInPond(HOME,{x:-1e6,y:1e6},1e6)).toEqual({x:60,y:2240});
  });
  it('can finish discoveries in reverse order and never awards one twice', () => {
    let save=freshPond();
    for (const place of [...LANDMARKS].reverse()) {
      for(const target of place.targets)save=touchPond(save,target).save;
      expect(save.completed).toContain(place.id);
    }
    expect(save.completed).toHaveLength(12);
    expect(touchPond(save,LANDMARKS[0].targets[0]).events).toHaveLength(0);
  });
  it('meeting a companion does not depend on discovery progress', () => {
    const place=LANDMARKS[4];const result=touchPond(freshPond(),{x:place.x-90,y:place.y+50});
    expect(result.save.friends).toContain(place.friend);expect(result.save.completed).toHaveLength(0);
  });
  it('roundtrips exact position and protects against malformed saves', () => {
    const state: PondSave={...freshPond(),position:{x:1234.5,y:654.3},friends:['gold'],collected:['shell-0'],completed:[]};
    expect(readPond(writePond(state))).toEqual(state);
    for(const text of ['{','null','{"version":2}','{"version":2,"position":{"x":null,"y":400}}'])expect(readPond(text)).toBeNull();
    const invalid=JSON.parse(writePond(state));invalid.friends=['unknown'];expect(readPond(JSON.stringify(invalid))).toBeNull();
  });
  it('migrates old companions and completed chapters to safe home without carrying stages or currents', () => {
    const migrated=readPond(JSON.stringify({version:1,area:10,quest:{followers:['gold','sky'],opened:[],found:{},lit:{}}}));
    expect(migrated?.position).toEqual(HOME);expect(migrated?.friends).toEqual(['gold','sky']);expect(migrated?.collected).toHaveLength(6);expect(migrated?.completed).toEqual([]);
    expect(readPond(JSON.stringify({version:1,area:99,quest:{followers:['gold']}}))).toBeNull();
  });
});

describe('a longer adventure with a real ending', () => {
  it('adds twelve areas, forty-eight unique easy discoveries and six gentle hidden finds', () => {
    expect(LANDMARKS).toHaveLength(12);
    const finds=LANDMARKS.flatMap(l=>l.targets);
    expect(finds).toHaveLength(48);expect(new Set(finds.map(t=>t.id)).size).toBe(48);
    expect(finds.filter(t=>t.hidden)).toHaveLength(6);
    for(const t of finds)expect(moveInPond(t,t,16)).toEqual({x:t.x,y:t.y});
    expect(LANDMARKS.filter(l=>l.friend)).toHaveLength(6);
  });
  it('ends only after every goal and companion, emits once, and resumes a cleared save', () => {
    let state=freshPond();
    for(const l of LANDMARKS)for(const t of l.targets)state=touchPond(state,t).save;
    expect(state.ended).toBe(false);expect(allComplete(state)).toBe(false);
    let endings=0;
    for(const l of LANDMARKS.filter(l=>l.friend)){
      const result=touchPond(state,{x:l.x-90,y:l.y+50});state=result.save;
      endings+=result.events.filter(e=>e.kind==='celebrate').length;
    }
    expect(allComplete(state)).toBe(true);expect(state.ended).toBe(true);expect(endings).toBe(1);
    expect(touchPond(state,HOME).events).toEqual([]);
    expect(readPond(writePond(state))?.ended).toBe(true);
    const replay=freshPond();expect(replay.collected).toEqual([]);expect(replay.friends).toEqual([]);expect(replay.ended).toBe(false);
  });
  it('preserves small-pond progress while leaving new discoveries to explore', () => {
    const old={version:2,position:{x:1200,y:700},friends:['gold'],collected:['shell-0','shell-1','shell-2'],completed:['shell'],celebrated:false};
    const state=readPond(JSON.stringify(old));expect(state?.version).toBe(3);expect(state?.collected).toEqual(old.collected);
    expect(state?.completed).toEqual([]);expect(state?.ended).toBe(false);expect(state?.position).toEqual(old.position);
    expect(readPond(JSON.stringify({...old,collected:['fake']}))).toBeNull();
  });
  it('never accepts a fabricated clear flag on a partial save', () => {
    expect(readPond(JSON.stringify({...freshPond(),ended:true}))).toBeNull();
  });
});

it('ends at the last goal when all companions were already met', () => {
  let state=freshPond();
  for(const l of LANDMARKS.filter(l=>l.friend))state=touchPond(state,{x:l.x-90,y:l.y+50}).save;
  const goals=LANDMARKS.flatMap(l=>l.targets);
  for(const t of goals.slice(0,-1))state=touchPond(state,t).save;
  expect(state.ended).toBe(false);
  const last=touchPond(state,goals.at(-1)!);expect(last.save.ended).toBe(true);
  expect(last.events.filter(e=>e.kind==='celebrate')).toHaveLength(1);
});
