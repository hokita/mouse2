import Phaser from 'phaser';
import { LANDMARKS, HOME, POND_SIZE, type Discovery, type Theme, type PondSave } from '../../core/axo/openPond';
import type { Friend } from '../../core/axo/trek';
import type { Point } from '../../core/axo/point';
import { prefersReducedMotion } from '../../ui/motion';
import { DEPTH } from '../../ui/widgets';
import { addProp, addTrek, type PropFrame } from './axoArt';
import { createFriend } from './friend';
import { WORLD_DEPTH } from './depths';

const COLORS:Record<Theme,number>={shell:0xf0dbb6,garden:0xb4d8a3,moon:0xc8c6df,song:0xb5dfe0,picnic:0xe3c6b0,home:0xf0dcc3};
export class OpenWorld {
  readonly friends = {} as Record<Friend,Phaser.GameObjects.Sprite>;
  readonly targets = new Map<string,Phaser.GameObjects.Image>();
  private readonly mapMarks=new Map<Discovery,Phaser.GameObjects.Arc>();
  private readonly playerMark:Phaser.GameObjects.Arc;
  private readonly home:Phaser.GameObjects.Image;
  private readonly covers=new Map<string,Phaser.GameObjects.Image>();
  private readonly mapObjects:(Phaser.GameObjects.Shape|Phaser.GameObjects.Image)[]=[];
  private readonly map:Phaser.GameObjects.Rectangle;
  private collected:readonly string[]=[];
  constructor(private readonly scene:Phaser.Scene, onMap:(p:Point)=>void){
    const water=scene.add.graphics().setDepth(DEPTH.backdrop);
    water.fillStyle(0x77b6b5).fillRect(0,0,POND_SIZE.width,POND_SIZE.height);
    water.lineStyle(48,0xaac6a4).strokeRoundedRect(24,80,POND_SIZE.width-48,POND_SIZE.height-104,110);
    for(let i=0;i<95;i++){
      const x=80+(i*277)%(POND_SIZE.width-160),y=170+(i*193)%(POND_SIZE.height-290);
      scene.add.ellipse(x,y,28+(i%3)*12,9,0xe2f1db,0.1).setDepth(DEPTH.backdrop+0.1);
    }
    for(const l of LANDMARKS){
      scene.add.ellipse(l.x,l.y+60,460,380,COLORS[l.theme],0.9).setDepth(WORLD_DEPTH.decor-1);
      if(l.friend)this.friends[l.friend]=createFriend(scene,l.friend,{x:l.x-90,y:l.y+50},WORLD_DEPTH.friend);
      if(l.theme==='moon'){
        addProp(scene,'stone',l.x-80,l.y-85).setScale(.8).setTint(0xa0a5c7).setDepth(WORLD_DEPTH.decor);
        addProp(scene,'stone',l.x+70,l.y-70).setScale(.6).setTint(0xa0a5c7).setDepth(WORLD_DEPTH.decor);
      }
      for(let i=0;i<5;i++){
        const frame:PropFrame=l.theme==='shell'||l.theme==='home'?'shell':l.theme==='picnic'?'stone':'weedTall';
        const p=addProp(scene,frame,l.x-130+i*65,l.y+120+(i%2)*15).setOrigin(.5,1).setScale(.25+(i%2)*.08).setDepth(WORLD_DEPTH.decor);
        if(frame==='weedTall'&&!prefersReducedMotion())scene.tweens.add({targets:p,angle:{from:-4,to:4},duration:2000+i*170,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
      }
      for(const t of l.targets){
        const sprite=l.theme==='moon'?addTrek(scene,'lampDim',t.x,t.y):l.theme==='song'?addTrek(scene,'conch',t.x,t.y):l.theme==='picnic'?addTrek(scene,'boulder',t.x,t.y):addProp(scene,l.theme==='garden'?'weed':'pearl',t.x,t.y);
        sprite.setScale(l.theme==='picnic'?.4:.26).setDepth(WORLD_DEPTH.pearls);
        this.targets.set(t.id,sprite);
        if(t.hidden){
          sprite.setVisible(false);
          this.covers.set(t.id,addProp(scene,l.theme==='garden'?'weedTall':'shell',t.x,t.y).setScale(.4).setDepth(WORLD_DEPTH.pearls+.1));
        }
        scene.add.circle(t.x,t.y,24).setStrokeStyle(2,0xf0f8da,.55).setDepth(WORLD_DEPTH.decor);
      }
      if(l.theme==='song')addTrek(scene,'fishSleep',l.x,l.y).setScale(.45).setName(`pond-fish-${l.id}`).setDepth(WORLD_DEPTH.decor);
    }
    this.home=addTrek(scene,'treasure',HOME.x,HOME.y).setScale(.4).setDepth(WORLD_DEPTH.pearls-.1);
    // One shared map, with matching landmark colors and a white player marker.
    const mx=284,my=20,mw=128,mh=121;
    const map=this.map=scene.add.rectangle(mx+mw/2,my+mh/2,mw,mh,0x294c4e,.92).setStrokeStyle(2,0xd1e5d1).setScrollFactor(0).setDepth(DEPTH.hud).setName('axo-map').setInteractive();
    this.mapObjects.push(map);
    map.on('pointerdown',(pointer:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();
      const at={x:(pointer.x-mx)/mw*POND_SIZE.width,y:(pointer.y-my)/mh*POND_SIZE.height};
      const nearest=LANDMARKS.reduce((a,b)=>Math.hypot(a.x-at.x,a.y-at.y)<Math.hypot(b.x-at.x,b.y-at.y)?a:b);
      onMap({x:nearest.x,y:nearest.y});});
    for(const l of LANDMARKS){
      const x=mx+l.x/POND_SIZE.width*mw,y=my+l.y/POND_SIZE.height*mh;
      const mark=scene.add.circle(x,y,11,COLORS[l.theme]).setScrollFactor(0).setDepth(DEPTH.hud+1);this.mapMarks.set(l.id,mark);
      const icon=l.theme==='moon'?addTrek(scene,'lampLit',x,y):l.theme==='song'?addTrek(scene,'conch',x,y):l.theme==='picnic'?addTrek(scene,'boulder',x,y):l.theme==='home'?addTrek(scene,'treasure',x,y):addProp(scene,l.theme==='garden'?'weedTall':'shell',x,y);
      icon.setDisplaySize(18,18).setScrollFactor(0).setDepth(DEPTH.hud+1.1);this.mapObjects.push(mark,icon);
    }
    this.playerMark=scene.add.circle(0,0,4,0xffffff).setStrokeStyle(2,0x203b3a).setScrollFactor(0).setDepth(DEPTH.hud+2);this.mapObjects.push(this.playerMark);
    if(!prefersReducedMotion())scene.time.addEvent({delay:1200,loop:true,callback:()=>{
      const v=scene.cameras.main.worldView;
      const bubble=addProp(scene,'bubble',v.centerX-140+Math.random()*280,v.bottom-20).setScale(.1).setAlpha(.5).setDepth(WORLD_DEPTH.decor);
      scene.tweens.add({targets:bubble,y:bubble.y-160,alpha:0,duration:3000,onComplete:()=>bubble.destroy()});
    }});
  }
  show(save:PondSave):void {
    this.collected=save.collected;
    for(const l of LANDMARKS){
      this.mapMarks.get(l.id)?.setStrokeStyle(save.completed.includes(l.id)?3:0,0xffffff);
      for(const t of l.targets){
        const sprite=this.targets.get(t.id)!;
        if(!save.collected.includes(t.id))continue;
        this.covers.get(t.id)?.setVisible(false);
        sprite.setVisible(l.theme!=='shell'&&l.theme!=='home');
        if(l.theme==='moon')sprite.setFrame('lampLit');
        else if(l.theme==='garden')sprite.setTint(0xffc6de).setScale(.4);
        else if(l.theme==='picnic')sprite.setAngle(25).setTint(0xe4ccb2);
        else if(l.theme==='song'){
          const fish=this.scene.children.getByName(`pond-fish-${l.id}`) as Phaser.GameObjects.Image;fish?.setFrame('fishAwake');
        } else sprite.setVisible(false);
      }
    }
    this.home.setTint(save.completed.length===LANDMARKS.length?0xffffff:0xe1d2c2);
  }
  finish():void {this.map.disableInteractive();this.mapObjects.forEach(o=>o.setVisible(false));}
  update(at:Point):void {
    this.playerMark.setPosition(284+at.x/POND_SIZE.width*128,20+at.y/POND_SIZE.height*121);
    for(const l of LANDMARKS)for(const t of l.targets){
      if(!t.hidden||this.collected.includes(t.id))continue;
      const near=Math.hypot(t.x-at.x,t.y-at.y)<190;
      this.targets.get(t.id)!.setVisible(near);this.covers.get(t.id)!.setVisible(!near);
    }
  }
}
