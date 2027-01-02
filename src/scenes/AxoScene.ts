import Phaser from 'phaser';
import { playMusic, playSfx } from '../audio/bus';
import { browserStorage } from '../browserStorage';
import { extendTrail, spotBehind } from '../core/axo/follow';
import { spriteAngle, tailBeat, turn, type Pose } from '../core/axo/heading';
import { freshPond, LANDMARKS, moveInPond, pondPoint, POND_SIZE, readPond, touchPond, writePond, type PondSave } from '../core/axo/openPond';
import type { Point } from '../core/axo/point';
import type { Friend } from '../core/axo/trek';
import { PALETTE } from '../ui/theme';
import { createBackButton, createSoundButton, transitionTo } from '../ui/widgets';
import { addAxolotl, loadAxoArt } from './axo/axoArt';
import { WORLD_DEPTH } from './axo/depths';
import { greet } from './axo/friend';
import { happyBubbles, PondJoy } from './axo/joy';
import { OpenWorld } from './axo/openWorld';
import { createFinale, type Finale } from './axo/finale';
import { SwimFeedback } from './axo/swimFeedback';

const SAVE_KEY='mouse2.axo.trip';
export class AxoScene extends Phaser.Scene {
  private state!:PondSave;
  private swimmer!:Point;
  private target!:Point;
  private player!:Phaser.GameObjects.Sprite;
  private world!:OpenWorld;
  private joy!:PondJoy;
  private feedback!:SwimFeedback;
  private pose:Pose={facing:1,pitch:0};
  private finger:Phaser.Input.Pointer|null=null;
  private press:Point={x:0,y:0};
  private trail:Point[]=[];
  private following=new Set<Friend>();
  private lastSaved='';
  private finale:Finale|null=null;
  private replayRequested=false;
  private readonly helping=new Map<Friend,{at:Point;until:number}>();
  constructor(){super('AxoScene');}
  init():void {
    const replay=this.replayRequested;this.replayRequested=false;
    let text:string|null=null;try{text=browserStorage()?.getItem(SAVE_KEY)??null;}catch{/* Storage is optional. */}
    this.state=replay?freshPond():readPond(text)??freshPond();this.swimmer={...this.state.position};this.target={...this.swimmer};
    this.finger=null;this.pose={facing:1,pitch:0};this.trail=[];this.following=new Set();this.lastSaved='';this.finale=null;this.helping.clear();
  }
  preload():void {loadAxoArt(this);}
  create():void {
    this.joy=new PondJoy(this);
    this.world=new OpenWorld(this,p=>{if(this.finale)return;this.target=pondPoint(p);this.feedback.aim(this.target);});
    this.player=addAxolotl(this,'pink',this.swimmer.x,this.swimmer.y).setDepth(WORLD_DEPTH.player);
    this.feedback=new SwimFeedback(this);
    this.state.friends.forEach((look,index)=>{
      const sprite=this.world.friends[look];this.tweens.killTweensOf(sprite);sprite.setPosition(this.swimmer.x-25*(index+1),this.swimmer.y+25).setScale(.42).setAngle(0).setDepth(WORLD_DEPTH.player-.5);this.following.add(look);
    });
    this.world.show(this.state);
    this.cameras.main.setBounds(0,0,POND_SIZE.width,POND_SIZE.height);
    this.cameras.main.centerOn(this.swimmer.x,this.swimmer.y);
    this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{if(this.finale)return;this.finger=p;this.press={x:p.x,y:p.y};this.steer();});
    const release=():void=>{this.finger=null;this.feedback.aim(null);};
    const releasePointer=(p:Phaser.Input.Pointer):void=>{if(this.finger===p)release();};
    this.input.on('pointerup',releasePointer);this.input.on('pointerupoutside',releasePointer);this.input.on('gameout',release);
    const blur=():void=>{release();this.persist();};
    this.game.events.on(Phaser.Core.Events.BLUR,blur);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{this.persist();this.game.events.off(Phaser.Core.Events.BLUR,blur);});
    this.time.addEvent({delay:750,loop:true,callback:()=>this.persist()});
    createBackButton(this,{accent:PALETTE.axolotl,onTap:()=>transitionTo(this,'MenuScene')}).setScrollFactor(0);
    createSoundButton(this,{accent:PALETTE.axolotl}).setScrollFactor(0);
    playMusic(this,'pond');this.cameras.main.fadeIn(320,0,0,0);this.persist();
    if(this.state.ended)this.endAdventure(false);
  }
  private steer():void {
    if(!this.finger?.isDown)return;
    const p=this.finger,c=this.cameras.main,lift=Math.min(56,Math.hypot(p.x-this.press.x,p.y-this.press.y)*.5);
    this.target=pondPoint({x:p.x+c.scrollX,y:p.y+c.scrollY-lift});this.feedback.aim(this.target);
  }
  update(_time:number,delta:number):void {
    if(this.finale){this.finale.update(this.time.now);return;}
    this.steer();const before=this.swimmer;this.swimmer=moveInPond(before,this.target,Math.min(delta,100));
    const seconds=Math.max(delta,1)/1000,v={x:(this.swimmer.x-before.x)/seconds,y:(this.swimmer.y-before.y)/seconds};
    this.pose=turn(this.pose,v,delta);this.player.setPosition(this.swimmer.x,this.swimmer.y).setFlipX(this.pose.facing<0);
    this.joy.pose(this.player,0,.5,spriteAngle(this.pose));this.player.anims.timeScale=tailBeat(Math.hypot(v.x,v.y));
    this.trail=extendTrail(this.trail,this.swimmer);
    [...this.following].forEach((look,index)=>{
      const sprite=this.world.friends[look],help=this.helping.get(look);
      const at=help&&help.until>this.time.now?help.at:spotBehind(this.trail,index+1);
      if(at){
        const next=moveInPond(sprite,at,Math.min(delta,100));
        const heading=turn({facing:sprite.flipX?-1:1,pitch:0},{x:(next.x-sprite.x)/seconds,y:(next.y-sprite.y)/seconds},delta);
        sprite.setFlipX(heading.facing<0).setPosition(next.x,next.y);
      }
      this.joy.pose(sprite,index+1,.42);sprite.anims.timeScale=tailBeat(Math.hypot(v.x,v.y));
    });
    const result=touchPond(this.state,this.swimmer);this.state=result.save;
    for(const event of result.events){
      if(event.kind==='friend'){
        const sprite=this.world.friends[event.look];playSfx(this,'friend');greet(this,sprite,()=>{sprite.setDepth(WORLD_DEPTH.player-.5);this.following.add(event.look);});this.joy.cheer(this.swimmer);
      } else if(event.kind==='target'){
        const landmark=LANDMARKS.find(l=>l.id===event.landmark)!;
        playSfx(this,landmark.theme==='song'?'horn':landmark.theme==='picnic'?'roll':landmark.theme==='moon'?'lamp':'pearl');
        if(landmark.helper&&this.following.has(landmark.helper))this.helping.set(landmark.helper,{at:{x:this.swimmer.x-50,y:this.swimmer.y+30},until:this.time.now+1100});
        const sprite=this.world.targets.get(event.id)!;happyBubbles(this,sprite);this.joy.cheer(this.swimmer);
      } else if(event.kind==='complete'){this.joy.cheer(this.swimmer);}
      else {this.endAdventure(true);}
    }
    if(result.events.length){this.world.show(this.state);this.persist();}
    if(this.finale)return;
    this.feedback.update(this.swimmer,delta);this.world.update(this.swimmer);
    const c=this.cameras.main,ease=1-Math.exp(-delta/180);
    c.setScroll(Phaser.Math.Linear(c.scrollX,this.swimmer.x-c.width/2,ease),Phaser.Math.Linear(c.scrollY,this.swimmer.y-c.height/2,ease));
  }
  private endAdventure(sound:boolean):void {
    if(this.finale)return;
    this.finger=null;this.target={...this.swimmer};this.feedback.clear();this.world.finish();
    this.persist();this.time.removeAllEvents();
    if(sound)playSfx(this,'hooray');
    this.finale=createFinale(this,()=>{
      this.state=freshPond();this.swimmer={...this.state.position};this.target={...this.swimmer};this.lastSaved='';
      this.persist();this.replayRequested=true;this.scene.restart();
    },()=>transitionTo(this,'MenuScene'),[this.player,...this.state.friends.map(look=>this.world.friends[look])]);
  }
  private persist():void {
    this.state.position={x:Math.round(this.swimmer.x*10)/10,y:Math.round(this.swimmer.y*10)/10};
    const text=writePond(this.state);if(text===this.lastSaved)return;
    try{const storage=browserStorage();if(storage){storage.setItem(SAVE_KEY,text);this.lastSaved=text;}}catch{/* Keep playing, including when old-save migration cannot be written. */}
  }
}
