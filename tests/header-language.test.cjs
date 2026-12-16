const test = require('node:test');
const assert = require('node:assert/strict');
const { createHarness } = require('./helpers/app-harness.cjs');

// The real app and event bindings run against synthetic browser boundaries.
// Reverting JA, localized target descriptions, Help title, or badge text must fail.
function assertHeader(h, language) {
  const button = h.nodes.get('languageButton');
  const target = language === 'ja' ? '英語に切り替え' : 'Switch to Japanese';
  const help = language === 'ja' ? '使い方と注意事項' : 'How to use & notes';
  assert.equal(h.document.documentElement.lang, language);
  assert.equal(button.textContent, language === 'ja' ? 'EN' : 'JA');
  assert.equal(button.getAttribute('aria-label'), target);
  assert.equal(button.title, target);
  assert.equal(h.nodes.get('helpButton').getAttribute('aria-label'), help);
  assert.equal(h.nodes.get('helpButton').title, help);
  assert.equal(h.text('helpTitle'), help);
  const close = h.allNodes.find(node => node.dataset.closeDialog === 'helpDialog');
  assert.equal(close.getAttribute('aria-label'), language === 'ja' ? '閉じる' : 'Close');
  assert.equal(h.allNodes.find(node => node.dataset.i18n === 'localOnly').textContent,
    language === 'ja' ? '完全ローカル処理' : 'Fully local processing');
  assert.equal(h.permissionCalls(), 0);
}

for (const language of ['ja', 'en']) {
  test(`${language}: fresh header describes the target language and Help in the current UI language`, () => {
    assertHeader(createHarness({ language }), language);
  });
  test(`${language}: repeated language clicks persist and restore the current header without changing settings`, () => {
    const stored = { lang: language, mode: 'edge', readout: 'slope', tolerance: .5 };
    const h = createHarness({ stored, language: language === 'ja' ? 'en' : 'ja' });
    const settings = () => ({ mode: h.state.mode, readout: h.state.readout, tolerance: h.state.tolerance });
    const before = settings();
    let current = language;
    for (let i = 0; i < 4; i++) {
      assertHeader(h, current);
      assert.equal(h.stored().lang, current);
      assert.deepEqual(settings(), before);
      assertHeader(createHarness({ stored: h.stored() }), current);
      h.nodes.get('languageButton').click();
      current = current === 'ja' ? 'en' : 'ja';
    }
  });
}
test('language switching works when localStorage is unavailable', () => {
  const h = createHarness({ storageUnavailable: true, language: 'ja' });
  assertHeader(h, 'ja');
  h.nodes.get('languageButton').click();
  assertHeader(h, 'en');
});
test('Japanese privacy badge uses the shared local-processing wording', () => {
  const h = createHarness({ language: 'ja' });
  assert.equal(h.allNodes.find(node => node.dataset.i18n === 'localOnly').textContent, '完全ローカル処理');
  assert.match(h.html, /data-i18n="localOnly">完全ローカル処理<\/span>/);
});
test('Help tooltip follows both UI languages', () => {
  const h = createHarness({ language: 'ja' });
  assert.equal(h.nodes.get('helpButton').title, '使い方と注意事項');
  h.nodes.get('languageButton').click();
  assert.equal(h.nodes.get('helpButton').title, 'How to use & notes');
});
test('initial Japanese HTML describes the language target before initialization', () => {
  const h = createHarness();
  const button = h.html.match(/<button[^>]*id="languageButton"[^>]*>/)[0];
  assert.match(button, /aria-label="英語に切り替え"/);
  assert.match(button, /title="英語に切り替え"/);
});
test('existing Help close control stays localized while the dialog is open', () => {
  const h = createHarness({ language: 'ja' });
  h.nodes.get('helpButton').click();
  assert.equal(h.nodes.get('helpDialog').open, true);
  const close = h.allNodes.find(node => node.dataset.closeDialog === 'helpDialog');
  assert.equal(close.getAttribute('aria-label'), '閉じる');
  h.nodes.get('languageButton').click();
  assert.equal(close.getAttribute('aria-label'), 'Close');
  close.click();
  assert.equal(h.nodes.get('helpDialog').open, false);
});

