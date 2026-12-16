import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const compile = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const configExports = {};
new Function('exports', compile('../src/config/appConfig.ts'))(configExports);
const serviceCode = compile('../src/services/monetization.ts');
const completed = { shown: true, rewarded: true, state: 'COMPLETED' };
const deferred = () => {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
};

function setup(overrides = {}) {
  const calls = { initialize: 0, banner: 0, rewarded: 0, interstitial: 0 };
  const native = {
    initialize: async (options) => {
      calls.initialize++;
      calls.initializeOptions = options;
      return { initialized: true };
    },
    showBanner: async () => { calls.banner++; return { loaded: true }; },
    hideBanner: async () => {},
    showRewarded: async (options) => {
      calls.rewarded++;
      calls.rewardedOptions = options;
      return completed;
    },
    showInterstitial: async () => { calls.interstitial++; return { shown: true }; },
    ...overrides,
  };
  const exports = {};
  const requireMock = (name) => {
    if (name === '@capacitor/core') return {
      Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android', isPluginAvailable: () => true },
      registerPlugin: () => native,
    };
    if (name === '../config/appConfig') return configExports;
    throw new Error(`Unexpected import: ${name}`);
  };
  const errors = [];
  new Function('require', 'exports', 'console', serviceCode)(requireMock, exports, {
    info() {}, error: (...args) => errors.push(args),
  });
  const service = new exports.MonetizationService();
  let ui;
  service.subscribeUi((state) => { ui = state; });
  return { service, calls, errors, ui: () => ui };
}

test('startup and rewarded tap share one initialization; a pending banner never blocks the reward', async () => {
  const init = deferred();
  let initializations = 0;
  const { service, calls } = setup({
    initialize: () => { initializations++; return init.promise; },
    showBanner: () => new Promise(() => {}),
  });
  const startup = service.initialize(false);
  const reward = service.showRewardedAd('Revive');
  assert.equal(initializations, 1);
  init.resolve({ initialized: true });
  await startup;
  assert.equal(await reward, true);
  assert.equal(calls.rewarded, 1);
});

test('AdMob uses the supplied App ID and Google demo units in test mode', async () => {
  const { service, calls } = setup();
  await service.initialize(false);
  assert.equal(await service.showRewardedAd('Revive'), true);
  assert.equal(calls.initializeOptions.appId, 'ca-app-pub-4579198601894923~5947832681');
  assert.equal(calls.rewardedOptions.placementId, 'ca-app-pub-3940256099942544/5224354917');
  assert.equal(calls.initializeOptions.testMode, true);
  assert.equal(configExports.APP_CONFIG.admob.productionRewardedAdUnitId, 'ca-app-pub-4579198601894923/9559628844');
});

test('initialization failure is visible and a subsequent tap can retry', async () => {
  let attempts = 0;
  const { service, calls, ui } = setup({ initialize: async () => ++attempts === 1
    ? { initialized: false, code: 'INIT_TIMEOUT', error: 'Initialization timed out' }
    : { initialized: true } });
  assert.equal(await service.showRewardedAd('Revive'), false);
  assert.equal(ui().issue.code, 'INIT_TIMEOUT');
  assert.equal(ui().loadingRewarded, false);
  assert.equal(calls.rewarded, 0);
  assert.equal(await service.showRewardedAd('Revive'), true);
  assert.equal(ui().issue, null);
});

test('concurrent taps issue one native rewarded request and one reward', async () => {
  const ad = deferred();
  let requests = 0;
  const { service } = setup({ showRewarded: () => { requests++; return ad.promise; } });
  await service.initialize(false);
  const first = service.showRewardedAd('Revive');
  assert.equal(await service.showRewardedAd('Revive'), false);
  ad.resolve(completed);
  assert.equal(await first, true);
  assert.equal(requests, 1);
});

test('skipping, malformed completion, and load failure never grant a reward', async () => {
  for (const response of [
    { shown: true, rewarded: false, state: 'SKIPPED' },
    { shown: true, rewarded: true, state: 'SKIPPED' },
    { shown: false, rewarded: true, state: 'COMPLETED', code: 'NO_FILL', error: 'No ad available' },
  ]) {
    const { service, ui } = setup({ showRewarded: async () => response });
    assert.equal(await service.showRewardedAd('Revive'), false);
    assert.ok(ui().issue);
    assert.equal(ui().loadingRewarded, false);
  }
});

