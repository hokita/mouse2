import type { Point } from './point';
import type { Friend } from './trek';

export const POND_SIZE = { width: 1800, height: 1700 };
export const HOME: Point = { x: 900, y: 850 };
export type Discovery = 'shell' | 'garden' | 'moon' | 'song' | 'picnic' | 'home';
export interface Landmark extends Point { id: Discovery; friend: Friend; targets: readonly (Point & { id: string })[] }
const place = (id: Discovery, friend: Friend, x: number, y: number, count: number): Landmark => ({
  id, friend, x, y, targets: Array.from({length:count},(_,i)=>({id:`${id}-${i}`,x:x+Math.cos(i*Math.PI*2/count)*100,y:y+Math.sin(i*Math.PI*2/count)*100})),
});
export const LANDMARKS: readonly Landmark[] = [
  place('shell','gold',340,350,3),place('garden','mint',1460,1170,3),place('moon','moon',1420,360,3),
  place('song','sky',330,1120,1),place('picnic','coral',920,1450,1),place('home','teal',900,850,3),
];
const targets=LANDMARKS.flatMap(l=>l.targets);
const friends=LANDMARKS.map(l=>l.friend);
export interface PondSave { version: 2; position: Point; friends: Friend[]; collected: string[]; completed: Discovery[]; celebrated: boolean }
export const freshPond = (): PondSave => ({version:2,position:{...HOME},friends:[],collected:[],completed:[],celebrated:false});
export function pondPoint(p: Point): Point { return {x:Math.max(60,Math.min(1740,p.x)),y:Math.max(160,Math.min(1640,p.y))}; }
export function moveInPond(from: Point, target: Point, dtMs: number): Point {
  const goal=pondPoint(target), dx=goal.x-from.x,dy=goal.y-from.y,d=Math.hypot(dx,dy);
  if(d<0.5)return goal;
  const step=Math.min(d*(1-Math.exp(-Math.max(0,dtMs)/80)),500*Math.max(0,dtMs)/1000);
  return {x:from.x+dx/d*step,y:from.y+dy/d*step};
}
export type PondEvent = {kind:'friend';look:Friend} | {kind:'target';id:string;landmark:Discovery} | {kind:'complete';landmark:Discovery} | {kind:'celebrate'};
export function touchPond(before: PondSave, at: Point): { save: PondSave; events: PondEvent[] } {
  const save={...before,friends:[...before.friends],collected:[...before.collected],completed:[...before.completed]};
  const events:PondEvent[]=[];
  for(const l of LANDMARKS){
    if(!save.friends.includes(l.friend)&&Math.hypot(at.x-(l.x-90),at.y-(l.y+50))<70){save.friends.push(l.friend);events.push({kind:'friend',look:l.friend});}
    for(const t of l.targets)if(!save.collected.includes(t.id)&&Math.hypot(at.x-t.x,at.y-t.y)<55){save.collected.push(t.id);events.push({kind:'target',id:t.id,landmark:l.id});}
    if(!save.completed.includes(l.id)&&l.targets.every(t=>save.collected.includes(t.id))){save.completed.push(l.id);events.push({kind:'complete',landmark:l.id});}
  }
  if(!save.celebrated&&save.completed.length===LANDMARKS.length&&Math.hypot(at.x-HOME.x,at.y-HOME.y)<90){save.celebrated=true;events.push({kind:'celebrate'});}
  return {save:events.length?save:before,events};
}
export const writePond=(save:PondSave):string=>JSON.stringify(save);
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const list=(v:unknown,allowed:readonly string[]):v is string[]=>Array.isArray(v)&&v.every(x=>typeof x==='string'&&allowed.includes(x))&&new Set(v).size===v.length;
export function readPond(text:string|null):PondSave|null {
  try{
    const v:unknown=JSON.parse(text??'null');if(!record(v))return null;
    if(v.version===1){
      if(!Number.isInteger(v.area)||Number(v.area)<0||Number(v.area)>19||!record(v.quest)||!list(v.quest.followers,friends))return null;
      const state=freshPond();state.friends=v.quest.followers as Friend[];
      state.completed=LANDMARKS.slice(0,Math.floor(Number(v.area)/4)).map(l=>l.id);
      state.collected=LANDMARKS.filter(l=>state.completed.includes(l.id)).flatMap(l=>l.targets.map(t=>t.id));return state;
    }
    if(v.version!==2||!record(v.position)||typeof v.position.x!=='number'||typeof v.position.y!=='number'||!Number.isFinite(v.position.x)||!Number.isFinite(v.position.y)||!list(v.friends,friends)||!list(v.collected,targets.map(t=>t.id))||!list(v.completed,LANDMARKS.map(l=>l.id))||typeof v.celebrated!=='boolean')return null;
    if(LANDMARKS.some(l=>v.completed instanceof Array&&v.completed.includes(l.id)!==l.targets.every(t=>(v.collected as string[]).includes(t.id))))return null;
    if(v.celebrated&&v.completed.length!==LANDMARKS.length)return null;
    return {version:2,position:pondPoint(v.position as unknown as Point),friends:v.friends as Friend[],collected:v.collected,completed:v.completed as Discovery[],celebrated:v.celebrated};
  }catch{return null;}
}
