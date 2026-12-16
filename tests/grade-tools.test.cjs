const test = require('node:test');
const assert = require('node:assert/strict');
const {createHarness} = require('./helpers/app-harness.cjs');
const read = (h,id)=>h.text(id);
const hidden = (h,id)=>h.nodes.get(id).hidden;
const prefs = (over={})=>({grade:{axis:'x',unit:'slope',target:2,span:800,...over}});
const set = (h,id,v) => {h.nodes.get(id).value=v};
const use = (h,id) => h.nodes.get(id).click();
const axis = (h,x,y=0) => {
 const gx = Math.sin(x*Math.PI/180), gy = Math.sin(y*Math.PI/180);
 h.state.filteredGravity=null;h.motion(gx,gy,Math.sqrt(Math.max(0,1-gx*gx-gy*gy)));
};
const angle = slope=>Math.atan(slope/100)*180/Math.PI;
test('optional axis output is hidden until configured and before any sensor data',()=>{
 const h=createHarness();axis(h,6);assert.equal(hidden(h,'gradeResults'),true);
 const waiting=createHarness({stored:prefs()});assert.equal(hidden(waiting,'gradeResults'),true);
});
test('2% on an 800 mm horizontal run yields about 16 mm, without replacing the primary reading',()=>{
 const h=createHarness({stored:prefs()});axis(h,angle(2),10);
 assert.equal(hidden(h,'gradeResults'),false);
 assert.equal(read(h,'gradeAxisLabel'),'X axis · from level');
 assert.equal(read(h,'gradeActual'),'+2.00%');
 assert.equal(read(h,'gradeGoal'),'+2.00%');
 assert.equal(read(h,'gradeDelta'),'0.00 pp');
 assert.equal(read(h,'gradeRise'),'≈ 16 mm');
 assert.equal(read(h,'gradeSpanLabel'),'over 800 mm');
 assert.equal(read(h,'mainReading'),'10.1');
 assert.equal(h.nodes.get('sensorStage').classList.contains('is-level'),false);
 assert.equal(hidden(h,'gradeMatch'),false);
});
test('signed degree target, real error, target tolerance and rise share the calibrated selected axis',()=>{
 const h=createHarness({stored:{...prefs({axis:'y',unit:'angle',target:-2,span:1000}),calibration:{biasX:0,biasY:1}}});
 axis(h,4,-1.5);
 assert.equal(read(h,'gradeAxisLabel'),'Y axis · from level');
 assert.equal(read(h,'gradeActual'),'−2.50°');
 assert.equal(read(h,'gradeGoal'),'−2.00°');
 assert.equal(read(h,'gradeDelta'),'−0.50°');
 assert.equal(read(h,'gradeRise'),'≈ 44 mm');
 assert.equal(hidden(h,'gradeMatch'),true);
});
test('goal and measured rise are absolute while Set zero remains a separate physical reference',()=>{
 const h=createHarness({stored:prefs()});axis(h,angle(2));use(h,'zeroButton');
 assert.equal(read(h,'mainReading'),'0.0');assert.equal(read(h,'gradeActual'),'+2.00%');assert.equal(read(h,'gradeRise'),'≈ 16 mm');
 assert.equal(read(h,'referenceLabel'),'Relative to saved angle');
 use(h,'edgeModeButton');assert.equal(hidden(h,'gradeResults'),true);
 use(h,'flatModeButton');assert.equal(read(h,'gradeRise'),'≈ 16 mm');
});
test('live interruption and invalid posture remove estimates; a valid held estimate is labeled and retained',()=>{
 const h=createHarness({stored:prefs()});axis(h,angle(2));h.advance(1200);
 assert.equal(read(h,'gradeActual'),'—');assert.equal(read(h,'gradeRise'),'—');
 axis(h,angle(2));use(h,'holdButton');h.advance(1200);
 assert.equal(read(h,'gradeAxisLabel'),'X axis · from level · Held');
 assert.equal(read(h,'gradeActual'),'+2.00%');assert.equal(read(h,'gradeRise'),'≈ 16 mm');
 assert.equal(hidden(h,'gradeMatch'),true);
 use(h,'holdButton');assert.equal(read(h,'gradeActual'),'—');assert.equal(read(h,'gradeRise'),'—');
 h.motion(0,0,-1);assert.equal(read(h,'gradeRise'),'—');assert.equal(read(h,'gradeDelta'),'—');
 axis(h,60,44.99);assert.equal(read(h,'gradeActual'),'—');assert.equal(read(h,'gradeRise'),'—');
 axis(h,89.5);assert.equal(read(h,'gradeRise'),'—');
});
test('width-only configuration is useful, and absent/non-finite settings are never inferred',()=>{
 const h=createHarness({stored:prefs({target:null})});axis(h,angle(-2));
 assert.equal(hidden(h,'gradeGoalGroup'),true);
 assert.equal(read(h,'gradeRise'),'≈ 16 mm');assert.equal(read(h,'gradeActual'),'−2.00%');
 const bad=createHarness({stored:prefs({target:'Infinity',span:-1})});axis(bad,2);
 assert.equal(hidden(bad,'gradeResults'),true);
});
test('apply validates signed numbers and horizontal width, preserves prior values on rejection, then clears blanks',()=>{
 const h=createHarness({stored:prefs(),language:'ja'});use(h,'settingsButton');
 set(h,'gradeAxis','y');set(h,'gradeUnit','angle');set(h,'gradeTarget','−２．５');set(h,'gradeSpan','１２５０');
 h.nodes.get('gradeForm').dispatch('submit',{preventDefault(){}});
 assert.deepEqual(h.stored().grade,{axis:'y',unit:'angle',target:-2.5,span:1250});
 set(h,'gradeTarget','90');set(h,'gradeSpan','0');h.nodes.get('gradeForm').dispatch('submit',{preventDefault(){}});
 assert.deepEqual(h.stored().grade,{axis:'y',unit:'angle',target:-2.5,span:1250});
 assert.match(read(h,'gradeInputStatus'),/89/);
 set(h,'gradeTarget','');set(h,'gradeSpan','');h.nodes.get('gradeForm').dispatch('submit',{preventDefault(){}});
 assert.deepEqual(h.stored().grade,{axis:'y',unit:'angle',target:null,span:null});
 axis(h,0,2);assert.equal(hidden(h,'gradeResults'),true);
});


test('the degree target edge is inclusive and changing axis while held clears the old hold only',()=>{
 const h=createHarness({stored:prefs({unit:'angle',target:89})});axis(h,2);use(h,'zeroButton');use(h,'holdButton');
 assert.equal(h.state.locked,true);
 use(h,'settingsButton');set(h,'gradeAxis','y');
 h.nodes.get('gradeForm').dispatch('submit',{preventDefault(){}});
 assert.equal(h.state.locked,false);
 assert.equal(h.stored().grade.target,89);
 assert.equal(Math.round(h.stored().zero.flatX),2);
 assert.equal(read(h,'gradeGoal'),'+89.00°');
});
test('horizontal distance alone uses an estimate from the held average rather than a later moved phone',()=>{
 const h=createHarness({stored:prefs({target:null})});
 axis(h,angle(2));use(h,'quickPrecisionButton');
 for(let i=0;i<24;i++){h.advance(100);axis(h,angle(2));}
 assert.equal(h.state.locked,true);assert.equal(read(h,'gradeRise'),'≈ 16 mm');
 axis(h,30);h.advance(1200);assert.equal(read(h,'gradeRise'),'≈ 16 mm');
 assert.equal(read(h,'gradeAxisLabel'),'X axis · from level · Held');
});