test('bridge rejection is shown and releases the request lock', async () => {
  const { service, ui } = setup({ showRewarded: async () => { throw new Error('Plugin unavailable'); } });
  assert.equal(await service.showRewardedAd('Revive'), false);
  assert.equal(ui().issue.message, 'Plugin unavailable');
  assert.equal(ui().loadingRewarded, false);
  assert.equal(await service.showRewardedAd('Revive'), false);
  assert.equal(ui().issue.code, 'BRIDGE_ERROR');
});

test('missing-bid load failure logs the complete code, message and placement, and permits retry', async () => {
  const message = 'adMarkup is missing; objectId is missing';
  let requests = 0;
  const { service, errors, ui } = setup({
    showRewarded: async () => ++requests === 1
      ? { shown: false, rewarded: false, stage: 'load', code: 'INVALID_ARGUMENT', error: message }
      : completed,
  });
  assert.equal(await service.showRewardedAd('Revive'), false);
  assert.equal(ui().loadingRewarded, false);
  const logged = JSON.parse(errors.at(-1)[1]);
  assert.equal(logged.code, 'INVALID_ARGUMENT');
  assert.equal(logged.message, message);
  assert.equal(logged.placementId, configExports.APP_CONFIG.admob.rewardedAdUnitId);
  service.dismissIssue();
  assert.equal(ui().issue, null);
  assert.equal(await service.showRewardedAd('Revive'), true);
});

test('the native SDK is never asked to load before initialization completes', async () => {
  const init = deferred();
  const { service, calls } = setup({ initialize: () => init.promise });
  const reward = service.showRewardedAd('Revive');
  assert.equal(calls.rewarded, 0);
  assert.equal(calls.banner, 0);
  init.resolve({ initialized: true });
  assert.equal(await reward, true);
  assert.equal(calls.rewarded, 1);
});

test('failed interstitials preserve eligibility; success starts cooldown', async () => {
  let attempts = 0;
  const { service } = setup({ showInterstitial: async () => ({ shown: ++attempts > 1 }) });
  const threshold = configExports.APP_CONFIG.admob.interstitialEveryNGames;
  for (let i = 0; i < threshold; i++) await service.maybeShowInterstitial(false);
  assert.equal(attempts, 1);
  await service.maybeShowInterstitial(false);
  assert.equal(attempts, 2);
  for (let i = 0; i < threshold; i++) await service.maybeShowInterstitial(false);
  assert.equal(attempts, 2);
});

test('remove-ads preference survives rewarded retries and still allows optional rewards', async () => {
  const { service, calls } = setup();
  await service.initialize(true);
  assert.equal(await service.showRewardedAd('Optional bonus'), true);
  await service.maybeShowInterstitial(true);
  assert.equal(calls.banner, 0);
  assert.equal(calls.interstitial, 0);
  assert.equal(JSON.parse(service.getDiagnosticsReport()).forcedAdsDisabled, true);
});

test('failed ad permits a revive without granting a bonus purchase or currency reward', async () => {
  const response = { shown: false, rewarded: false, stage: 'load', code: 'LOAD_TIMEOUT', error: 'Timed out' };
  const { service, ui } = setup({ showRewarded: async () => response });
  assert.equal(await service.showRewardedAd('Free coins'), false);
  assert.equal(await service.showRewardedAd('Revive', true), true);
  assert.equal(ui().loadingRewarded, false);
  assert.equal(ui().issue.code, 'LOAD_TIMEOUT');
});

test('failed initialization and rejected bridge release a revive; skipping a shown ad does not', async () => {
  const noInit = setup({ initialize: async () => ({ initialized: false, code: 'INIT_TIMEOUT' }) });
  assert.equal(await noInit.service.showRewardedAd('Revive', true), true);
  const rejected = setup({ showRewarded: async () => { throw new Error('Offline'); } });
  assert.equal(await rejected.service.showRewardedAd('Revive', true), true);
  const skipped = setup({ showRewarded: async () => ({ shown: true, rewarded: false, state: 'SKIPPED' }) });
  assert.equal(await skipped.service.showRewardedAd('Revive', true), false);
});
