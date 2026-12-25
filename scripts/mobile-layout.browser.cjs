'use strict';
// Native Chromium. Motion events and both permission APIs are synthetic.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const phoneLayout = (w,h) => w <= 760 || (w <= 1024 && h <= 520 && w >= h);
const version = JSON.parse(fs.readFileSync('app.config.json', 'utf8')).version;
const license = fs.readFileSync('LICENSE','utf8').replace(/\r\n/g,'\n').trim();
const evidence = path.resolve('test-results/mobile-layout');
async function bounds(locator, width, height, label, vertical = true) {
  const r = await locator.boundingBox();
  assert.ok(r && r.x >= -1 && r.x + r.width <= width + 1 && (!vertical || (r.y >= -1 && r.y + r.height <= height + 1)), label + ': controls fit viewport');
}
async function controls(page, width, height, label) {
  const isPhone = phoneLayout(width,height);
  const start = page.locator('#startButton');
  const dock = page.locator('.control-dock');
  if (isPhone) {
    await bounds(start,width,height,label + ': initial Start');
    const btn = await start.boundingBox();
    assert.ok(btn.y + btn.height <= (await dock.boundingBox()).y + 1,label + ': Start clear of dock');
  }
  assert.equal(await page.locator('.control-dock button').count(), 4, label + ': desktop controls remain in the DOM');
  assert.equal(await page.locator('.control-dock button:visible').count(), isPhone ? 3 : 4, label + ': primary dock actions');
  assert.equal(await page.locator('#mobileSettingsButton').isVisible(), isPhone, label + ': header Settings breakpoint');
  assert.equal(await page.locator('#zeroButton').isDisabled(), true);
  assert.equal(await page.locator('#holdButton').isDisabled(), true);
  await page.locator('#edgeModeButton').click();
  assert.equal(await page.locator('#edgeModeButton').getAttribute('aria-selected'), 'true');
  await page.locator('#flatModeButton').click();
  const settings = page.locator(isPhone ? '#mobileSettingsButton' : '#settingsButton');
  if (isPhone) await bounds(settings, width, height, label);
  await settings.click();
  assert.equal(await page.locator('#settingsDialog').isVisible(), true);
  const panel = page.locator('#settingsDialog .dialog-body');
  assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth+1), label + ': settings width');
  await panel.evaluate(el => { el.scrollTop = el.scrollHeight; });
  const last = await page.locator('#resetZeroButton').boundingBox();
  const modal = await page.locator('#settingsDialog').boundingBox();
  assert.ok(last.y + last.height <= modal.y + modal.height + 1,label + ': final Settings button reachable');
  await page.keyboard.press('Escape');
  if (isPhone) await bounds(dock, width, height, label);
}

