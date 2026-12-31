/* THE UNFOLDING — complete playable browser prototype */
const W=1280,H=720,WW=1900,WH=1400;
const DEFAULT_PAD={dodge:0,jump:2,attack:5,range:4,burst:6,beam:7,heal:1,light:11};
function padConfig(){try{return {...DEFAULT_PAD,...JSON.parse(localStorage.getItem('unfolding_pad')||'{}')}}catch(e){return {...DEFAULT_PAD}}}
function getPad(){let p=(typeof navigator!=='undefined'&&navigator.getGamepads)?navigator.getGamepads():[];return p&&p[0]}
function btn(p,i){return !!(p&&p.buttons&&p.buttons[i]&&(p.buttons[i].pressed||p.buttons[i].value>.55))}
function requestGameFullscreen(){try{let el=document.documentElement;if(!document.fullscreenElement&&el.requestFullscreen)el.requestFullscreen().catch(()=>{})}catch(e){}}

// Procedural pixel-art character sheets: deliberately tiny, crisp and dependency-free.
function makePixelTexture(scene,key,kind,palette){
 if(scene.textures.exists(key))return;
 const c=scene.textures.createCanvas(key,48,56),ctx=c.getContext();ctx.imageSmoothingEnabled=false;
 const px=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
 const poly=(pts,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(q=>ctx.lineTo(q[0],q[1]));ctx.closePath();ctx.fill()};
 const [dark,mid,light,glow]=palette;
 // Ground shadow, boots and a sweeping, torn cloak silhouette.
 px(8,48,30,5,'#0b1113');px(12,43,8,9,'#151b1d');px(29,43,8,9,'#151b1d');
 poly([[10,20],[17,14],[31,14],[39,23],[43,43],[34,48],[11,46],[5,36]],dark);
 poly([[14,19],[20,15],[31,17],[35,27],[33,42],[14,43],[10,32]],mid);
 // layered shoulder mantle, tunic and belt
 poly([[12,20],[17,13],[28,14],[36,20],[31,27],[18,25]],light);
 poly([[16,24],[31,23],[34,42],[14,42]],dark);px(15,35,19,4,light);px(20,37,8,2,glow);
 // Hood/head and face are deliberately organic, not square robot features.
 poly([[15,15],[14,8],[19,3],[28,3],[34,9],[33,18],[27,23],[18,21]],dark);
 poly([[19,8],[23,5],[29,7],[31,13],[27,17],[20,16]],light);
 px(21,11,3,2,glow);px(27,11,3,2,glow);
 // Arms, forearm guards and legs
 poly([[12,23],[7,27],[9,37],[15,36],[18,27]],mid);poly([[31,23],[38,25],[40,34],[34,37],[29,28]],dark);
 px(14,42,7,8,'#283735');px(28,42,7,8,'#283735');px(12,49,11,3,'#a6b8a9');px(27,49,12,3,'#a6b8a9');
 if(kind==='hero'){
  // Long narrow blade, crossguard, red scarf and wind-swept tail.
  poly([[35,22],[40,18],[43,5],[45,4],[43,22],[39,29]],'#d9e7d8');px(34,25,8,3,'#bd9b62');px(37,28,3,8,'#4b3029');
  poly([[13,20],[5,22],[1,32],[8,30],[14,27]],'#873f3c');poly([[8,27],[2,37],[11,34],[17,28]],'#c45a4d');
 }else if(kind==='heavy'){
  poly([[35,21],[43,18],[46,29],[39,36],[34,31]],light);px(38,20,7,3,glow);px(39,29,5,4,dark);
 }else if(kind==='ranged'){
  px(5,19,3,22,light);px(3,17,7,3,glow);px(5,41,3,5,mid);
 }else if(kind==='boss'){
  poly([[8,17],[12,5],[20,0],[30,1],[39,9],[40,20],[34,17],[30,10],[19,10],[14,20]],glow);
  px(5,26,5,16,dark);px(38,25,5,17,dark);px(19,0,10,4,light);
 }
 // crisp outline accents
 px(11,20,2,12,light);px(34,29,2,10,light);c.refresh();
}
function preparePixelArt(scene){
 makePixelTexture(scene,'hero-pixel','hero',['#243c3b','#557d70','#a9d2bd','#e4fff0']);
 makePixelTexture(scene,'foe-melee','melee',['#432c30','#8c4f4e','#c57b69','#f1b08c']);
 makePixelTexture(scene,'foe-fast','melee',['#4a3322','#98704a','#d4a46a','#ffe0a0']);
 makePixelTexture(scene,'foe-heavy','heavy',['#29283b','#514b70','#9186b6','#d8c7ff']);
 makePixelTexture(scene,'foe-ranged','ranged',['#203a42','#39717a','#79bdc3','#c1fff3']);
 makePixelTexture(scene,'foe-hybrid','heavy',['#382842','#76517f','#b58ac4','#f0c5ff']);
 makePixelTexture(scene,'boss-warden','boss',['#27243e','#51456f','#9986bc','#e0caff']);
 makePixelTexture(scene,'boss-hollow','boss',['#1d3338','#35616b','#77b7bd','#b9ffff']);
 makePixelTexture(scene,'boss-ashen','boss',['#3c281e','#805033','#c17a4c','#ffd09a']);
 makePixelTexture(scene,'boss-veiled','boss',['#35213a','#70447c','#b57bc0','#ffd7ff']);
}
class GameAudio{
 static boot(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=.22;this.master.connect(this.ctx.destination);this.enabled=true;this.ambient()}catch(e){}}
 static tone(freq=440,dur=.12,type='sine',vol=.12,slide=0){if(!this.ctx||!this.enabled)return;let o=this.ctx.createOscillator(),g=this.ctx.createGain(),now=this.ctx.currentTime;o.type=type;o.frequency.setValueAtTime(freq,now);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(35,freq+slide),now+dur);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(vol,now+.012);g.gain.exponentialRampToValueAtTime(.0001,now+dur);o.connect(g);g.connect(this.master);o.start(now);o.stop(now+dur+.03)}
 static noise(dur=.12,vol=.08){if(!this.ctx||!this.enabled)return;let n=Math.floor(this.ctx.sampleRate*dur),b=this.ctx.createBuffer(1,n,this.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);let src=this.ctx.createBufferSource(),g=this.ctx.createGain();g.gain.value=vol;src.buffer=b;src.connect(g);g.connect(this.master);src.start()}
 static ambient(){
  if(!this.ctx||this.amb)return;this.amb=true;
  // Low, slowly beating harmonic bed: ominous but quiet enough for combat.
  [55,82.41,110,164.81].forEach((f,i)=>{
   let o=this.ctx.createOscillator(),g=this.ctx.createGain(),lp=this.ctx.createBiquadFilter();
   o.type=i===0?'sine':'triangle';o.frequency.value=f;o.detune.value=[-5,4,-3,6][i];
   lp.type='lowpass';lp.frequency.value=i===3?520:260;g.gain.value=[.035,.018,.011,.006][i];
   o.connect(lp);lp.connect(g);g.connect(this.master);o.start();
  });
  // Soft filtered wind/stone-room texture, continuously looped.
  let length=this.ctx.sampleRate*4,buf=this.ctx.createBuffer(1,length,this.ctx.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(.35+.65*Math.sin(Math.PI*i/length));
  let wind=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),wg=this.ctx.createGain();
  wind.buffer=buf;wind.loop=true;filter.type='lowpass';filter.frequency.value=380;filter.Q.value=.7;wg.gain.value=.012;
  wind.connect(filter);filter.connect(wg);wg.connect(this.master);wind.start();
  // Slow breathing movement in the ambience, rather than a static hum.
  let lfo=this.ctx.createOscillator(),lg=this.ctx.createGain(),base=this.ctx.createGain();
  lfo.type='sine';lfo.frequency.value=.075;lg.gain.value=.008;base.gain.value=.018;
  lfo.connect(lg);lg.connect(base.gain);base.connect(this.master);lfo.start();
  // Sparse, distant glass/stone notes every few seconds.
  const notes=[220,261.63,329.63,293.66,196,246.94];
  let step=0;this.ambTimer=window.setInterval(()=>{
   if(!this.ctx||this.ctx.state==='closed')return;
   let f=notes[step++%notes.length],o=this.ctx.createOscillator(),g=this.ctx.createGain(),lp=this.ctx.createBiquadFilter(),now=this.ctx.currentTime;
   o.type='sine';o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(f*.997,now+2.8);
   lp.type='lowpass';lp.frequency.value=850;g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(.012,now+.8);g.gain.exponentialRampToValueAtTime(.0001,now+3.4);
   o.connect(lp);lp.connect(g);g.connect(this.master);o.start(now);o.stop(now+3.5);
  },4200);
 }
 static play(name){if(!this.ctx)return;({swing:()=>{this.tone(210,.09,'triangle',.07,-95);this.noise(.07,.035)},hit:()=>{this.tone(115,.12,'square',.09,-55);this.noise(.09,.07)},dodge:()=>this.tone(360,.16,'sine',.07,260),heal:()=>{this.tone(520,.18,'sine',.07,180);this.tone(780,.25,'sine',.045,220)},ultimate:()=>{this.tone(95,.55,'sawtooth',.1,420);this.noise(.4,.09)},boss:()=>{this.tone(72,.8,'sawtooth',.08,-25);this.tone(110,.65,'triangle',.07,-30)},perk:()=>{this.tone(440,.18,'sine',.06,160);this.tone(660,.24,'sine',.05,180)},death:()=>this.tone(180,.65,'triangle',.09,-110),light:()=>this.tone(310,.07,'triangle',.06,120)}[name]||(()=>{}))()}
}
window.addEventListener('pointerdown',()=>GameAudio.boot(),{once:true});window.addEventListener('keydown',()=>GameAudio.boot(),{once:true});