test('build information comes from the current artifact, never a fallback version or clock', () => {
  const h = createHarness({ language: 'ja' });
  const template = h.text('buildManifest').startsWith('__');
  const manifest = template ? {} : JSON.parse(h.text('buildManifest'));
  const version = template ? '—' : JSON.parse(h.text('appConfig')).version;
  if (!template) assert.equal(manifest.version, version);
  const utc = template ? '—' : new Date(manifest.generatedAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  for (const info of ['アプリ情報', 'About this app']) {
    assert.equal(h.allNodes.find(n => n.dataset.i18n === 'buildInfo').textContent, info);
    assert.equal(h.text('buildVersion'), version);
    assert.equal(h.text('footerVersion'), template ? '—' : 'v' + version);
    assert.equal(h.text('builtAt'), utc);
    h.nodes.get('languageButton').click();
  }
});

test('null settings and invalid stored language do not prevent launch or clear valid preferences', () => {
  assertHeader(createHarness({ stored: 'null', language: 'ja' }), 'ja');
  for (const lang of ['xx', '__proto__', ['en'], 1]) {
    const prefs = {mode:'edge', tolerance:1, readout:'slope', zero:{flatX:3,flatY:-1,edgeRoll:6,edge:0},
      calibration:{biasX:.1,biasY:.5,updatedAt:'2026-11-01'}, vibration:false, wakeEnabled:false, sound:true};
    const h = createHarness({ stored:{...prefs, lang}, language:'ja' });
    assertHeader(h, 'ja');
    assert.deepEqual(h.stored(), { ...prefs, lang:'ja' });
  }
});

test('unusable numeric settings cannot block loading other valid settings', () => {
  const invalid = {toString:null};
  const h = createHarness({stored:{lang:'en',tolerance:invalid,mode:'edge',
    zero:{flatX:invalid,flatY:'-2',edgeRoll:14},calibration:{biasX:'0.3',biasY:invalid}}});
  assertHeader(h, 'en');
  assert.equal(h.stored().tolerance, .3);
  assert.deepEqual(h.stored().zero, {flatX:0,flatY:-2,edge:0,edgeRoll:14});
  assert.deepEqual(h.stored().calibration, {biasX:.3,biasY:0,updatedAt:null});
});

test('no slope appears in desktop details before a reading or for an invalid posture', () => {
  const h = createHarness();
  assert.equal(h.text('slopeDisplay'), '—%');
  h.nodes.get('edgeModeButton').click();
  h.motion(0, 0, 10);
  assert.equal(h.text('slopeDisplay'), '—%');
  assert.equal(h.text('mainReading'), '—');
});

test('mode tabs support keyboard navigation and keep the selected mode when language changes', () => {
  const h = createHarness({language:'en'});
  const flat = h.nodes.get('flatModeButton'), edge = h.nodes.get('edgeModeButton');
  for (const [tab, key, selected] of [[flat, 'ArrowRight', edge], [edge, 'Home', flat], [flat, 'End', edge], [edge, 'ArrowLeft', flat]]) {
    let prevented = false;
    tab.dispatch('keydown', {key, preventDefault(){prevented = true;}});
    assert.ok(prevented);
    assert.equal(selected.tabIndex, 0);
    assert.equal(tab.tabIndex, -1);
    assert.equal(selected.getAttribute('aria-selected'), 'true');
    assert.equal(h.nodes.get('sensorStage').getAttribute('aria-labelledby'), selected.id);
    h.nodes.get('languageButton').click();
    assert.equal(h.state.mode, selected.dataset.mode);
  }
});
