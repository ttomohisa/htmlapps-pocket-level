const test = require('node:test');
const assert = require('node:assert/strict');
const {createHarness} = require('./helpers/app-harness.cjs');

const reading = h => h.text('mainReading');
const status = h => h.text('stageStatusText');
const click = (h,id) => h.nodes.get(id).click();
const sensorControls = ['zeroButton','holdButton','quickPrecisionButton','precisionButton','autoCaptureButton','calibrateButton'];
function flat(h,n=12){for(let i=0;i<n;i++){h.advance(40);h.motion(0,0,1);}}
test('silence expires precisely at 1200 ms, clears the live reading, and accepts fresh data',()=>{
  const h=createHarness();flat(h);assert.equal(status(h),'Level');assert.equal(reading(h),'0.0');
  h.advance(1199);assert.equal(reading(h),'0.0');
  h.motion(0,0,0);h.orientation(null,0);h.advance(1);
  assert.equal(reading(h),'—');assert.equal(h.text('slopeDisplay'),'—%');
  assert.equal(h.text('xReading'),'—°');
  assert.equal(status(h),'No live motion data');
  assert.equal(h.nodes.get('sensorStage').classList.contains('is-level'),false);
  assert.equal(h.nodes.get('bubbleTravel').hidden,true);
  assert.equal(h.nodes.get('startOverlay').classList.contains('hidden'),true);
  for(const id of sensorControls)assert.equal(h.nodes.get(id).disabled,true,id);
  h.motion(1,0,Math.sqrt(3));assert.equal(reading(h),'30.0');
  assert.equal(status(h),'Measuring');assert.equal(h.state.samples.length,1);
  assert.equal(h.nodes.get('zeroButton').disabled,false);
  assert.equal(h.permissionCalls(),0);
});
test('intentional Hold keeps its value after interruption; Resume exposes the updated availability',()=>{
  const h=createHarness({language:'ja'});flat(h);click(h,'holdButton');h.advance(1200);
  assert.equal(reading(h),'0.0');assert.equal(status(h),'固定中（センサーの更新なし）');
  assert.equal(h.nodes.get('holdButton').disabled,false);
  assert.equal(h.nodes.get('zeroButton').disabled,true);
  assert.equal(h.nodes.get('sensorStage').classList.contains('is-level'),false);
  click(h,'holdButton');assert.equal(reading(h),'—');assert.equal(status(h),'センサーの更新なし');
  assert.equal(h.nodes.get('holdButton').disabled,true);h.orientation(30,0);assert.equal(reading(h),'30.0');
});
test('Hold survives a different fresh posture and resumes only on explicit action',()=>{
  const h=createHarness();flat(h);click(h,'holdButton');h.advance(1200);
  h.motion(0,0,-1);assert.equal(reading(h),'0.0');assert.equal(status(h),'Reading held');
  click(h,'holdButton');assert.equal(reading(h),'—');assert.equal(status(h),'Keep the screen facing up');
});
test('silence cancels both kinds of pending capture and cannot complete on late data',()=>{
  for(const [button,slot] of [['quickPrecisionButton','precision'],['autoCaptureButton','autoCapture']]){
    const h=createHarness();flat(h);click(h,button);assert.ok(h.state[slot]);h.advance(1200);
    assert.equal(h.state[slot],null);assert.equal(h.state.locked,false);
    assert.equal(h.nodes.get('cancelCaptureButton').hidden,true);
    flat(h,80);assert.equal(h.state.locked,false);assert.equal(reading(h),'0.0');
  }
});
test('interruption during second calibration position cancels results without replacing saved calibration/zero',async()=>{
  const prefs={calibration:{biasX:.25,biasY:-.5,updatedAt:'2026-12-01'},zero:{flatX:2,flatY:3,edge:0}};
  const h=createHarness({stored:prefs});flat(h);click(h,'calibrateButton');
  click(h,'captureCal1');flat(h,30);await Promise.resolve();assert.ok(h.state.calFirst);
  click(h,'captureCal2');flat(h,6);h.advance(1200);await Promise.resolve();
  assert.equal(h.state.calFirst,null);assert.equal(h.state.calibrationCapture,null);
  assert.equal(h.nodes.get('captureCal1').disabled,true);
  assert.equal(h.nodes.get('captureCal2').disabled,true);
  assert.equal(h.text('calSignalStatus'),'No live motion data');
  flat(h,45);await Promise.resolve();assert.deepEqual(h.stored().calibration,prefs.calibration);assert.deepEqual(h.stored().zero,prefs.zero);
  assert.equal(h.nodes.get('captureCal1').disabled,false);assert.equal(h.nodes.get('captureCal2').disabled,true);
  assert.equal(h.text('cal1Reading'),'');
});
test('visibility and bfcache invalidate immediately and reject queued pre-resume events',()=>{
  const h=createHarness();flat(h);const old=h.state.lastSensorAt;
  h.document.visibilityState='hidden';h.document.dispatch('visibilitychange');assert.equal(reading(h),'—');
  h.motion(1,0,10);assert.equal(reading(h),'—');
  h.advance(3);h.document.visibilityState='visible';h.document.dispatch('visibilitychange');
  h.dispatch('devicemotion',{timeStamp:old,accelerationIncludingGravity:{x:0,y:0,z:1}});assert.equal(reading(h),'—');
  h.motion(1,0,Math.sqrt(3));assert.equal(reading(h),'30.0');
  h.dispatch('pagehide',{});assert.equal(reading(h),'—');
  h.motion(0,0,1);assert.equal(reading(h),'—');
  h.dispatch('pageshow',{persisted:true});h.motion(0,0,1);assert.equal(reading(h),'0.0');
});
test('a queued event timestamped outside the freshness window cannot restore a reading',()=>{
  const h=createHarness();flat(h);const stamp=h.state.lastSensorAt;
  h.advance(1201);h.dispatch('devicemotion',{timeStamp:stamp,accelerationIncludingGravity:{x:0,y:0,z:1}});assert.equal(reading(h),'—');
  assert.equal(status(h),'No live motion data');
});


test('fresh traffic extends a pending watchdog and stale time alone never triggers vibration',()=>{
  const buzz=[];const h=createHarness({platform:{vibrate:ms=>buzz.push(ms)}});
  flat(h);assert.deepEqual(buzz,[35]);
  h.advance(1100);h.motion(0,0,1);h.advance(100);assert.equal(reading(h),'0.0');
  assert.deepEqual(buzz,[35]);
  h.advance(1100);assert.equal(reading(h),'—');assert.deepEqual(buzz,[35]);
  h.motion(0,0,1);assert.deepEqual(buzz,[35]);
  flat(h);assert.deepEqual(buzz,[35,35]);
});
test('stale release of a pending Wake Lock cannot release a newer foreground lock',async()=>{
  const pending=[];const h=createHarness({platform:{wakeLock:{request:()=>new Promise(resolve=>pending.push(resolve))}}});
  const lock=()=>({releases:0,release(){this.releases++;return Promise.resolve()},addEventListener(){}});
  h.motion(0,0,1);assert.equal(pending.length,1);
  h.advance(1200);h.motion(0,0,1);assert.equal(pending.length,2);
  const old=lock(),current=lock();pending[1](current);pending[0](old);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.state.wakeLock,current);assert.equal(old.releases,1);assert.equal(current.releases,0);
  h.dispatch('pagehide',{});assert.equal(h.state.wakeLock,null);assert.equal(current.releases,1);
});