class Menu extends Phaser.Scene{constructor(){super('Menu')}create(){this.cameras.main.setBackgroundColor('#090f13');for(let i=0;i<42;i++){let d=this.add.circle(Phaser.Math.Between(0,W),Phaser.Math.Between(0,H),Phaser.Math.Between(1,3),0x9bc9b8,Phaser.Math.FloatBetween(.08,.3));this.tweens.add({targets:d,alpha:.03,duration:Phaser.Math.Between(900,2400),yoyo:true,repeat:-1})}this.add.circle(640,330,250,0x20443e,.10);this.add.circle(640,330,215,0x52776b,.05).setStrokeStyle(1,0x7c9c8d,.18);this.add.text(640,235,'THE UNFOLDING',{fontFamily:'Georgia',fontSize:42,color:'#d5e1dc',letterSpacing:5}).setOrigin(.5);this.add.text(640,292,'THE STRUCTURE REMEMBERS',{fontSize:12,color:'#78958b',letterSpacing:4}).setOrigin(.5);let b=this.add.text(640,425,'[ BEGIN EXPEDITION ]',{fontSize:16,color:'#c5d9d0',letterSpacing:2}).setOrigin(.5).setInteractive({useHandCursor:true});b.on('pointerover',()=>b.setColor('#fff').setScale(1.08));b.on('pointerout',()=>b.setColor('#c5d9d0').setScale(1));b.on('pointerdown',()=>{requestGameFullscreen();this.scene.start('Hub')});let st=this.add.text(640,480,'[ CONTROLLER SETTINGS ]',{fontSize:12,color:'#8fb5a7',letterSpacing:2}).setOrigin(.5).setInteractive({useHandCursor:true});st.on('pointerdown',()=>this.scene.start('Settings'));this.add.text(640,625,'PRESS A / CROSS TO BEGIN · KEYBOARD + MOUSE ALSO AVAILABLE',{fontSize:9,color:'#607b70',letterSpacing:2}).setOrigin(.5);this.add.text(640,650,'A PLACE THAT SHOULD NOT EXIST',{fontSize:9,color:'#50645e',letterSpacing:4}).setOrigin(.5);this.padPrev=false}update(){let p=getPad(),down=btn(p,0);if(down&&!this.padPrev)this.scene.start('Hub');this.padPrev=down}}
class Hub extends Phaser.Scene{constructor(){super('Hub')}create(){this.cameras.main.setBackgroundColor('#10191d');this.add.circle(640,330,220,0x24413c,.12);this.add.text(640,185,'THE THRESHOLD',{fontFamily:'Georgia',fontSize:34,color:'#d1ded8',letterSpacing:5}).setOrigin(.5);this.add.text(640,245,'Beyond this point, the halls rearrange themselves.',{fontSize:13,color:'#82988f'}).setOrigin(.5);let shards=+(localStorage.getItem('unfolding_shards')||0);this.add.text(640,305,`RESONANCE SHARDS  ${shards}`,{fontSize:13,color:'#9fc5b4',letterSpacing:2}).setOrigin(.5);
let trade=this.add.text(640,350,'[ TRADE 3 SHARDS · +1 STARTING FLASK ]',{fontSize:11,color:shards>=3?'#d6bd83':'#65776f',letterSpacing:1}).setOrigin(.5).setInteractive({useHandCursor:true});
trade.on('pointerdown',()=>{let count=+(localStorage.getItem('unfolding_shards')||0);if(count>=3){localStorage.setItem('unfolding_shards',String(count-3));localStorage.setItem('unfolding_bonus_flask',String(Math.min(3,+(localStorage.getItem('unfolding_bonus_flask')||0)+1)));this.scene.restart()}});
let b=this.add.text(640,425,'[ ENTER THE STRUCTURE ]',{fontSize:16,color:'#c8ded3',letterSpacing:3}).setOrigin(.5).setInteractive({useHandCursor:true});b.on('pointerover',()=>b.setColor('#fff').setScale(1.06));b.on('pointerout',()=>b.setColor('#c8ded3').setScale(1));b.on('pointerdown',()=>{requestGameFullscreen();this.scene.start('Arena')});let st=this.add.text(640,465,'[ CONTROLLER SETTINGS ]',{fontSize:12,color:'#8fb5a7',letterSpacing:2}).setOrigin(.5).setInteractive({useHandCursor:true});st.on('pointerdown',()=>this.scene.start('Settings'));this.add.text(640,590,'WASD MOVE · SPACE DODGE · SHIFT JUMP · LMB ATTACK · Q HEAL · HOLD E ULT / RELEASE FIRE · F LIGHT · 1/2/3 RANGE',{fontSize:11,color:'#657b72',letterSpacing:1}).setOrigin(.5);this.add.text(640,640,'PRESS A / CROSS TO ENTER · ESCAPE RETURNS TO THE THRESHOLD',{fontSize:10,color:'#465b54',letterSpacing:2}).setOrigin(.5);this.padPrev=true}update(){let p=getPad(),down=btn(p,0);if(down&&!this.padPrev)this.scene.start('Arena');this.padPrev=down}}
class Settings extends Phaser.Scene{constructor(){super('Settings')}create(){this.cameras.main.setBackgroundColor('#0d171b');this.add.text(640,75,'CONTROLLER SETTINGS',{fontFamily:'Georgia',fontSize:34,color:'#d1ded8',letterSpacing:4}).setOrigin(.5);this.add.text(640,120,'Select an action, then use ◀ / ▶ or click to cycle its button.',{fontSize:13,color:'#82988f'}).setOrigin(.5);this.cfg=padConfig();this.rows=[];this.actions=[['DODGE','dodge'],['JUMP','jump'],['MELEE ATTACK','attack'],['CHANGE RANGE','range'],['BURST ULTIMATE','burst'],['BEAM ULTIMATE','beam'],['HEAL','heal'],['LIGHT STRIKE','light']];this.names=['A / Cross','B / Circle','X / Square','Y / Triangle','LB / L1','RB / R1','LT / L2','RT / R2','L3','R3'];this.indices=[0,1,2,3,4,5,6,7,10,11];this.actions.forEach(([label,key],i)=>{let y=190+i*54;this.add.text(390,y,label,{fontSize:15,color:'#b9d5ce',letterSpacing:2}).setOrigin(0,.5);let value=this.add.text(850,y,this.names[this.indices.indexOf(this.cfg[key])]||'BUTTON '+this.cfg[key],{fontSize:15,color:'#9fe0c9'}).setOrigin(.5).setInteractive({useHandCursor:true});let change=dir=>{let j=this.indices.indexOf(this.cfg[key]);j=(j+dir+this.indices.length)%this.indices.length;this.cfg[key]=this.indices[j];value.setText(this.names[j]);localStorage.setItem('unfolding_pad',JSON.stringify(this.cfg))};value.on('pointerdown',()=>change(1));this.rows.push({value,change})});this.add.text(640,600,'CLICK A BINDING TO CYCLE · ARROW KEYS CHANGE SELECTED BINDING',{fontSize:10,color:'#657b72',letterSpacing:1}).setOrigin(.5);let back=this.add.text(640,660,'[ SAVE & RETURN ]',{fontSize:16,color:'#c8ded3'}).setOrigin(.5).setInteractive({useHandCursor:true});back.on('pointerdown',()=>this.scene.start('Menu'));this.selected=0;this.padPrev=[];this.navKeys={up:this.input.keyboard.addKey('UP'),down:this.input.keyboard.addKey('DOWN'),left:this.input.keyboard.addKey('LEFT'),right:this.input.keyboard.addKey('RIGHT')};this.add.text(640,630,'Keyboard: ↑ / ↓ select · ← / → change · Enter save',{fontSize:10,color:'#657b72'}).setOrigin(.5)}update(){if(Phaser.Input.Keyboard.JustDown(this.navKeys.up))this.selected=(this.selected+this.rows.length-1)%this.rows.length;if(Phaser.Input.Keyboard.JustDown(this.navKeys.down))this.selected=(this.selected+1)%this.rows.length;if(Phaser.Input.Keyboard.JustDown(this.navKeys.left))this.rows[this.selected].change(-1);if(Phaser.Input.Keyboard.JustDown(this.navKeys.right))this.rows[this.selected].change(1);let p=getPad();if(p){let down=p.buttons.map((_,i)=>btn(p,i));if(down[0]&&!this.padPrev[0])this.rows[this.selected].change(1);if(down[1]&&!this.padPrev[1])this.scene.start('Menu');this.padPrev=down}}}
class Arena extends Phaser.Scene{constructor(){super('Arena')}create(){this.enemies=[];this.projectiles=[];this.hostileShots=[];this.weaponDrops=[];this.healthDrops=[];this.flaskDrops=[];this.wave=0;this.transition=false;this.boss=null;this.bosses=[];this.bossActive=false;this.ended=false;this.playerDead=false;preparePixelArt(this);this.physics.world.setBounds(62,62,WW-124,WH-124);this.obstacles=this.physics.add.staticGroup();this.drawArena();this.player=new Hero(this,950,700);this.physics.add.collider(this.player.bodySprite,this.obstacles);this.cameras.main.setBounds(0,0,WW,WH).startFollow(this.player.bodySprite,true,.09,.09);this.makeHUD();this.input.keyboard.on('keydown-ESC',()=>this.scene.start('Hub'));this.input.keyboard.on('keydown-M',()=>{GameAudio.enabled=!GameAudio.enabled;if(GameAudio.master)GameAudio.master.gain.value=GameAudio.enabled ? 0.22 : 0});this.startWave(0)}drawArena(){
 // Base floor: warm slate, teal seams and broken tile variation across the full playfield.
 this.add.rectangle(950,700,WW,WH,0x172426).setDepth(0);
 let floor=this.add.graphics().setDepth(0);
 for(let y=24,row=0;y<WH-20;y+=88,row++)for(let x=24,col=0;x<WW-20;x+=104,col++){
  let k=(row*13+col*7)%7,colors=[0x263936,0x2b3c37,0x30413b,0x233431,0x35443d,0x293a37,0x30413d];
  floor.fillStyle(colors[k],.96).fillPoints([new Phaser.Geom.Point(x+3,y+2),new Phaser.Geom.Point(x+96,y+7),new Phaser.Geom.Point(x+101,y+78),new Phaser.Geom.Point(x+8,y+83)],true);
  floor.lineStyle(2,0x61756a,.25).strokePoints([new Phaser.Geom.Point(x+3,y+2),new Phaser.Geom.Point(x+96,y+7),new Phaser.Geom.Point(x+101,y+78),new Phaser.Geom.Point(x+8,y+83)],true);
  if(k===2||k===5){floor.lineStyle(2,0x0c1917,.65);floor.lineBetween(x+20,y+12,x+35,y+39);floor.lineBetween(x+35,y+39,x+29,y+67)}
  if((row+col)%5===0){floor.fillStyle(0x8aa58c,.18).fillRect(x+18,y+20,18,3);floor.fillRect(x+24,y+25,9,2)}
 }
 // Outer retaining wall, broken battlements, and a layered central sigil.
 let frame=this.add.graphics().setDepth(2);frame.lineStyle(18,0x101a1b,.95).strokeRect(35,35,WW-70,WH-70);frame.lineStyle(8,0x52685d,.9).strokeRect(47,47,WW-94,WH-94);frame.lineStyle(2,0xb38b52,.32).strokeRect(62,62,WW-124,WH-124);
 for(let [x,y] of [[150,150],[1750,150],[150,1250],[1750,1250]]){frame.fillStyle(0x53665a,.9).fillRect(x-46,y-35,92,70);frame.fillStyle(0x273b34,.95).fillRect(x-34,y-24,68,48);frame.lineStyle(3,0xb58b4d,.4).strokeRect(x-34,y-24,68,48)}
 let sig=this.add.graphics().setDepth(1);sig.lineStyle(4,0xc19b55,.22).strokeCircle(950,700,280);sig.lineStyle(2,0x7bc6a5,.18).strokeCircle(950,700,245);sig.lineStyle(2,0xb58d50,.2).strokeCircle(950,700,205);for(let a=0;a<12;a++){let q=a*Math.PI/6;sig.lineBetween(950+Math.cos(q)*205,700+Math.sin(q)*205,950+Math.cos(q)*280,700+Math.sin(q)*280)}
 // Static braziers along the perimeter; warm light pools make the floor less monochrome.
 this.torches=[];for(let [x,y] of [[170,180],[950,145],[1730,180],[170,700],[1730,700],[170,1220],[950,1255],[1730,1220]]){
  this.add.ellipse(x,y+20,76,34,0x050b0b,.65).setDepth(2);this.add.rectangle(x,y+2,34,48,0x354a40).setStrokeStyle(3,0x788a6c,.7).setDepth(4);this.add.rectangle(x,y-23,18,9,0x9b7040).setDepth(5);
  let halo=this.add.circle(x,y-35,54,0xffa84f,.07).setDepth(1);let f=this.add.ellipse(x,y-38,13,25,0xffb45f,.9).setDepth(6);let core=this.add.ellipse(x,y-39,6,14,0xffe6a0,.95).setDepth(7);
  this.tweens.add({targets:[f,core],scaleY:.68,alpha:.65,duration:Phaser.Math.Between(260,510),yoyo:true,repeat:-1});this.torches.push(halo);
 }
 // Ambient foliage, rubble and broken statues around the perimeter.
 this.ambientProps=[];for(let i=0;i<34;i++){let x=Phaser.Math.Between(100,1800),y=Phaser.Math.Between(100,1300);if(Math.hypot(x-950,y-700)<410)continue;let leaf=this.add.ellipse(x,y,Phaser.Math.Between(18,38),Phaser.Math.Between(9,19),[0x6c4c3b,0x8c3f3d,0x46634a,0x7b7043][i%4],.55).setRotation(Math.random()*3).setDepth(2);this.ambientProps.push(leaf);if(i%4===0)this.tweens.add({targets:leaf,y:leaf.y-Phaser.Math.Between(8,20),alpha:.25,duration:Phaser.Math.Between(1800,3400),yoyo:true,repeat:-1})}
 this.waveProps=[];this.waveDecor=[];
}

makeHUD(){this.add.rectangle(146,82,285,132,0x081114,.54).setOrigin(.5).setScrollFactor(0).setDepth(98).setStrokeStyle(1,0x536a61,.24);this.add.text(20,20,'VITALITY',{fontSize:12,color:'#b9d5ce',letterSpacing:2}).setScrollFactor(0).setDepth(100);this.hpBg=this.add.rectangle(105,48,170,12,0x101719).setScrollFactor(0).setDepth(100);this.hpBar=this.add.rectangle(20,48,170,12,0x79c8aa).setOrigin(0,.5).setScrollFactor(0).setDepth(101);
this.hpText=this.add.text(200,39,'100 / 100',{fontSize:11,color:'#d0e5dc'}).setScrollFactor(0).setDepth(102);this.waveLabel=this.add.text(640,35,'WAVE 1 / 3',{fontSize:17,color:'#c5d5ce',letterSpacing:3}).setOrigin(.5).setScrollFactor(0).setDepth(100);this.hostile=this.add.text(20,75,'HOSTILES: 3',{fontSize:12,color:'#8fa49d'}).setScrollFactor(0).setDepth(100);this.message=this.add.text(640,130,'',{fontFamily:'Georgia',fontSize:25,color:'#d7e5df',letterSpacing:3}).setOrigin(.5).setScrollFactor(0).setDepth(100);this.add.text(20,680,'WASD MOVE · SPACE DODGE · SHIFT JUMP · LMB ATTACK · Q HEAL · HOLD E ULT / RELEASE FIRE · F LIGHT · 1/2/3 RANGE',{fontSize:11,color:'#72817c',letterSpacing:1}).setScrollFactor(0).setDepth(100);this.add.text(1260,680,'M: SOUND  ·  ESC: THRESHOLD',{fontSize:10,color:'#72817c'}).setOrigin(1).setScrollFactor(0).setDepth(100);this.rangeText=this.add.text(640,675,'SHORT · 1',{fontSize:11,color:'#9fd8c8',letterSpacing:2}).setOrigin(.5).setScrollFactor(0).setDepth(100);this.ultLabel=this.add.text(20,101,'ULTIMATE · BURST',{fontSize:11,color:'#a9e8dc',letterSpacing:2}).setScrollFactor(0).setDepth(100);
this.ultBg=this.add.rectangle(105,123,170,10,0x101719).setOrigin(0,.5).setScrollFactor(0).setDepth(100);
this.ultBar=this.add.rectangle(20,123,0,10,0x72e2ce).setOrigin(0,.5).setScrollFactor(0).setDepth(101);
this.ultPct=this.add.text(200,115,'0%',{fontSize:11,color:'#c7eee4'}).setScrollFactor(0).setDepth(102);
this.buffStatus=this.add.text(640,75,'',{fontSize:12,color:'#a8f0cf',letterSpacing:2}).setOrigin(.5).setScrollFactor(0).setDepth(101);
this.perkStatus=this.add.text(20,145,'PERKS  —',{fontSize:10,color:'#8da99d',letterSpacing:1}).setScrollFactor(0).setDepth(100);this.dodgeBg=this.add.rectangle(1015,635,116,58,0x182c35,.96).setStrokeStyle(2,0x77a9b4).setScrollFactor(0).setDepth(1000).setInteractive({useHandCursor:true});this.dodgeText=this.add.text(1015,635,'DODGE ∞',{fontSize:15,color:'#d5edf0',letterSpacing:2}).setOrigin(.5).setScrollFactor(0).setDepth(1001);this.dodgeBg.on('pointerover',()=>this.dodgeBg.setFillStyle(0x28505a));this.dodgeBg.on('pointerout',()=>this.dodgeBg.setFillStyle(0x182c35));this.dodgeBg.on('pointerdown',()=>this.player.evade(this.time.now,0,0))} startWave(i){this.wave=i;this.transition=false;this.waveProps=this.waveProps||[];this.waveLabel.setText(`WAVE ${i+1} / 9`);this.message.setText(`WAVE ${i+1}`);this.shiftArena(i);this.time.delayedCall(1000,()=>this.message.setText(''));
let pool=[['normal','normal','ranged'],['fast','normal','ranged','normal'],['heavy','hybrid','fast','ranged'],['fast','fast','hybrid','ranged','normal'],['heavy','ranged','hybrid','fast','normal'],['heavy','heavy','fast','ranged','hybrid'],['fast','hybrid','ranged','normal','heavy','fast'],['heavy','hybrid','ranged','fast','fast','normal'],['heavy','heavy','hybrid','ranged','fast','normal']];
let spots=[[420,300],[1480,300],[450,1100],[1450,1100],[950,220],[950,1180]];
pool[i].forEach((t,n)=>this.enemies.push(new Foe(this,spots[n][0],spots[n][1],t)))}shiftArena(i){
 const titles=['THE THRESHOLD','THE BROKEN GALLERY','DROWNED SANCTUM','THE WITHERING GROVE','ASHEN FOUNDRY','THE HOLLOW COURT','THE VEILED ARCHIVE','THE SUNKEN VAULT','THE LAST THRESHOLD'];
 const themes=[
  {floor:0x294238,glow:0x8bc69a,wall:0x465d4d,accent:0xb78a4e},
  {floor:0x353b36,glow:0xd2a35d,wall:0x5c5140,accent:0xd1a05b},
  {floor:0x203d3e,glow:0x4ec7bd,wall:0x365b5a,accent:0x65c5bb},
  {floor:0x2b4434,glow:0x7ebd70,wall:0x405d45,accent:0xb74f4b},
  {floor:0x493126,glow:0xff914b,wall:0x63402d,accent:0xe66a3e},
  {floor:0x34313f,glow:0xb48ad8,wall:0x51465d,accent:0x9b7bb7},
  {floor:0x273b43,glow:0x70c4d0,wall:0x405963,accent:0xc6a66b},
  {floor:0x263a3c,glow:0x5b9e9a,wall:0x3a5151,accent:0x8c7eaa},
  {floor:0x482b32,glow:0xff6d62,wall:0x62353b,accent:0xd65d4f}
 ];
 const theme=themes[i%themes.length];
 (this.waveProps||[]).forEach(o=>{this.obstacles.remove(o,true,true);o.destroy()});this.waveProps=[];
 (this.waveDecor||[]).forEach(o=>o.destroy());this.waveDecor=[];
 this.children.list.filter(o=>o.getData&&o.getData('waveTint')).forEach(o=>o.destroy());
 // Full-floor colour treatment and hall-specific architectural overlay.
 let wash=this.add.rectangle(950,700,WW-100,WH-100,theme.floor,.28).setDepth(1);wash.setData('waveTint',true);
 let architecture=this.add.graphics().setDepth(2);architecture.setData('waveTint',true);
 architecture.lineStyle(5,theme.glow,.18);
 if(i===0||i===3){ // open courtyard / overgrown hall: large broken circular walkways
  for(let r of [360,430,510])architecture.strokeCircle(950,700,r);
  for(let a=0;a<16;a++){let q=a*Math.PI/8;architecture.lineBetween(950+Math.cos(q)*360,700+Math.sin(q)*360,950+Math.cos(q)*520,700+Math.sin(q)*520)}
 }else if(i===1||i===5||i===6){ // enclosed gallery: long aisle lines and cross-aisles
  for(let x of [280,500,1400,1620]){architecture.lineStyle(7,theme.wall,.75).lineBetween(x,100,x,1300);architecture.lineStyle(2,theme.glow,.22).lineBetween(x+24,100,x+24,1300)}
  for(let y of [330,700,1070])architecture.lineBetween(130, y,1770,y);
 }else if(i===2||i===7){ // drowned/sunken: concentric pools and broken bridges
  for(let r of [180,300,470])architecture.strokeCircle(950,700,r);
  architecture.lineStyle(24,0x3e8d8c,.18).lineBetween(150,700,1750,700);architecture.lineBetween(950,120,950,1280);
 }else if(i===4){ // foundry: molten channels
  architecture.lineStyle(46,0xb94f2d,.22).lineBetween(250,300,620,500,920,440,1280,760,1650,1030);
  architecture.lineStyle(8,0xffa04b,.42).lineBetween(250,300,620,500,920,440,1280,760,1650,1030);
 }else{ // collapse: radial fracture lines and broken outer ring
  for(let a=0;a<20;a++){let q=a*Math.PI/10;architecture.lineBetween(950+Math.cos(q)*130,700+Math.sin(q)*130,950+Math.cos(q)*720,700+Math.sin(q)*720)}
  architecture.lineStyle(18,0x090e12,.85).strokeCircle(950,700,510);
 }
 // Per-wave full perimeter wall sections: some halls become enclosed, others open or fractured.
 const wallSegments=[];const sides=[['top',130,130,1640,0],['bottom',130,1270,1640,0],['left',130,130,0,1140],['right',1770,130,0,1140]];
 // Gap indices per hall, one set for each side in `sides` order: [top, bottom, left, right].
 const GAP_SETS=[
  [[0,3,7,11],[1,5,9,13],[2,6,10,14],[1,5,9,13]],
  [[2,3,10,11],[0,1,7,8],[4,5,11,12],[0,6,7,15]],
  [[0,4,8,12],[2,6,10,14],[1,5,9,13],[3,7,11,15]],
  [[1,2,8,9],[3,4,11,12],[0,4,8,12],[2,6,10,14]],
  [[0,1,6,7],[2,3,10,11],[3,4,12,13],[1,2,8,9]],
  [[3,4,9,10],[0,1,7,8],[2,5,11,14],[4,5,12,13]],
  [[1,5,9,13],[2,6,10,14],[0,4,8,12],[3,7,11,15]],
  [[0,4,8,12],[1,5,9,13],[2,6,10,14],[2,6,10,14]],
  [[2,3,6,7,10,11],[0,1,4,5,8,9],[1,2,7,8,13,14],[0,5,6,9,10,15]]
 ];
 let gapSet=GAP_SETS[i];
 sides.forEach(([side,sx,sy,dx,dy],si)=>{for(let n=0;n<16;n++){if(gapSet[si].includes(n))continue;let x=si<2?sx+n*102:sx,y=si<2?sy:sy+n*71,w=si<2?90:0,h=si<2?0:58;if(si>=2)x=sx;let wall=this.add.rectangle(x,y,w||58,h||82,theme.wall,.96).setStrokeStyle(3,theme.accent,.48).setDepth(5);this.physics.add.existing(wall,true);this.obstacles.add(wall);this.waveProps.push(wall);wallSegments.push(wall)}});
 // Interior structures are radically different per hall, not merely relocated centre pillars.
 const structures=[
  [[420,390,'pillar'],[1480,390,'pillar'],[420,1010,'pillar'],[1480,1010,'pillar'],[950,300,'statue'],[950,1100,'statue'],[600,700,'rubble'],[1300,700,'rubble']],
  [[360,300,'wallH'],[360,390,'wallH'],[360,480,'wallH'],[1540,300,'wallH'],[1540,390,'wallH'],[1540,480,'wallH'],[650,700,'pillar'],[1250,700,'pillar'],[950,980,'statue']],
  [[480,450,'rubble'],[1420,450,'rubble'],[480,950,'rubble'],[1420,950,'rubble'],[950,420,'pillar'],[950,980,'pillar'],[700,700,'pool'],[1200,700,'pool']],
  [[320,350,'tree'],[480,520,'tree'],[1450,340,'tree'],[1600,580,'tree'],[340,1030,'tree'],[1500,1050,'tree'],[760,450,'rubble'],[1160,950,'rubble']],
  [[400,360,'wallV'],[400,460,'wallV'],[400,560,'wallV'],[1500,840,'wallV'],[1500,940,'wallV'],[1500,1040,'wallV'],[700,700,'pillar'],[1200,700,'pillar']],
  [[350,350,'pillar'],[350,1050,'pillar'],[1550,350,'pillar'],[1550,1050,'pillar'],[650,500,'statue'],[1250,900,'statue'],[950,350,'wallH'],[950,1050,'wallH']],
  [[450,350,'wallV'],[450,450,'wallV'],[450,550,'wallV'],[1450,850,'wallV'],[1450,950,'wallV'],[1450,1050,'wallV'],[950,350,'statue'],[950,1050,'statue']],
  [[350,450,'rubble'],[1550,450,'rubble'],[350,950,'rubble'],[1550,950,'rubble'],[650,700,'pool'],[1250,700,'pool'],[950,350,'pillar'],[950,1050,'pillar']],
  [[300,300,'rubble'],[1600,300,'rubble'],[300,1100,'rubble'],[1600,1100,'rubble'],[600,500,'wallH'],[1300,900,'wallH'],[950,350,'pillar'],[950,1050,'pillar']]
 ];
 structures[i].forEach(([x,y,type])=>{
  let o;
  if(type==='wallH'||type==='wallV'){o=this.add.rectangle(x,y,type==='wallH'?210:55,type==='wallH'?54:190,theme.wall).setStrokeStyle(4,theme.accent,.6).setDepth(5)}
  else if(type==='pillar'||type==='statue'){o=this.add.rectangle(x,y,type==='statue'?78:58,type==='statue'?112:76,type==='statue'?0x6b6250:theme.wall).setStrokeStyle(4,theme.accent,.7).setDepth(5);let cap=this.add.rectangle(x,y-(type==='statue'?46:34),type==='statue'?94:72,14,theme.accent,.65).setDepth(6);this.waveDecor.push(cap)}
  else if(type==='tree'){o=this.add.circle(x,y,48,0x293d2c).setStrokeStyle(5,0x9a5142,.75).setDepth(5);for(let k=0;k<5;k++){let leaf=this.add.circle(x+Phaser.Math.Between(-38,38),y+Phaser.Math.Between(-40,35),Phaser.Math.Between(14,25),[0x91443e,0x5d7b4c,0xb35a48][k%3],.85).setDepth(6);this.waveDecor.push(leaf)}}
  else if(type==='pool'){o=this.add.ellipse(x,y,180,105,0x287b79,.25).setStrokeStyle(5,theme.glow,.5).setDepth(3)}
  else{o=this.add.rectangle(x,y,Phaser.Math.Between(70,120),Phaser.Math.Between(35,65),0x4c5144).setRotation(Phaser.Math.FloatBetween(-.5,.5)).setStrokeStyle(3,theme.accent,.35).setDepth(5)}
  if(type!=='pool'){this.physics.add.existing(o,true);this.obstacles.add(o);this.waveProps.push(o)}else this.waveDecor.push(o);
 });
 // Distinctive coloured light and hall title spanning the scene.
 let glow=this.add.circle(950,700,460,theme.glow,.045).setDepth(1);glow.setData('waveTint',true);let title=this.add.text(950,1350,titles[i],{fontFamily:'Georgia',fontSize:18,color:'#d5c49b',letterSpacing:6}).setOrigin(.5).setDepth(3);title.setData('waveTint',true);
 this.cameras.main.shake(320,.003);
}

update(t,dt){if(this.player&&!this.player.dead)this.player.update(t,dt);this.enemies.forEach(e=>{if(!e.dead)e.update(t,dt)});;this.hostileShots=this.hostileShots.filter(p=>{p.update(dt);return !p.dead});this.weaponDrops=this.weaponDrops.filter(p=>{p.update(t);return !p.dead});this.healthDrops=this.healthDrops.filter(p=>{p.update(t);return !p.dead});this.flaskDrops=this.flaskDrops.filter(p=>{p.update(t);return !p.dead});if(this.bosses)this.bosses.forEach(b=>{if(!b.dead)b.update(t,dt)});let alive=this.enemies.filter(e=>!e.dead).length;this.hpBar.width=170*this.player.hp/this.player.maxHp;this.hpText.setText(`${Math.ceil(this.player.hp)} / ${this.player.maxHp}  ·  FLASK ${this.player.flasks}`);this.ultBar.width=170*this.player.charge/100;this.ultPct.setText(`${Math.floor(this.player.charge)}%`);this.ultLabel.setText(`ULTIMATE · ${this.player.ultMode?'BEAM':'BURST'} · E TO RELEASE`);
let remaining=Math.max(0,this.player.empoweredUntil-t);this.buffStatus.setText(remaining>0?`ECHO EMPOWERED · ${(remaining/1000).toFixed(1)}s`:'');
let perks=[];if(this.player.damageBonus)perks.push(`EDGE +${Math.round(this.player.damageBonus*100)}%`);if(this.player.maxHp>100)perks.push(`VIGOR ${this.player.maxHp} HP`);if(this.player.flasks>2)perks.push(`ABUNDANCE +${this.player.flasks-2} FLASK`);this.perkStatus.setText(`PERKS  ${perks.length?perks.join('  ·  '):'—'}`);this.hostile.setText(this.bossActive?`GUARDIANS: ${(this.bosses||[]).filter(b=>!b.dead).length}`:`HOSTILES: ${alive}`);if(!alive&&!this.transition&&!this.bossActive&&!this.ended&&!this.playerDead)this.clearWave()}clearWave(){this.transition=true;this.player.hp=Math.min(this.player.maxHp,this.player.hp+18);if((this.wave+1)%3!==0){this.message.setText('THE HALLS SHIFT...');this.time.delayedCall(1400,()=>this.startWave(this.wave+1))}
else{this.bossActive=true;this.message.setText('A PRESENCE STIRS...');this.cameras.main.shake(450,.008);this.time.delayedCall(1500,()=>{this.message.setText('');this.spawnBossEncounter()})}}spawnBossEncounter(){
this.bossActive=true;GameAudio.play('boss');this.bosses=[];let n=(this.wave===5||Math.random()<.28)?2:1;
let names=['THE WARDEN','THE HOLLOW KNIGHT','THE ASHEN REGENT','THE VEILED TWIN'];
for(let i=0;i<n;i++){let b=new Warden(this,950+(i?190:-190),440+(i?80:0));b.configureVariant((this.wave+i+Math.floor(Math.random()*4))%4,n===2);if(i>0){b.bg.setVisible(false);b.bar.setVisible(false);b.label.setVisible(false);b.phaseText.setVisible(false)}this.bosses.push(b)}
this.boss=this.bosses[0];this.message.setText(n===2?'THE TWINS HAVE AWAKENED':'A GUARDIAN AWAKENS');this.time.delayedCall(1300,()=>this.message.setText(''));
}
onBossUnitDefeated(b){if(this.bosses&&this.bosses.every(x=>x.dead)){this.bossesDefeated()}}
bossesDefeated(){localStorage.setItem('unfolding_shards',String(+(localStorage.getItem('unfolding_shards')||0)+1));this.transition=true;this.bossActive=false;this.boss=null;this.cameras.main.setAlpha(1);this.cameras.main.setBackgroundColor('#182328');this.message.setText('THE STRUCTURE YIELDS');this.spawnFlaskDrop(this.player.bodySprite.x+55,this.player.bodySprite.y+10);this.time.delayedCall(900,()=>this.showBuffChoice())}
showBuffChoice(){
this.message.setText('');
let choices=[{name:'VIGOR',desc:'+25 maximum health\nRestore 25 vitality',apply:()=>{this.player.maxHp+=25;this.player.hp=Math.min(this.player.maxHp,this.player.hp+25)}},{name:'EDGE',desc:'Melee damage\n+20%',apply:()=>this.player.damageBonus=(this.player.damageBonus||0)+.20},{name:'ABUNDANCE',desc:'+1 Vitality Flask\ncharge',apply:()=>this.player.flasks=Math.min(this.player.maxFlasks,this.player.flasks+1)}];
this.buffObjects=[];
const add=o=>{this.buffObjects.push(o);return o};
add(this.add.rectangle(640,365,700,280,0x101a1d,.98).setStrokeStyle(2,0x718e82).setScrollFactor(0).setDepth(1500));
add(this.add.text(640,265,'CHOOSE ONE PERK',{fontSize:17,color:'#d4e8de',letterSpacing:3}).setOrigin(.5).setScrollFactor(0).setDepth(1501));
choices.forEach((c,i)=>{let x=405+i*235;let card=add(this.add.rectangle(x,390,205,150,0x1b2b2d,.98).setStrokeStyle(2,0x526e63).setScrollFactor(0).setDepth(1501).setInteractive({useHandCursor:true}));let title=add(this.add.text(x,350,c.name,{fontSize:16,color:'#d2e8dc',letterSpacing:2,align:'center'}).setOrigin(.5).setScrollFactor(0).setDepth(1502));let desc=add(this.add.text(x,405,c.desc,{fontSize:12,color:'#a9c4b8',align:'center',lineSpacing:8,wordWrap:{width:175}}).setOrigin(.5).setScrollFactor(0).setDepth(1502));let select=()=>{GameAudio.play('perk');c.apply();this.buffObjects.forEach(o=>o.destroy());this.buffObjects=[];this.transition=false;if(this.wave===8)this.onWin();else this.startWave(this.wave+1)};card.on('pointerover',()=>card.setFillStyle(0x29443d));card.on('pointerout',()=>card.setFillStyle(0x1b2b2d));card.on('pointerdown',select);title.setInteractive({useHandCursor:true}).on('pointerdown',select);desc.setInteractive({useHandCursor:true}).on('pointerdown',select)});
}
spawnWeaponDrop(x,y){this.weaponDrops.push(new WeaponDrop(this,x,y))}spawnHealthDrop(x,y){this.healthDrops.push(new HealthDrop(this,x,y))}spawnFlaskDrop(x,y){this.flaskDrops.push(new FlaskDrop(this,x,y))}
burst(x,y,c){for(let i=0;i<7;i++){let a=Math.PI*2*i/7,d=Phaser.Math.Between(15,35),o=this.add.circle(x,y,3,c);this.tweens.add({targets:o,x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,alpha:0,duration:330,onComplete:()=>o.destroy()})}}onDeath(){if(this.playerDead)return;GameAudio.play('death');this.playerDead=true;this.physics.pause();this.endScreen(false)}onWin(){if(this.ended)return;this.ended=true;localStorage.setItem('unfolding_shards',String(+(localStorage.getItem('unfolding_shards')||0)+5));this.cameras.main.flash(500,180,220,200);this.message.setText('THE HALLS FALL SILENT');this.time.delayedCall(1500,()=>this.endScreen(true))}endScreen(win){this.add.rectangle(640,360,1280,720,0x05090c,.86).setScrollFactor(0).setDepth(2000);this.add.text(640,275,win?'THE WARDEN HAS FALLEN':'YOUR EXPEDITION ENDS',{fontFamily:'Georgia',fontSize:34,color:'#d2e2da',letterSpacing:3}).setOrigin(.5).setScrollFactor(0).setDepth(2001);this.add.text(640,335,win?'BUT THE STRUCTURE REMEMBERS.':'THE STRUCTURE REMAINS.',{fontSize:13,color:'#819d91',letterSpacing:3}).setOrigin(.5).setScrollFactor(0).setDepth(2001);let b=this.add.text(640,430,'[ RETURN TO THE THRESHOLD ]',{fontSize:17,color:'#a9c8bd',letterSpacing:2}).setOrigin(.5).setInteractive({useHandCursor:true}).setScrollFactor(0).setDepth(2001);b.on('pointerdown',()=>{requestGameFullscreen();this.scene.start('Hub')})}}
class Hero{constructor(s,x,y){this.s=s;this.hp=100;this.maxHp=100;this.maxFlasks=5;let bonus=Math.max(0,Math.min(3,+(localStorage.getItem('unfolding_bonus_flask')||0)));this.flasks=Math.min(this.maxFlasks,2+bonus);localStorage.setItem('unfolding_bonus_flask','0');this.autoRevive=true;this.dead=false;this.dodge=false;this.dodgeT=0;this.jumpT=0;this.invul=false;this.invulT=0;this.lastDodge=-1e9;this.lastMelee=-1e9;this.lastShot=-1e9;this.attackMode=1;this.charge=0;this.ultMode=0;this.empoweredUntil=0;this.fx=1;this.fy=0;this.shadow=s.add.ellipse(x,y+14,40,17,0x000000,.38).setDepth(3);this.bodySprite=s.add.image(x,y,'hero-pixel').setScale(1.18).setDepth(6);s.physics.add.existing(this.bodySprite);this.bodySprite.body.setCircle(15).setCollideWorldBounds(true);this.keys=s.input.keyboard.addKeys({up:'W',down:'S',left:'A',right:'D',up2:'UP',down2:'DOWN',left2:'LEFT',right2:'RIGHT',dodge:'SPACE',jump:'SHIFT',short:'ONE',medium:'TWO',long:'THREE',ultMode:'T',ultimate:'E',heal:'Q',light:'F'});this.slash=s.add.arc(x,y,42,-65,65,false,0xbffff0,0).setDepth(7);this.slash.setStrokeStyle(5,0xbffff0,0);this.aimGuide=s.add.graphics().setDepth(4);this.ultimateGuide=s.add.graphics().setDepth(5);this.attackButton=s.add.rectangle(1150,635,150,58,0x183b3b,.96).setStrokeStyle(2,0x69b9a9).setScrollFactor(0).setDepth(1000).setInteractive({useHandCursor:true});this.attackText=s.add.text(1150,635,'ATTACK',{fontSize:17,color:'#d5fff3',letterSpacing:2}).setOrigin(.5).setScrollFactor(0).setDepth(1001);this.attackButton.on('pointerover',()=>this.attackButton.setFillStyle(0x28605a));this.attackButton.on('pointerout',()=>this.attackButton.setFillStyle(0x183b3b));this.attackButton.on('pointerdown',()=>this.melee(s.time.now,null));s.input.mouse.disableContextMenu();this.pointer=p=>{if(this.dead||(p.x>950&&p.x<1080&&p.y>585))return;if(p.button===0)this.melee(s.time.now,p);if(p.button===2)this.attackMode=(this.attackMode+1)%3};s.input.on('pointerdown',this.pointer);s.input.on('pointermove',p=>{if(p.x<950){let a=this.aim(p);this.fx=a.x;this.fy=a.y}});this.projectiles=[];this.padPrev=[]}aim(p){if(!p)return{x:this.fx,y:this.fy};let q=this.s.cameras.main.getWorldPoint(p.x,p.y),dx=q.x-this.bodySprite.x,dy=q.y-this.bodySprite.y,n=Math.hypot(dx,dy)||1;return{x:dx/n,y:dy/n}}update(t,dt){if(this.dead)return;let nativePads=(typeof navigator!=='undefined'&&navigator.getGamepads)?navigator.getGamepads():[],nativePad=nativePads&&nativePads[0],phaserPad=this.s.input.gamepad&&this.s.input.gamepad.getPad(0),pad=nativePad||phaserPad;const axis=(i)=>{if(!pad||!pad.axes||!pad.axes[i])return 0;let a=pad.axes[i];return typeof a==='number'?a:(typeof a.getValue==='function'?a.getValue():0)};const buttonDown=(i)=>{if(!pad||!pad.buttons||!pad.buttons[i])return false;let b=pad.buttons[i];return typeof b==='object'?!!(b.pressed||b.value>.55):!!b};let pressed=(i)=>buttonDown(i),just=(i)=>pressed(i)&&!this.padPrev[i];let dx=(this.keys.right.isDown||this.keys.right2.isDown?1:0)-(this.keys.left.isDown||this.keys.left2.isDown?1:0),dy=(this.keys.down.isDown||this.keys.down2.isDown?1:0)-(this.keys.up.isDown||this.keys.up2.isDown?1:0),n=Math.hypot(dx,dy)||1;if(dx||dy){dx/=n;dy/=n}if(Phaser.Input.Keyboard.JustDown(this.keys.dodge))this.evade(t,dx,dy);if(Phaser.Input.Keyboard.JustDown(this.keys.jump))this.leap();if(Phaser.Input.Keyboard.JustDown(this.keys.short))this.attackMode=0;if(Phaser.Input.Keyboard.JustDown(this.keys.medium))this.attackMode=1;if(Phaser.Input.Keyboard.JustDown(this.keys.long))this.attackMode=2;if(Phaser.Input.Keyboard.JustDown(this.keys.ultMode))this.ultMode=1-this.ultMode;const ultDown=this.keys.ultimate.isDown;if(ultDown&&!this.ultKeyWasDown&&this.charge>=100)this.ultKeyHolding=true;if(!ultDown&&this.ultKeyWasDown&&this.ultKeyHolding){this.ultimate(t);this.ultKeyHolding=false}this.ultKeyWasDown=ultDown;if(Phaser.Input.Keyboard.JustDown(this.keys.heal))this.heal(t);if(Phaser.Input.Keyboard.JustDown(this.keys.light))this.lightStrike(t);
if(pad){
let ax=axis(0),ay=axis(1);
if(Math.abs(ax)>.18||Math.abs(ay)>.18){dx=ax;dy=ay;let mag=Math.hypot(dx,dy)||1;dx/=Math.max(1,mag);dy/=Math.max(1,mag)}
let rx=axis(2),ry=axis(3);
if(Math.abs(rx)>.22||Math.abs(ry)>.22){let mag=Math.hypot(rx,ry)||1;this.fx=rx/mag;this.fy=ry/mag}
let map=padConfig();if(just(map.dodge))this.evade(t,dx,dy);if(just(map.jump))this.leap();if(just(map.attack))this.melee(t,null);if(just(map.range))this.attackMode=(this.attackMode+1)%3;const burstHeld=pressed(map.burst),beamHeld=pressed(map.beam);if(burstHeld&&!this.padUltHolding&&this.charge>=100){this.ultMode=0;this.padUltHolding=true;this.padUltMode=0}if(beamHeld&&!this.padUltHolding&&this.charge>=100){this.ultMode=1;this.padUltHolding=true;this.padUltMode=1}if(this.padUltHolding&&!burstHeld&&!beamHeld){this.ultMode=this.padUltMode;this.ultimate(t);this.padUltHolding=false}if(just(map.heal))this.heal(t);if(just(map.light))this.lightStrike(t);
this.padPrev=Array.from({length:pad.buttons.length},(_,i)=>buttonDown(i));
}else{this.padPrev=[]}
if(this.s.rangeText)this.s.rangeText.setText(`${['SHORT · 1','MEDIUM · 2','LONG · 3'][this.attackMode]}   ·   ${this.ultMode?'BEAM':'BURST'} T   ·   ULT ${Math.floor(this.charge)}%   ·   LIGHT F`);if(this.s.dodgeText){this.s.dodgeText.setText('DODGE ∞');this.s.dodgeBg.setAlpha(1)}if(this.dodge&&((this.dodgeT-=dt)<=0)){this.dodge=false;this.bodySprite.setAlpha(1)}if(this.jumpT>0)this.jumpT=Math.max(0,this.jumpT-dt);if(this.invul&&((this.invulT-=dt)<=0)){this.invul=false;this.bodySprite.setAlpha(1)}if(!this.dodge)this.bodySprite.body.setVelocity(dx*(this.jumpT>0?285:255)*(1+(this.speedBonus||0)),dy*(this.jumpT>0?285:255)*(1+(this.speedBonus||0)));this.bodySprite.x=Phaser.Math.Clamp(this.bodySprite.x,82,WW-82);this.bodySprite.y=Phaser.Math.Clamp(this.bodySprite.y,82,WH-82);this.shadow.setPosition(this.bodySprite.x,this.bodySprite.y+14);this.drawAimGuide();}drawAimGuide(){if(!this.aimGuide)return;const modes=[{range:92,width:.62},{range:185,width:.40},{range:142,width:.32}],m=modes[this.attackMode],r=m.range*(this.s.time.now<this.empoweredUntil?1.28:1),a=Math.atan2(this.fy,this.fx),half=m.width;let x=this.bodySprite.x,y=this.bodySprite.y;this.aimGuide.clear();this.aimGuide.fillStyle(0x9debd7,.075);let pts=[new Phaser.Geom.Point(x,y)];for(let i=0;i<=12;i++){let q=a-half+(half*2*i/12);pts.push(new Phaser.Geom.Point(x+Math.cos(q)*r,y+Math.sin(q)*r))}this.aimGuide.fillPoints(pts,true);this.aimGuide.lineStyle(2,0xbaf5e5,.16);this.aimGuide.lineBetween(x,y,x+Math.cos(a)*r,y+Math.sin(a)*r);this.aimGuide.lineStyle(1,0xbaf5e5,.10);this.aimGuide.strokePoints(pts,true);this.drawUltimateGuide();}drawUltimateGuide(){if(!this.ultimateGuide)return;const g=this.ultimateGuide;g.clear();if(this.charge<100||this.dead||(!this.ultKeyHolding&&!this.padUltHolding))return;const x=this.bodySprite.x,y=this.bodySprite.y,a=Math.atan2(this.fy,this.fx);if(this.ultMode===1){const len=660,half=55,ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len,px=-Math.sin(a)*half,py=Math.cos(a)*half;g.fillStyle(0x8ff7e9,.105);g.fillPoints([new Phaser.Geom.Point(x+px,y+py),new Phaser.Geom.Point(ex+px,ey+py),new Phaser.Geom.Point(ex-px,ey-py),new Phaser.Geom.Point(x-px,y-py)],true);g.lineStyle(2,0xaafff2,.42);g.lineBetween(x,y,ex,ey);g.lineStyle(1,0xcafff6,.22);g.lineBetween(x+px,y+py,ex+px,ey+py);g.lineBetween(x-px,y-py,ex-px,ey-py);}else{g.lineStyle(2,0xbaffef,.34);g.strokeCircle(x,y,300);g.lineStyle(1,0xbaffef,.18);g.lineBetween(x,y,x+Math.cos(a)*300,y+Math.sin(a)*300);}}melee(t,p){
if(this.dead||t-this.lastMelee<250)return;
this.lastMelee=t;let a=this.aim(p);this.fx=a.x;this.fy=a.y;
const modes=[{range:92,damage:25,width:.62,label:'SHORT'},{range:185,damage:21,width:.40,label:'MEDIUM'},{range:142,damage:18,width:.32,label:'LONG'}];
let m=modes[this.attackMode],boost=t<this.empoweredUntil?1.28:1,r=m.range*boost;
this.slash.setPosition(this.bodySprite.x+a.x*r*.48,this.bodySprite.y+a.y*r*.48).setRotation(Math.atan2(a.y,a.x)).setRadius(r*.52).setStrokeStyle(this.attackMode===0?9:6,this.attackMode===2?0x8dd9f0:0xc7fff0,.95).setAlpha(1);
this.s.tweens.add({targets:this.slash,alpha:0,scale:1.18,duration:145,onComplete:()=>this.slash.setScale(1)});
const hit=(target,damage)=>{let x=target.sprite.x-this.bodySprite.x,y=target.sprite.y-this.bodySprite.y,d=Math.hypot(x,y);if(d<r+(target.r||40)&&(x*a.x+y*a.y)/d>1-m.width){target.hit(damage*boost*(1+(this.damageBonus||0)));this.charge=Math.min(100,this.charge+8)}};
for(let e of this.s.enemies)if(!e.dead)hit(e,m.damage);
if(this.s.bosses){for(let b of this.s.bosses)if(!b.dead)hit(b,m.damage)}
else if(this.s.boss&&!this.s.boss.dead)hit(this.s.boss,m.damage);
}
ultimate(t){
if(this.dead||this.charge<100)return;
this.charge=0;let a={x:this.fx,y:this.fy};
if(this.ultMode===0){
this.s.cameras.main.shake(240,.012);this.s.burst(this.bodySprite.x,this.bodySprite.y,0xb7fff0);
for(let e of this.s.enemies)if(!e.dead&&Phaser.Math.Distance.Between(this.bodySprite.x,this.bodySprite.y,e.sprite.x,e.sprite.y)<300)e.hit(115);
for(let b of (this.s.bosses||[]))if(!b.dead&&Phaser.Math.Distance.Between(this.bodySprite.x,this.bodySprite.y,b.sprite.x,b.sprite.y)<300)b.hit(95);
}else{
let x=this.bodySprite.x,y=this.bodySprite.y;
let beam=this.s.add.rectangle(x+a.x*330,y+a.y*330,660,34,0x9df8ef,.8).setRotation(Math.atan2(a.y,a.x)).setDepth(20);
this.s.tweens.add({targets:beam,alpha:0,duration:260,onComplete:()=>beam.destroy()});
let hit=(target)=>{let dx=target.sprite.x-x,dy=target.sprite.y-y,d=Math.hypot(dx,dy)||1,along=dx*a.x+dy*a.y,side=Math.abs(dx*a.y-dy*a.x);if(along>0&&along<660&&side<55)target.hit(165)};
for(let e of this.s.enemies)if(!e.dead)hit(e);for(let b of (this.s.bosses||[]))if(!b.dead)hit(b);
this.s.cameras.main.shake(180,.009);
}
}
shoot(t,p){this.attackMode=(this.attackMode+1)%3}
evade(t,x,y){if(this.dead)return;this.lastDodge=t;GameAudio.play('dodge');this.dodge=true;this.dodgeT=185;this.invul=true;this.invulT=205;if(!x&&!y){x=this.fx;y=this.fy}let n=Math.hypot(x,y)||1;this.bodySprite.body.setVelocity(0,0);this.bodySprite.body.setVelocity(x/n*790,y/n*790);this.bodySprite.setAlpha(.48);this.s.cameras.main.shake(45,.0015)}
heal(t){if(this.dead||this.hp>=this.maxHp||this.flasks<=0||(t-(this.lastHeal||-1e9))<8000)return;this.lastHeal=t;GameAudio.play('heal');this.flasks--;this.hp=Math.min(this.maxHp,this.hp+30);this.s.message.setText('+30 VITALITY');this.s.time.delayedCall(700,()=>{if(this.s.message.active)this.s.message.setText('')});this.s.burst(this.bodySprite.x,this.bodySprite.y,0xffa39a)}lightStrike(t){if(this.dead||t-(this.lastLight||-1e9)<155)return;this.lastLight=t;GameAudio.play('light');this.lightCombo=((this.lightCombo||0)%3)+1;let a={x:this.fx,y:this.fy},r=112,w=.48,damage=[0,13,15,19][this.lightCombo];let arc=this.s.add.arc(this.bodySprite.x+a.x*48,this.bodySprite.y+a.y*48,58,-55,55,false,0xbffff0,0).setRotation(Math.atan2(a.y,a.x)).setStrokeStyle(4,this.lightCombo===3?0xe7f5b5:0x9debd7,.72).setDepth(8);this.s.tweens.add({targets:arc,alpha:0,scale:1.22,duration:105,onComplete:()=>arc.destroy()});let hit=o=>{if(o.dead)return;let x=o.sprite.x-this.bodySprite.x,y=o.sprite.y-this.bodySprite.y,d=Math.hypot(x,y)||1;if(d<r+(o.r||40)&&(x*a.x+y*a.y)/d>.55){o.hit(damage*(1+(this.damageBonus||0)));this.charge=Math.min(100,this.charge+3)}};this.s.enemies.forEach(hit);(this.s.bosses||[]).forEach(hit)}leap(){if(this.dead||this.jumpT>0)return;this.jumpT=390;this.invul=true;this.invulT=Math.max(this.invulT,300);this.s.tweens.add({targets:this.bodySprite,scaleX:1.24,scaleY:1.34,duration:190,yoyo:true,ease:'Sine.easeOut'});this.s.tweens.add({targets:this.shadow,scale:.62,alpha:.18,duration:190,yoyo:true});this.s.burst(this.bodySprite.x,this.bodySprite.y,0x8bd9c8)}hurt(d){if(this.dead||this.invul)return;this.hp=Math.max(0,this.hp-d);this.invul=true;this.invulT=480;this.bodySprite.setTint(0xff6262);GameAudio.play('hit');this.s.cameras.main.shake(120,.005);this.s.time.delayedCall(140,()=>{if(!this.dead&&this.bodySprite.active)this.bodySprite.clearTint()});if(!this.hp){if(this.autoRevive){this.autoRevive=false;this.hp=35;this.invul=true;this.invulT=1800;this.bodySprite.setAlpha(.55);this.s.message.setText('LAST RESONANCE · +35 VITALITY');this.s.cameras.main.flash(220,120,220,190);this.s.time.delayedCall(1300,()=>{if(this.s.message.active)this.s.message.setText('')});this.s.burst(this.bodySprite.x,this.bodySprite.y,0x9debd7)}else{this.dead=true;this.bodySprite.body.setVelocity(0);this.s.onDeath()}}}}
class Bolt{constructor(s,x,y,dx,dy,dmg){this.s=s;this.x=x;this.y=y;this.dmg=dmg;this.life=1000;this.dead=false;let n=Math.hypot(dx,dy)||1;this.vx=dx/n*650;this.vy=dy/n*650;this.glow=s.add.circle(x,y,13,0x48d8c0,.2).setDepth(8);this.core=s.add.circle(x,y,5,0xc4fff0).setDepth(9)}update(dt){if(this.dead)return;this.x+=this.vx*dt/1000;this.y+=this.vy*dt/1000;this.life-=dt;this.glow.setPosition(this.x,this.y);this.core.setPosition(this.x,this.y);for(let e of this.s.enemies){if(!e.dead&&Phaser.Math.Distance.Between(this.x,this.y,e.sprite.x,e.sprite.y)<e.r+12){e.hit(this.dmg);this.destroy();return}}let b=this.s.boss;if(b&&!b.dead&&Phaser.Math.Distance.Between(this.x,this.y,b.sprite.x,b.sprite.y)<55){b.hit(this.dmg);this.destroy();return}if(this.life<=0||this.x<0||this.y<0||this.x>WW||this.y>WH)this.destroy()}destroy(){if(this.dead)return;this.dead=true;this.glow.destroy();this.core.destroy()}}
class Foe{
constructor(s,x,y,type){
this.s=s;this.type=type;this.dead=false;this.attacking=false;this.last=-1e9;this.shotAt=-1e9;
let z={normal:[95,118,13,72,950,330,22,0x985b54],fast:[58,190,9,62,680,245,17,0xb58b52],heavy:[190,82,23,92,1350,480,29,0x675b88],ranged:[72,105,12,420,1150,420,19,0x4b9eaa],hybrid:[135,145,17,125,900,320,24,0x9b6f9f]}[type];
[this.hp,this.speed,this.damage,this.range,this.cool,this.wind,this.r,this.color]=z;this.max=this.hp;
this.shadow=s.add.ellipse(x,y+15,this.r*2.2,14,0x000,.35).setDepth(3);
this.sprite=s.add.image(x,y,({normal:'foe-melee',fast:'foe-fast',heavy:'foe-heavy',ranged:'foe-ranged',hybrid:'foe-hybrid'})[type]).setScale(type==='heavy'?1.35:1.08).setDepth(5);this.sprite.setTint(this.color);
s.physics.add.existing(this.sprite);this.sprite.body.setCircle(Math.max(17,this.r*.72)).setCollideWorldBounds(true);if(s.obstacles)s.physics.add.collider(this.sprite,s.obstacles);if(s.obstacles)s.physics.add.collider(this.sprite,s.obstacles);
this.bg=s.add.rectangle(x,y-this.r-13,this.r*2.5,5,0x111719).setDepth(7);
this.bar=s.add.rectangle(x-this.r*1.25,y-this.r-13,this.r*2.5,5,0xc77b70).setOrigin(0,.5).setDepth(8);
this.warning=null;
if(type==='ranged'||type==='hybrid'){this.ring=s.add.circle(x,y,this.r+8,0x000,0).setStrokeStyle(2,type==='ranged'?0x79d5dc:0xd9a5e9,.55).setDepth(6)}
}
configureVariant(v,twin=false){
this.variant=v;this.max=this.hp=twin?610:([900,820,980,760][v]);
this.speed=[112,145,105,175][v];this.damageScale=twin?.78:1;
this.sprite.setTexture(['boss-warden','boss-hollow','boss-ashen','boss-veiled'][v]).setScale(2.35);
this.core.setFillStyle([0xdccaff,0x8cf2ed,0xffb17a,0xf0a0ec][v]);
this.label.setText(['THE WARDEN','THE HOLLOW KNIGHT','THE ASHEN REGENT','THE VEILED TWIN'][v]+' · '+['THE AWAKENING','THE UNBOUND','THE COLLAPSE'][0]);
this.bar.setFillStyle([0xb58af0,0x69c9d0,0xd58a55,0xc27be0][v]);
}
update(t){
let p=this.s.player;if(!p||p.dead)return;
let dx=p.bodySprite.x-this.sprite.x,dy=p.bodySprite.y-this.sprite.y,d=Math.hypot(dx,dy)||1;
this.shadow.setPosition(this.sprite.x,this.sprite.y+15);this.bg.setPosition(this.sprite.x,this.sprite.y-this.r-13);this.bar.setPosition(this.sprite.x-this.r*1.25,this.sprite.y-this.r-13);
if(this.ring)this.ring.setPosition(this.sprite.x,this.sprite.y);
if(this.type==='ranged'){
if(!this.attacking&&d<230)this.sprite.body.setVelocity(-dx/d*this.speed,-dy/d*this.speed);
else if(!this.attacking&&d>370)this.sprite.body.setVelocity(dx/d*this.speed,dy/d*this.speed);
else if(!this.attacking)this.sprite.body.setVelocity(0);
if(!this.attacking&&t-this.shotAt>1550&&d<610)this.fire(t,dx/d,dy/d);
}else if(this.type==='hybrid'&&d>260){
if(!this.attacking)this.sprite.body.setVelocity(dx/d*this.speed,dy/d*this.speed);
if(!this.attacking&&t-this.shotAt>1900&&d>170&&d<570)this.fire(t,dx/d,dy/d);
}else{
if(!this.attacking&&d>this.range)this.sprite.body.setVelocity(dx/d*this.speed,dy/d*this.speed);
else if(!this.attacking)this.sprite.body.setVelocity(0);
if(!this.attacking&&d<=this.range&&t-this.last>this.cool)this.begin(t);
}
if(this.type==='hybrid'&&d<=this.range&&!this.attacking&&t-this.last>this.cool)this.begin(t);
}
fire(t,dx,dy){
this.shotAt=t;GameAudio.play('light');this.sprite.body.setVelocity(0);
let p=this.s.player;if(!p)return;
let tx=p.bodySprite.x-this.sprite.x,ty=p.bodySprite.y-this.sprite.y,n=Math.hypot(tx,ty)||1;
this.s.hostileShots.push(new HostileBolt(this.s,this.sprite.x,this.sprite.y,tx/n,ty/n,this.type==='hybrid'?10:8,390));
this.s.burst(this.sprite.x,this.sprite.y,this.type==='hybrid'?0xd9a5e9:0x79d5dc);
}
begin(t){
this.attacking=true;this.last=t;GameAudio.play('swing');this.sprite.body.setVelocity(0);
this.warning=this.s.add.circle(this.sprite.x,this.sprite.y,this.range+20,0xff5b55,.08).setStrokeStyle(2,0xff8a70,.9).setDepth(4);
this.s.tweens.add({targets:this.warning,alpha:.5,duration:Math.max(100,this.wind/2),yoyo:true,repeat:1});
this.s.time.delayedCall(this.wind,()=>{if(this.dead)return;let p=this.s.player;if(p&&!p.dead&&Phaser.Math.Distance.Between(this.sprite.x,this.sprite.y,p.bodySprite.x,p.bodySprite.y)<this.range+28)p.hurt(this.damage);if(this.warning)this.warning.destroy();this.warning=null;this.attacking=false});
}
hit(d){if(this.dead)return;this.hp=Math.max(0,this.hp-d);this.bar.width=this.r*2.5*this.hp/this.max;this.sprite.setTint(0xffc0b0);GameAudio.play('hit');this.s.time.delayedCall(80,()=>{if(!this.dead&&this.sprite.active)this.sprite.setTint(this.color)});if(!this.hp)this.die()}
die(){if(this.dead)return;this.dead=true;this.sprite.body.setVelocity(0);if(this.warning)this.warning.destroy();this.s.burst(this.sprite.x,this.sprite.y,this.color);if(Math.random()<.34)this.s.spawnWeaponDrop(this.sprite.x,this.sprite.y);if(Math.random()<.32)this.s.spawnHealthDrop(this.sprite.x+Phaser.Math.Between(-18,18),this.sprite.y+Phaser.Math.Between(-18,18));if(Math.random()<.14)this.s.spawnFlaskDrop(this.sprite.x+Phaser.Math.Between(-24,24),this.sprite.y+Phaser.Math.Between(-24,24));this.s.tweens.add({targets:[this.sprite,this.shadow,this.bar,this.bg,this.ring].filter(Boolean),alpha:0,scale:.5,duration:260,onComplete:()=>[this.sprite,this.shadow,this.bar,this.bg,this.ring].filter(Boolean).forEach(o=>o.destroy())})}
}
class HostileBolt{
constructor(s,x,y,dx,dy,dmg,speed=390){this.s=s;this.x=x;this.y=y;this.dmg=dmg;this.life=2600;this.dead=false;this.vx=dx*speed;this.vy=dy*speed;this.glow=s.add.circle(x,y,15,0xe46c73,.18).setDepth(8);this.core=s.add.circle(x,y,6,0xffb4a4).setDepth(9)}
update(dt){if(this.dead)return;this.x+=this.vx*dt/1000;this.y+=this.vy*dt/1000;this.life-=dt;this.glow.setPosition(this.x,this.y);this.core.setPosition(this.x,this.y);let p=this.s.player;if(p&&!p.dead&&Phaser.Math.Distance.Between(this.x,this.y,p.bodySprite.x,p.bodySprite.y)<25)p.hurt(this.dmg);if(this.life<=0||this.x<40||this.y<40||this.x>WW-40||this.y>WH-40)this.destroy()}
destroy(){if(this.dead)return;this.dead=true;this.glow.destroy();this.core.destroy()}
}
class WeaponDrop{
constructor(s,x,y){this.s=s;this.x=x;this.y=y;this.dead=false;this.until=0;this.orb=s.add.circle(x,y,12,0x9df8c7).setStrokeStyle(3,0xe6fff4).setDepth(9);this.glow=s.add.circle(x,y,24,0x9df8c7,.12).setDepth(8);s.tweens.add({targets:this.orb,y:y-12,duration:420,yoyo:true,repeat:-1,ease:'Sine.easeInOut'})}
update(t){if(this.dead)return;let p=this.s.player;if(p&&Phaser.Math.Distance.Between(this.x,this.y,p.bodySprite.x,p.bodySprite.y)<34){p.empoweredUntil=t+6500;this.s.message.setText('ECHO CHARGE · WEAPON EMPOWERED');this.s.time.delayedCall(900,()=>{if(this.s.message.active)this.s.message.setText('')});this.s.burst(this.x,this.y,0x9df8c7);this.destroy()}}
destroy(){if(this.dead)return;this.dead=true;this.orb.destroy();this.glow.destroy()}
}
class HealthDrop{
constructor(s,x,y){this.s=s;this.x=x;this.y=y;this.dead=false;this.orb=s.add.circle(x,y,8,0xff8d86).setStrokeStyle(2,0xffd7cb).setDepth(9);this.glow=s.add.circle(x,y,19,0xff756e,.13).setDepth(8);s.tweens.add({targets:this.orb,y:y-9,duration:500,yoyo:true,repeat:-1,ease:'Sine.easeInOut'})}
update(t){if(this.dead)return;let p=this.s.player;if(p&&!p.dead&&p.hp<100&&Phaser.Math.Distance.Between(this.x,this.y,p.bodySprite.x,p.bodySprite.y)<34){p.hp=Math.min(p.maxHp,p.hp+10);this.s.message.setText('+10 VITALITY');this.s.time.delayedCall(650,()=>{if(this.s.message.active)this.s.message.setText('')});this.s.burst(this.x,this.y,0xffa39a);this.destroy()}}
destroy(){if(this.dead)return;this.dead=true;this.orb.destroy();this.glow.destroy()}
}
class FlaskDrop{constructor(s,x,y){this.s=s;this.x=x;this.y=y;this.dead=false;this.orb=s.add.circle(x,y,10,0x8de7bd).setStrokeStyle(2,0xe1fff0).setDepth(9);this.glow=s.add.circle(x,y,23,0x75d9ac,.15).setDepth(8);s.tweens.add({targets:this.orb,y:y-10,duration:460,yoyo:true,repeat:-1,ease:'Sine.easeInOut'})}update(){if(this.dead)return;let p=this.s.player;if(p&&p.flasks<p.maxFlasks&&Phaser.Math.Distance.Between(this.x,this.y,p.bodySprite.x,p.bodySprite.y)<36){p.flasks++;this.s.message.setText('VITALITY FLASK +1');this.s.burst(this.x,this.y,0x8de7bd);this.destroy()}}destroy(){if(this.dead)return;this.dead=true;this.orb.destroy();this.glow.destroy()}}
class Warden{
constructor(s,x,y){
this.s=s;this.hp=900;this.max=900;this.variant=0;this.dead=false;this.attacking=false;this.last=-1e9;this.phase=1;this.speed=112;this.attackSerial=0;this.warnings=new Set();
this.sprite=s.add.image(x,y,'boss-warden').setScale(2.35).setDepth(5);s.physics.add.existing(this.sprite);this.sprite.body.setCircle(34).setCollideWorldBounds(true);if(s.obstacles)s.physics.add.collider(this.sprite,s.obstacles);
this.shadow=s.add.ellipse(x,y+27,105,40,0,.45).setDepth(3);this.core=s.add.circle(x,y,13,0xdccaff).setDepth(6);
this.bg=s.add.rectangle(430,92,420,13,0x111719).setOrigin(0,.5).setScrollFactor(0).setDepth(1001);this.bar=s.add.rectangle(430,92,420,13,0xb58af0).setOrigin(0,.5).setScrollFactor(0).setDepth(1002);
this.label=s.add.text(640,66,'THE WARDEN · I: THE AWAKENING',{fontSize:12,color:'#d7c6f4',letterSpacing:3}).setOrigin(.5).setScrollFactor(0).setDepth(1002);
this.phaseText=s.add.text(640,118,'',{fontSize:11,color:'#c8a9dc',letterSpacing:3}).setOrigin(.5).setScrollFactor(0).setDepth(1002);
}
configureVariant(v,twin=false){
this.variant=v;
this.max=this.hp=twin?620:[900,820,980,760][v];
this.damageScale=twin?.78:1;
this.speed=[112,150,105,175][v];
this.sprite.setTint([0x493d67,0x315c67,0x76502f,0x653b72][v]);
this.core.setFillStyle([0xdccaff,0x8cf2ed,0xffb17a,0xf0a0ec][v]);
this.bar.setFillStyle([0xb58af0,0x69c9d0,0xd58a55,0xc27be0][v]);
this.label.setText(['THE WARDEN · THE AWAKENING','THE HOLLOW KNIGHT · THE HUNTER','THE ASHEN REGENT · THE PYRE','THE VEILED TWIN · THE ECHO'][v]);
}
update(t){
let p=this.s.player;if(!p||p.dead)return;
let next=this.hp<=this.max*.30?3:this.hp<=this.max*.65?2:1;
if(next!==this.phase)this.changePhase(next);
let dx=p.bodySprite.x-this.sprite.x,dy=p.bodySprite.y-this.sprite.y,d=Math.hypot(dx,dy)||1;
this.shadow.setPosition(this.sprite.x,this.sprite.y+27);this.core.setPosition(this.sprite.x,this.sprite.y);
if(!this.attacking){
if(d>(this.phase===1?135:110))this.sprite.body.setVelocity(dx/d*this.speed,dy/d*this.speed);
else this.sprite.body.setVelocity(0);
let cadence=[1450,1120,820][this.phase-1];
if(t-this.last>cadence&&d<690)this.begin(t,dx/d,dy/d,d);
}
}
changePhase(n){
this.phase=n;this.attacking=false;this.sprite.body.setVelocity(0);
this.speed=[112,158,205][n-1];
this.label.setText(['THE WARDEN · I: THE AWAKENING','THE WARDEN · II: THE UNBOUND','THE WARDEN · III: THE COLLAPSE'][n-1]);
this.phaseText.setText(['','THE STRUCTURE OPENS ITS EYE','THE HALLS BEGIN TO BREAK'][n-1]);
this.sprite.setTint([0xffffff,0x9edfe0,0xff9b9b][n-1]);this.core.setFillStyle([0xdccaff,0x8cf2ed,0xffb17a][n-1]);
this.s.cameras.main.shake(420,.009);this.s.cameras.main.flash(180,n===3?170:100,70,110);
this.s.time.delayedCall(1100,()=>{if(this.phaseText.active)this.phaseText.setText('')});
}
begin(t,dx,dy,d){
this.attacking=true;this.last=t;this.attackSerial++;this.sprite.body.setVelocity(0);
if(this.variant===1){
let p=this.s.player,tx=p.bodySprite.x,ty=p.bodySprite.y;
this.telegraph(this.sprite.x+dx*115,this.sprite.y+dy*115,78,0x63d9e2,430,()=>{this.sprite.x=Phaser.Math.Clamp(tx-dx*125,100,WW-100);this.sprite.y=Phaser.Math.Clamp(ty-dy*125,100,WH-100);this.sprite.body.reset(this.sprite.x,this.sprite.y);if(Phaser.Math.Distance.Between(this.sprite.x,this.sprite.y,tx,ty)<145)p.hurt(26*(this.damageScale||1));this.s.cameras.main.shake(180,.012);this.finish()});return;
}
if(this.variant===2){
let p=this.s.player,tx=p.bodySprite.x,ty=p.bodySprite.y;
for(let i=0;i<3;i++){let ox=(i-1)*115;this.telegraph(tx+ox,ty,66,0xf0a06a,560+i*140,()=>{let q=this.s.player;if(q&&!q.dead&&Phaser.Math.Distance.Between(tx+ox,ty,q.bodySprite.x,q.bodySprite.y)<78)q.hurt(19*(this.damageScale||1));this.s.cameras.main.shake(120,.007);if(i===2)this.finish()})}return;
}
if(this.variant===3){
for(let i=0;i<2;i++){let a=Math.atan2(dy,dx)+(i?-.32:.32);this.s.time.delayedCall(i*230,()=>{if(!this.dead)this.s.hostileShots.push(new HostileBolt(this.s,this.sprite.x,this.sprite.y,Math.cos(a),Math.sin(a),12,540))})}
this.telegraph(this.sprite.x,this.sprite.y,210,0xd78be8,540,()=>{let q=this.s.player;if(q&&!q.dead&&Phaser.Math.Distance.Between(this.sprite.x,this.sprite.y,q.bodySprite.x,q.bodySprite.y)<220)q.hurt(25*(this.damageScale||1));this.finish()});return;
}
if(this.phase===1){
this.telegraph(this.sprite.x,this.sprite.y,175,0xd05c91,620,()=>{let p=this.s.player;if(p&&!p.dead&&Phaser.Math.Distance.Between(this.sprite.x,this.sprite.y,p.bodySprite.x,p.bodySprite.y)<190)p.hurt(30*(this.damageScale||1));this.s.cameras.main.shake(220,.009);this.finish()});
}else if(this.phase===2){
let p=this.s.player;let count=3;
for(let i=0;i<count;i++){let a=Math.atan2(dy,dx)+(i-1)*.22;this.s.time.delayedCall(i*180,()=>{if(this.dead)return;this.s.hostileShots.push(new HostileBolt(this.s,this.sprite.x,this.sprite.y,Math.cos(a),Math.sin(a),11,490))})}
this.telegraph(this.sprite.x+dx*90,this.sprite.y+dy*90,100,0x58cbd1,460,()=>{let p=this.s.player;if(p&&!p.dead&&Phaser.Math.Distance.Between(this.sprite.x,this.sprite.y,p.bodySprite.x,p.bodySprite.y)<125)p.hurt(24*(this.damageScale||1));this.finish()});
}else{
let p=this.s.player;let tx=p.bodySprite.x,ty=p.bodySprite.y;
this.telegraph(tx,ty,145,0xf07886,520,()=>{let q=this.s.player;if(q&&!q.dead&&Phaser.Math.Distance.Between(tx,ty,q.bodySprite.x,q.bodySprite.y)<155)q.hurt(28*(this.damageScale||1));this.s.cameras.main.shake(250,.012);
for(let i=0;i<8;i++){let a=Math.PI*2*i/8;this.s.hostileShots.push(new HostileBolt(this.s,this.sprite.x,this.sprite.y,Math.cos(a),Math.sin(a),13,430))}
this.finish()});
}
}
telegraph(x,y,r,color,delay,fn){
const marker=this.s.add.circle(x,y,r,color,.10).setStrokeStyle(2,color,.78).setDepth(4);
this.warnings.add(marker);
this.s.tweens.add({targets:marker,alpha:.36,scale:1.06,duration:Math.max(120,delay/2),yoyo:true,repeat:1});
this.s.time.delayedCall(delay,()=>{this.warnings.delete(marker);if(marker.active)marker.destroy();if(this.dead)return;fn()});
}
finish(){this.attacking=false}
hit(d){
if(this.dead)return;this.hp=Math.max(0,this.hp-d);this.bar.width=420*this.hp/this.max;
this.sprite.setTint(0xffb9ee);GameAudio.play('hit');this.s.time.delayedCall(100,()=>{if(!this.dead&&this.sprite.active)this.sprite.clearTint()});
if(!this.hp)this.die()
}
die(){if(this.dead)return;this.dead=true;this.attacking=false;this.sprite.body.setVelocity(0);for(const marker of this.warnings){if(marker&&marker.active)marker.destroy()}this.warnings.clear();if(this.warning&&this.warning.active)this.warning.destroy();const ui=[this.bg,this.bar,this.label,this.phaseText].filter(Boolean);this.s.tweens.add({targets:[this.sprite,this.core,this.shadow],alpha:0,scale:1.8,duration:700,onComplete:()=>{[this.sprite,this.core,this.shadow,...ui].forEach(o=>{if(o&&o.active)o.destroy()});this.s.onBossUnitDefeated(this)}})}
}
new Phaser.Game({type:Phaser.AUTO,parent:'game-container',width:W,height:H,backgroundColor:'#10191d',input:{gamepad:true},physics:{default:'arcade',arcade:{debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[Menu,Hub,Settings,Arena]});
