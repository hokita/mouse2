import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const url = process.argv[2] ?? 'http://127.0.0.1:5393';
const places = ['shell','garden','moon','song','picnic','home','reef','lilies','bells','nursery','cove','glade'];
const collected = places.flatMap(id => Array.from({length:4},(_,i)=>`${id}-${i}`));
const seed = {version:3,position:{x:1750,y:1630},friends:['gold','mint','moon','sky','coral','teal'],collected:collected.filter(id=>id!=='glade-3'),completed:places.filter(id=>id!=='glade'),ended:false};
const browser = await chromium.launch({headless:true});
try {
  for(const reduced of [false,true]){
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
    await page.addInitScript(seed=>{
      if(!localStorage.getItem('mouse2.axo.trip'))localStorage.setItem('mouse2.axo.trip',JSON.stringify(seed));
      let phaser;
      Object.defineProperty(window,'Phaser',{configurable:true,get:()=>phaser,set:value=>{
        phaser=value;phaser.Game=new Proxy(phaser.Game,{construct(target,args){const game=Reflect.construct(target,args);window.__axoGame=game;return game;}});
      }});
    },reduced?{...seed,position:{x:1830,y:1366}}:seed);
    const tap=async(x,y)=>{const b=await page.locator('canvas').boundingBox();await page.touchscreen.tap(Math.round(b.x+x*b.width/430),Math.round(b.y+y*b.height/932));};
    const start=async()=>{await page.waitForFunction(()=>window.__axoGame?.scene.isActive('MenuScene')&&window.__axoGame.scene.getScene('MenuScene').cards.at(-1)?.alpha===1);await tap(220,795);await page.waitForFunction(()=>window.__axoGame.scene.isActive('AxoScene'));await page.waitForTimeout(400);};
    await page.goto(url);await start();
    assert.equal(await page.evaluate(()=>!!window.__axoGame.scene.getScene('AxoScene').finale),false);
    if(reduced){
      // Hold the final find over the future replay button: its release must not replay.
      const b=await page.locator('canvas').boundingBox();
      await page.mouse.move(b.x+135*b.width/430,b.y+790*b.height/932);await page.mouse.down();
      await page.waitForTimeout(1000);await page.mouse.up();
    }else await tap(215,526); // Swim to the last find using the real control.
    await page.waitForFunction(()=>!!window.__axoGame.scene.getScene('AxoScene').finale);
    await page.waitForTimeout(1400);
    const ended=await page.evaluate(()=>{
      const s=window.__axoGame.scene.getScene('AxoScene');
      return {ended:s.state.ended,finds:s.state.collected.length,friends:s.state.friends.length,map:s.children.getByName('axo-map').visible,party:[s.player,...s.state.friends.map(f=>s.world.friends[f])].map(p=>({x:p.x,y:p.y,sx:p.scrollFactorX,sy:p.scrollFactorY})),position:{...s.swimmer}};
    });
    assert.equal(ended.ended,true);assert.equal(ended.finds,48);assert.equal(ended.friends,6);assert.equal(ended.map,false);
    assert.equal(ended.party.length,7);for(const p of ended.party){assert.equal(p.sx,0);assert.equal(p.sy,0);assert.ok(p.x>0&&p.x<430&&p.y>300&&p.y<680);}
    await tap(215,650);await page.waitForTimeout(150);assert.deepEqual(await page.evaluate(()=>({...window.__axoGame.scene.getScene('AxoScene').swimmer})),ended.position);
    if(reduced){const a=await page.evaluate(()=>{const s=window.__axoGame.scene.getScene('AxoScene');return [s.player.x,s.player.y,s.player.angle]});await page.waitForTimeout(150);assert.deepEqual(await page.evaluate(()=>{const s=window.__axoGame.scene.getScene('AxoScene');return [s.player.x,s.player.y,s.player.angle]}),a);}
    await page.reload();await start();assert.ok(await page.evaluate(()=>window.__axoGame.scene.getScene('AxoScene').finale));
    await page.waitForTimeout(900);await tap(295,790);await page.waitForFunction(()=>window.__axoGame.scene.isActive('MenuScene'));await start();
    assert.ok(await page.evaluate(()=>window.__axoGame.scene.getScene('AxoScene').finale));await page.waitForTimeout(900);await tap(135,790);
    await page.waitForFunction(()=>{const s=window.__axoGame.scene.getScene('AxoScene');return !s.finale&&!s.state.ended&&s.state.collected.length===0});
    const replay=await page.evaluate(()=>JSON.parse(localStorage.getItem('mouse2.axo.trip')));assert.equal(replay.version,3);assert.deepEqual(replay.friends,[]);assert.deepEqual(replay.collected,[]);assert.equal(replay.ended,false);
    await tap(360,466);await page.waitForTimeout(700);
    const newProgress=await page.evaluate(()=>window.__axoGame.scene.getScene('AxoScene').state.collected);
    assert.ok(newProgress.length>0,'Replay adventure can collect a new discovery');
    await tap(215,45);await page.waitForFunction(()=>window.__axoGame.scene.isActive('MenuScene'));await start();
    assert.deepEqual(await page.evaluate(()=>window.__axoGame.scene.getScene('AxoScene').state.collected),newProgress,'MENU must resume replay progress instead of reusing the replay flag');
    await page.evaluate(()=>{
      const save=JSON.parse(localStorage.getItem('mouse2.axo.trip'));
      save.collected.push('lilies-3','bells-3','nursery-3','glade-3');
      localStorage.setItem('mouse2.axo.trip',JSON.stringify(save));
    });
    await page.reload();await start();
    const restoredProps=await page.evaluate(()=>{const s=window.__axoGame.scene.getScene('AxoScene');return ['lilies-3','bells-3','nursery-3','glade-3'].map(id=>({id,visible:s.world.targets.get(id).visible,cover:s.world.covers.get(id).visible}))});
    for(const prop of restoredProps){assert.ok(prop.visible,prop.id+' completed visual survives reload');assert.equal(prop.cover,false);}
    console.log(`PASS: ending, frozen play, seven visible party members, clear resume, home, replay, replay-progress and hidden-prop resume${reduced?' (reduced motion)':''}`);
    await page.close();
  }
} finally {await browser.close();}