async function bubbles(page, label) {
  if(await page.locator('#startButton').isVisible())await page.locator('#startButton').click();
  for (const [id, vector] of [['flat',[.5,.5,Math.SQRT1_2]], ['edge',[.5,Math.sqrt(.75),0]]]) {
    await page.locator('#'+id+'ModeButton').click();
    const result = await page.evaluate(async ({id, vector:[x,y,z]}) => {
      for(let i=0;i<90;i++) dispatchEvent(Object.assign(new Event('devicemotion'), {accelerationIncludingGravity:{x,y,z}}));
      // Chromium can retain the composited track from the previous mode briefly.
      // Wait only for that known paint window; assert committed DOM geometry below.
      await new Promise(resolve=>setTimeout(resolve,120));
      const box = document.querySelector(id==='flat'?'.bullseye':'.edge-vial').getBoundingClientRect();
      const bubble = document.querySelector(id==='flat'?'.bubble':'.edge-bubble').getBoundingClientRect();
      const dx = bubble.x + bubble.width/2 - box.x - box.width/2;
      const dy = bubble.y + bubble.height/2 - box.y - box.height/2;
      return { reading: document.querySelector('#mainReading').textContent, dx, dy,
        remaining: box.width/2 - bubble.width/2 - Math.hypot(dx,dy), width:bubble.width };
    }, {id,vector});
    assert.equal(result.reading, id==='flat'?'45.0':'30.0',label + ': angle');
    assert.ok(result.width>0 && result.dx>0 && result.remaining>=0, label+': bubble stays in gauge '+JSON.stringify(result));
    if (id==='flat') {
      assert.ok(Math.abs(result.dy-result.dx)<1, label + ': diagonal direction '+JSON.stringify(result));
      const fits = await page.evaluate(() => {
        for(let i=0;i<90;i++) dispatchEvent(Object.assign(new Event('devicemotion'), {accelerationIncludingGravity:{x:.5,y:0,z:Math.sqrt(.75)}}));
        return document.documentElement.scrollWidth <= innerWidth;
      });
      assert.ok(fits, label + ': moving the bubble to the right does not widen the page');
    }
  }
}
async function gradeAndFreshness(page, label, language, width, height) {
  const el = id => page.locator('#'+id);
  const txt = id => el(id).textContent();
  const click = id => el(id).click();
  const source = async (slope,axis='x') => page.evaluate(({slope,axis}) => {
    if(slope === null) { for(let i=0;i<95;i++) dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{x:0,y:0,z:-1}}));return; }
    const a = Math.atan(slope/100),v=Math.sin(a),z=Math.cos(a);
    for(let i=0;i<95;i++) dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{x:axis==='x'?v:0,y:axis==='y'?v:0,z}}));
  }, {slope,axis});
  const ready = async () => el('zeroButton').and(page.locator(':enabled')).waitFor();
  await click(await el('mobileSettingsButton').isVisible() ? 'mobileSettingsButton' : 'settingsButton');
  await page.locator('#gradeSettings > summary').press('Enter');
  await el('gradeTarget').fill(language==='ja'?'２':'2');
  await el('gradeSpan').fill('0');await el('gradeSpan').press('Enter');
  assert.equal(await el('gradeSpan').getAttribute('aria-invalid'),'true',label+': rejects non-positive distance');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'gradeSpan');
  await el('gradeSpan').fill('800');await el('gradeSpan').press('Enter');
  assert.equal(await el('gradeSpan').getAttribute('aria-invalid'),'false');
  assert.match(await txt('gradeInputStatus'),language==='ja'?/反映しました/:/applied/i);
  await page.keyboard.press('Escape');
  await click('startButton');
  await source(2);await ready();
  assert.equal(await txt('mainReading'),'1.1');
  assert.equal(await txt('gradeActual'),'+2.00%');
  assert.equal(await txt('gradeGoal'),'+2.00%');
  assert.equal(await txt('gradeDelta'),'0.00 pp');
  assert.match(await txt('gradeRise'),/16 mm$/);
  assert.ok(await el('gradeMatch').isVisible());
  await bounds(el('gradeResults'),width,height,label+' optional result',false);

  await click('zeroButton');assert.equal(await txt('mainReading'),'0.0');assert.match(await txt('gradeRise'),/16 mm$/);
  await el('zeroButton').and(page.locator(':disabled')).waitFor({timeout:3500});
  assert.equal(await txt('mainReading'),'—');
  assert.equal(await txt('gradeRise'),'—');
  assert.equal(await txt('gradeActual'),'—');
  assert.equal(await el('autoCaptureButton').isDisabled(),true);
  assert.match(await txt('stageStatusText'),language==='ja'?/更新なし/:/No live motion data/);

  await source(2);await ready();
  await click('holdButton');
  await source(-4);
  await el('zeroButton').and(page.locator(':disabled')).waitFor({timeout:3500});
  assert.equal(await txt('mainReading'),'0.0',label+': Hold survives movement and silence');
  assert.equal(await txt('gradeActual'),'+2.00%');
  assert.match(await txt('gradeRise'),/16 mm$/);
  assert.match(await txt('gradeAxisLabel'),language==='ja'?/固定/:/Held/);
  assert.equal(await el('gradeMatch').isVisible(),false);
  await click('holdButton');assert.equal(await txt('mainReading'),'—');
  await source(null);assert.equal(await txt('gradeRise'),'—');
  await source(2);await ready();
  await click('edgeModeButton');assert.equal(await el('gradeResults').isVisible(),false);
}

