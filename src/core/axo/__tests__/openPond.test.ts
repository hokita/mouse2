import { describe, expect, it } from 'vitest';
import { LANDMARKS, HOME, freshPond, moveInPond, touchPond, readPond, writePond, type PondSave } from '../openPond';

describe('one freely explorable pond', () => {
  it('travels directly to every landmark in reverse order, without prerequisites or drift', () => {
    let from = HOME;
    for (const place of [...LANDMARKS].reverse()) {
      for(let i=0;i<300;i++) from=moveInPond(from,place,16);
      expect(Math.hypot(from.x-place.x,from.y-place.y)).toBeLessThan(1);
    }
    expect(moveInPond(from,from,100)).toEqual(from);
    expect(moveInPond(HOME,{x:-1e6,y:1e6},1e6)).toEqual({x:60,y:1640});
  });
  it('can finish discoveries in reverse order and never awards one twice', () => {
    let save=freshPond();
    for (const place of [...LANDMARKS].reverse()) {
      for(const target of place.targets)save=touchPond(save,target).save;
      expect(save.completed).toContain(place.id);
    }
    expect(save.completed).toHaveLength(6);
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
    expect(migrated?.position).toEqual(HOME);expect(migrated?.friends).toEqual(['gold','sky']);expect(migrated?.completed).toEqual(['shell','garden']);
    expect(readPond(JSON.stringify({version:1,area:99,quest:{followers:['gold']}}))).toBeNull();
  });
});