async function main() {
  fs.mkdirSync(evidence, {recursive:true});
  const browser = await chromium.launch();
  try {
    const cases = [];
    for (const language of ['ja','en']) for (const [width,height] of [[1360,900],[844,390],[667,375],[761,568],[760,568],[561,568],[560,568],[320,568],[360,640],[390,844],[393,252]]) cases.push({file:'dist/index.html',language,width,height});
    cases.push({file:'dist/index.self-extract.html',language:'en',width:360,height:640});
    cases.push({file:'pocket-level.html',language:'ja',width:1360,height:900});
    for (const {file,language,width,height} of cases) {
      const context = await browser.newContext({viewport:{width,height},locale:language,reducedMotion:'reduce',offline:true});
      const page = await context.newPage(), errors = [], requests = [];
      const label = `${file} ${language} ${width}x${height}`;
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
      try {
        await page.addInitScript(() => {
          for (const k of ['DeviceMotionEvent','DeviceOrientationEvent']) {
            Object.defineProperty(window,k,{value:class { static requestPermission(){ return Promise.resolve('granted'); } }});
          }
        });
        await page.goto(pathToFileURL(path.resolve(file)).href);
        await page.locator('#helpButton').waitFor();
        if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#languageButton').click();
        const headerState = async () => page.evaluate(() => {
          const title = document.querySelector('.brand-title');
          const headline = document.querySelector('.page-intro p');
          const image = document.querySelector('.brand-mark img');
          const header = document.querySelector('.header-inner');
          return {
            titleSize: getComputedStyle(title).fontSize,
            headlineSize: getComputedStyle(headline).fontSize,
            headerHeight: header.getBoundingClientRect().height,
            titleWidth: title.getBoundingClientRect().width,
            iconReady: image?.complete && image.naturalWidth > 0 && image.naturalHeight > 0,
            iconSrc: image?.getAttribute('src'),
            faviconHref: document.querySelector('link[rel="icon"]')?.getAttribute('href')
          };
        });
        const firstHeader = await headerState();
        assert.equal(firstHeader.iconReady, true, label + ': favicon image is decoded in header');
        assert.equal(firstHeader.iconSrc, firstHeader.faviconHref, label + ': header uses favicon art');
        if (width <= 600) {
          assert.ok(await page.locator('.brand-title').evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': Pocket Level title is not truncated');
        }
        await page.locator('#languageButton').click();
        const otherHeader = await headerState();
        assert.equal(otherHeader.titleSize, firstHeader.titleSize, label + ': header title font is language-independent');
        assert.equal(otherHeader.headlineSize, firstHeader.headlineSize, label + ': intro font is language-independent');
        assert.ok(Math.abs(otherHeader.headerHeight-firstHeader.headerHeight) <= 1, label + ': header height does not jump on language switch');
        assert.ok(Math.abs(otherHeader.titleWidth-firstHeader.titleWidth) <= 1, label + ': Pocket Level title width does not jump');
        await page.locator('#languageButton').click();
        assert.equal(await page.locator('header .version-badge, #pageTitle').count(),0,label + ': no header version or hero');
        assert.equal(await page.locator('#footerVersion').textContent(),'v'+version,label + ': footer version');
        assert.equal(await page.locator('footer a').getAttribute('href'),'https://github.com/ttomohisa/htmlapps-pocket-level');
        const iconMatches = await page.evaluate(() => {
          const icon = document.querySelector('.brand-mark img');
          const favicon = document.querySelector('link[rel="icon"]');
          return Boolean(icon && favicon && icon.src === favicon.href && icon.complete && icon.naturalWidth > 0);
        });
        assert.ok(iconMatches, label + ': header icon renders the exact favicon');
        const titleMetrics = () => page.evaluate(() => {
          const title = document.querySelector('.brand-name');
          const lead = document.querySelector('.page-intro p');
          const rect = el => el.getBoundingClientRect();
          return {
            brandFontSize: getComputedStyle(title).fontSize,
            brandFontFamily: getComputedStyle(title).fontFamily,
            brandHeight: rect(title).height,
            pageFontSize: getComputedStyle(lead).fontSize,
            pageHeight: rect(lead).height,
            pageVisible: rect(lead).height > 0,
            titleFits: document.querySelector('.brand-title').scrollWidth <= document.querySelector('.brand-title').clientWidth + 1
          };
        });
        const beforeTitle = await titleMetrics();
        assert.ok(beforeTitle.titleFits, label + ': Pocket Level title is not clipped');
        await page.locator('#languageButton').click();
        const afterTitle = await titleMetrics();
        assert.equal(afterTitle.brandFontSize, beforeTitle.brandFontSize, label + ': brand title font size is language-independent');
        assert.equal(afterTitle.brandFontFamily, beforeTitle.brandFontFamily, label + ': brand title font family is language-independent');
        assert.equal(afterTitle.brandHeight, beforeTitle.brandHeight, label + ': brand title height is language-independent');
        assert.equal(afterTitle.pageFontSize, beforeTitle.pageFontSize, label + ': intro font size is language-independent');
        if (beforeTitle.pageVisible) {
          assert.ok(Math.abs(afterTitle.pageHeight - beforeTitle.pageHeight) <= 1, label + ': intro remains the same number of lines');
        }
        assert.ok(afterTitle.titleFits, label + ': Pocket Level title fits after changing language');
        await page.locator('#languageButton').click();

        const badge = page.locator('[data-i18n="localOnly"]');
        assert.equal((await badge.textContent()).trim(), language === 'ja' ? '完全ローカル処理' : 'Fully local processing', label + ': privacy text');
        const visible = !phoneLayout(width,height) && !(height <= 520 && width >= height);
        assert.equal(await badge.isVisible(), visible, label + ': preserve existing badge visibility');
        if (visible) await bounds(badge, width, height, label, false);
        assert.equal(await page.locator('body > footer').isVisible(), page.viewportSize().width > 820, label + ': informational footer');
        await controls(page, width, height, label);
        for (const w of [761,760,width]) {
          await page.setViewportSize({width:w,height});
          assert.equal(await page.locator('body > footer').isVisible(), page.viewportSize().width > 820, label + ': footer resize');
        }
        await page.evaluate(() => scrollTo(0,0));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': page width');
        if (phoneLayout(width,height)) await bounds(page.locator('.control-dock'),width,height,label);
        if (file === 'dist/index.html' && [1360,320].includes(width)) await page.screenshot({path:path.join(evidence,`${language}-${width}.png`)});
        await page.locator('#helpButton').click();
        const body = page.locator('#helpDialog .dialog-body');
        const expected = await page.locator('#buildManifest').evaluate(el => new Date(JSON.parse(el.textContent).generatedAt).toISOString().slice(0,16).replace('T',' ')+' UTC');
        assert.equal(await page.locator('#buildVersion').textContent(),version);
        assert.equal(await page.locator('#builtAt').textContent(),expected);
        const summary = page.locator('#helpDialog .build-details > summary');
        await summary.focus();
        await summary.press('Enter');
        assert.equal(await page.locator('#helpDialog').isVisible(),true,label + ': keyboard disclosure keeps Help open');
        assert.equal(await page.locator('#helpDialog .build-details').getAttribute('open'),'');
        const licenseSummary = page.locator('#helpDialog .license-details > summary');
        await licenseSummary.focus();
        await licenseSummary.press('Space');
        assert.equal(await page.locator('#appLicenseText').isVisible(),true);
        assert.equal((await page.locator('#appLicenseText').textContent()).trim(),license);
        await licenseSummary.press('Enter');
        await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
        const end = await licenseSummary.evaluate(el => {el.scrollIntoView({block:'end'});
          const r=el.getBoundingClientRect(); let top=0,bottom=innerHeight;
          for(let p=el.parentElement;p;p=p.parentElement) { const s=getComputedStyle(p);if(/auto|scroll|hidden|clip/.test(s.overflowY)){const b=p.getBoundingClientRect();top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);} }
          return {top:r.top,bottom:r.bottom,clipTop:top,clipBottom:bottom};
        });
        assert.ok(end.top >= end.clipTop-1 && end.bottom <= end.clipBottom+1,label + ': final Help content reachable '+JSON.stringify(end));
        assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth+1),label + ': Help width');
        await bounds(page.locator('#helpDialog .dialog-header'),width,height,label);
        const modal = await page.locator('#helpDialog').boundingBox();
        const backdrop = [[1,1],[width-1,1],[1,height-1],[width-1,height-1]].find(([x,y]) => x < modal.x || x > modal.x+modal.width || y < modal.y || y > modal.y+modal.height);
        assert.ok(backdrop, label + ': genuine backdrop point available');
        const y=await page.evaluate(() => scrollY);
        await page.mouse.move(...backdrop);await page.mouse.wheel(0,400);await page.waitForTimeout(100);
        assert.equal(await page.evaluate(() => scrollY),y,label + ': modal background locked');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#helpDialog').isVisible(),false,label + ': Escape');
        await page.locator('#helpButton').click();await page.locator('#helpDialog .dialog-close').click();
        assert.equal(await page.locator('#helpDialog').isVisible(),false,label + ': close after reopen');
        await page.locator('#helpButton').click();await page.mouse.click(...backdrop);
        assert.equal(await page.locator('#helpDialog').isVisible(),false,label + ': backdrop close');
        if ((file==='dist/index.html' && [[320,568],[667,375]].some(([w,h])=>w===width&&h===height)) ||
            file==='dist/index.self-extract.html' || file==='pocket-level.html') {
          await gradeAndFreshness(page,label,language,width,height);
          await page.locator('#flatModeButton').click();
          const reset=page.locator('#referenceResetButton');
          if(await reset.isVisible())await reset.click();
        }
        await bubbles(page,label);
        assert.deepEqual(errors,[],label + ': console errors');assert.deepEqual(requests,[],label + ': external runtime requests');
        console.log('PASS '+label);
      } catch(error) { await page.screenshot({path:path.join(evidence,'failure.png')}).catch(()=>{});throw new Error(label+': '+error.message,{cause:error}); }
      finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
main().catch(error => {console.error(error);process.exitCode=1;});
