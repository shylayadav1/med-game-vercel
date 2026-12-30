'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const url = require('node:url');

const { CONDITIONS } = require('../src/data/conditions.js');
const { formatLocalDate, getDailyCase, getCaseById } = require('../src/engine/daily.js');

const CHROME_MAC_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const INDEX_FILE_URL = url.pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || path.join(os.tmpdir(), 'clueclinic-screenshots');

function pickWrongCondition(targetId, excludeIds = []) {
  const excluded = new Set([targetId, ...excludeIds]);
  const candidate = CONDITIONS.find((c) => !excluded.has(c.id));
  assert.ok(candidate, 'Expected at least one non-target condition');
  return candidate;
}

// ============================================================
// Driver 1: Playwright-core (preferred when installed)
// ============================================================
async function createPlaywrightDriver(playwright, errors) {
  const opts = { headless: true };
  if (fs.existsSync(CHROME_MAC_PATH)) {
    opts.executablePath = CHROME_MAC_PATH;
  }
  const browser = await playwright.chromium.launch(opts);

  return {
    name: 'playwright-core',
    async newSession({ width, height }) {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => {
        errors.pageErrors.push(String(err && err.stack ? err.stack : err));
      });
      page.on('requestfailed', (req) => {
        errors.failedRequests.push(`${req.url()} (${req.failure() ? req.failure().errorText : 'failed'})`);
      });

      return {
        async goto(targetUrl) {
          await page.goto(targetUrl, { waitUntil: 'load' });
        },
        async waitForSelector(selector) {
          await page.waitForSelector(selector);
        },
        async waitForVisible(selector) {
          await page.locator(selector).waitFor({ state: 'visible' });
        },
        async waitForAnyVisible(selectors) {
          await page.locator(selectors.join(', ')).first().waitFor({ state: 'visible' });
        },
        async waitForHidden(selector) {
          await page.locator(selector).waitFor({ state: 'hidden' });
        },
        async textContent(selector) {
          return page.locator(selector).textContent();
        },
        async getAttribute(selector, attr) {
          return page.locator(selector).getAttribute(attr);
        },
        async isVisible(selector) {
          return page.locator(selector).isVisible();
        },
        async inputValue(selector) {
          return page.locator(selector).inputValue();
        },
        async fill(selector, value) {
          await page.locator(selector).fill(value);
        },
        async click(selector) {
          await page.locator(selector).click();
        },
        async clickButtonByText(selector, text) {
          await page.locator(selector, { hasText: text }).click();
        },
        async focus(selector) {
          await page.locator(selector).focus();
        },
        async pressKey(key) {
          await page.keyboard.press(key);
        },
        async evaluate(fn) {
          return page.evaluate(fn);
        },
        async screenshot(filePath) {
          await page.screenshot({ path: filePath, fullPage: true });
        },
        async close() {
          await context.close();
        }
      };
    },
    async close() {
      await browser.close();
    }
  };
}

// ============================================================
// Driver 2: Zero-dependency Chrome --remote-debugging-pipe CDP
// ============================================================
function createCdpPipeConnection(chromePath) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clueclinic-cdp-'));
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--remote-debugging-pipe',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-extensions',
    'about:blank'
  ];

  const proc = spawn(chromePath, args, {
    stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe']
  });

  const pipeOut = proc.stdio[3];
  const pipeIn = proc.stdio[4];
  let nextId = 1;
  let buffer = Buffer.alloc(0);
  const pending = new Map();
  const eventListeners = new Set();
  let stderrTail = '';

  proc.stderr.on('data', (chunk) => {
    stderrTail = (stderrTail + chunk.toString('utf8')).slice(-2000);
  });

  pipeIn.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (true) {
      const nulIdx = buffer.indexOf(0);
      if (nulIdx === -1) {
        break;
      }
      const rawMsg = buffer.subarray(0, nulIdx).toString('utf8');
      buffer = buffer.subarray(nulIdx + 1);
      if (!rawMsg) {
        continue;
      }
      let msg;
      try {
        msg = JSON.parse(rawMsg);
      } catch (_err) {
        continue;
      }
      if (msg.id !== undefined && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) {
          reject(new Error(`CDP error (${msg.error.code}): ${msg.error.message}`));
        } else {
          resolve(msg.result || {});
        }
      } else if (msg.method) {
        for (const fn of eventListeners) {
          fn(msg);
        }
      }
    }
  });

  proc.on('exit', (code, signal) => {
    for (const [, entry] of pending) {
      entry.reject(new Error(`Chrome exited prematurely (code=${code}, signal=${signal}): ${stderrTail}`));
    }
    pending.clear();
  });

  function send(method, params = {}, sessionId = undefined) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      const payload = { id, method, params };
      if (sessionId) {
        payload.sessionId = sessionId;
      }
      pending.set(id, { resolve, reject });
      pipeOut.write(JSON.stringify(payload) + '\0');
    });
  }

  function onEvent(fn) {
    eventListeners.add(fn);
    return () => eventListeners.delete(fn);
  }

  async function close() {
    try {
      await send('Browser.close');
    } catch (_err) {
      // Ignore if already exiting
    }
    await new Promise((resolve) => {
      if (proc.exitCode !== null || proc.killed) {
        resolve();
        return;
      }
      const timer = setTimeout(() => {
        try {
          proc.kill('SIGKILL');
        } catch (_e) {
          // ignore
        }
        resolve();
      }, 1500);
      proc.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }

  return { send, onEvent, close };
}

const KEY_DEFS = {
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13 },
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 }
};

async function createCdpDriver(errors) {
  assert.ok(fs.existsSync(CHROME_MAC_PATH), `Chrome executable not found at ${CHROME_MAC_PATH}`);
  const conn = createCdpPipeConnection(CHROME_MAC_PATH);

  return {
    name: 'cdp-pipe',
    async newSession({ width, height }) {
      const { browserContextId } = await conn.send('Target.createBrowserContext');
      const { targetId } = await conn.send('Target.createTarget', {
        url: 'about:blank',
        browserContextId
      });
      const { sessionId } = await conn.send('Target.attachToTarget', {
        targetId,
        flatten: true
      });

      let loadWaiter = null;
      const off = conn.onEvent((msg) => {
        if (msg.sessionId !== sessionId) {
          return;
        }
        if (msg.method === 'Runtime.consoleAPICalled' && msg.params && msg.params.type === 'error') {
          const text = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
          errors.consoleErrors.push(text || 'console.error');
        } else if (msg.method === 'Runtime.exceptionThrown' && msg.params && msg.params.exceptionDetails) {
          const det = msg.params.exceptionDetails;
          const desc = det.exception ? (det.exception.description || det.exception.value) : det.text;
          errors.pageErrors.push(desc || 'Runtime.exceptionThrown');
        } else if (msg.method === 'Log.entryAdded' && msg.params && msg.params.entry && msg.params.entry.level === 'error') {
          errors.consoleErrors.push(msg.params.entry.text || 'Log.entryAdded error');
        } else if (msg.method === 'Network.loadingFailed' && msg.params) {
          errors.failedRequests.push(`${msg.params.requestId} (${msg.params.errorText || 'failed'})`);
        } else if (msg.method === 'Page.loadEventFired' && loadWaiter) {
          const resolve = loadWaiter;
          loadWaiter = null;
          resolve();
        }
      });

      await conn.send('Page.enable', {}, sessionId);
      await conn.send('Runtime.enable', {}, sessionId);
      await conn.send('Log.enable', {}, sessionId);
      await conn.send('Network.enable', {}, sessionId);
      await conn.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width < 600
      }, sessionId);

      async function evalExpr(expression) {
        const res = await conn.send('Runtime.evaluate', {
          expression,
          returnByValue: true,
          awaitPromise: true
        }, sessionId);
        if (res.exceptionDetails) {
          const desc = res.exceptionDetails.exception
            ? res.exceptionDetails.exception.description
            : res.exceptionDetails.text;
          throw new Error(`Page evaluation failed: ${desc}`);
        }
        return res.result ? res.result.value : undefined;
      }

      async function waitForCondition(predicateExpr, label, timeoutMs = 5000) {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
          const ok = await evalExpr(predicateExpr);
          if (ok) {
            return;
          }
          await new Promise((r) => setTimeout(r, 25));
        }
        throw new Error(`Timed out waiting for ${label}`);
      }

      async function clickElementByScript(findFnSource) {
        const rect = await evalExpr(`(() => {
          const el = (${findFnSource})();
          if (!el) return null;
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height };
        })()`);
        assert.ok(rect && rect.width > 0 && rect.height > 0, `Target element not visible for click`);
        await conn.send('Input.dispatchMouseEvent', {
          type: 'mouseMoved',
          x: rect.x,
          y: rect.y
        }, sessionId);
        await conn.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: rect.x,
          y: rect.y,
          button: 'left',
          clickCount: 1
        }, sessionId);
        await conn.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: rect.x,
          y: rect.y,
          button: 'left',
          clickCount: 1
        }, sessionId);
      }

      return {
        async goto(targetUrl) {
          const loadPromise = new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
              loadWaiter = null;
              reject(new Error(`Timed out loading ${targetUrl}`));
            }, 8000);
            loadWaiter = () => {
              clearTimeout(timer);
              resolve();
            };
          });
          await conn.send('Page.navigate', { url: targetUrl }, sessionId);
          await loadPromise;
        },
        async waitForSelector(selector) {
          const q = JSON.stringify(selector);
          await waitForCondition(`Boolean(document.querySelector(${q}))`, `selector ${selector}`);
        },
        async waitForVisible(selector) {
          const q = JSON.stringify(selector);
          await waitForCondition(`(() => {
            const el = document.querySelector(${q});
            if (!el) return false;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          })()`, `visible ${selector}`);
        },
        async waitForAnyVisible(selectors) {
          const listJson = JSON.stringify(selectors);
          await waitForCondition(`(() => {
            const sels = ${listJson};
            for (const s of sels) {
              const el = document.querySelector(s);
              if (!el) continue;
              const style = getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden') continue;
              const r = el.getBoundingClientRect();
              if (r.width > 0 && r.height > 0) return true;
            }
            return false;
          })()`, `any visible ${selectors.join(', ')}`);
        },
        async waitForHidden(selector) {
          const q = JSON.stringify(selector);
          await waitForCondition(`(() => {
            const el = document.querySelector(${q});
            if (!el) return true;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return true;
            const r = el.getBoundingClientRect();
            return r.width === 0 || r.height === 0;
          })()`, `hidden ${selector}`);
        },
        async textContent(selector) {
          const q = JSON.stringify(selector);
          return evalExpr(`document.querySelector(${q})?.textContent ?? null`);
        },
        async getAttribute(selector, attr) {
          const q = JSON.stringify(selector);
          const a = JSON.stringify(attr);
          return evalExpr(`document.querySelector(${q})?.getAttribute(${a}) ?? null`);
        },
        async isVisible(selector) {
          const q = JSON.stringify(selector);
          return evalExpr(`(() => {
            const el = document.querySelector(${q});
            if (!el) return false;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          })()`);
        },
        async inputValue(selector) {
          const q = JSON.stringify(selector);
          return evalExpr(`document.querySelector(${q})?.value ?? ''`);
        },
        async fill(selector, value) {
          const q = JSON.stringify(selector);
          const v = JSON.stringify(value);
          await evalExpr(`(() => {
            const el = document.querySelector(${q});
            if (!el) throw new Error('Element not found for fill: ' + ${q});
            el.focus();
            el.value = ${v};
            el.dispatchEvent(new Event('input', { bubbles: true }));
          })()`);
        },
        async click(selector) {
          const q = JSON.stringify(selector);
          await clickElementByScript(`() => document.querySelector(${q})`);
        },
        async clickButtonByText(selector, text) {
          const q = JSON.stringify(selector);
          const t = JSON.stringify(text);
          await clickElementByScript(`() => Array.from(document.querySelectorAll(${q})).find((el) => el.textContent.includes(${t}))`);
        },
        async focus(selector) {
          const q = JSON.stringify(selector);
          await evalExpr(`document.querySelector(${q})?.focus()`);
        },
        async pressKey(key) {
          const def = KEY_DEFS[key] || { key, code: key, keyCode: 0 };
          await conn.send('Input.dispatchKeyEvent', {
            type: 'rawKeyDown',
            key: def.key,
            code: def.code,
            windowsVirtualKeyCode: def.keyCode,
            nativeVirtualKeyCode: def.keyCode
          }, sessionId);
          await conn.send('Input.dispatchKeyEvent', {
            type: 'keyUp',
            key: def.key,
            code: def.code,
            windowsVirtualKeyCode: def.keyCode,
            nativeVirtualKeyCode: def.keyCode
          }, sessionId);
        },
        async evaluate(fn) {
          return evalExpr(`(${fn.toString()})()`);
        },
        async screenshot(filePath) {
          const metrics = await evalExpr(`(() => ({
            scrollHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, window.innerHeight)
          }))()`);
          const { data } = await conn.send('Page.captureScreenshot', {
            format: 'png',
            captureBeyondViewport: true,
            clip: {
              x: 0,
              y: 0,
              width,
              height: metrics.scrollHeight,
              scale: 1
            }
          }, sessionId);
          fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
        },
        async close() {
          off();
          try {
            await conn.send('Target.closeTarget', { targetId });
          } catch (_err) {
            // ignore
          }
          try {
            await conn.send('Target.disposeBrowserContext', { browserContextId });
          } catch (_err) {
            // ignore
          }
        }
      };
    },
    async close() {
      await conn.close();
    }
  };
}

async function createActiveDriver(errors) {
  try {
    const playwright = require('playwright-core');
    return await createPlaywrightDriver(playwright, errors);
  } catch (err) {
    if (err && err.code !== 'MODULE_NOT_FOUND') {
      throw err;
    }
    return createCdpDriver(errors);
  }
}

async function assertNoHorizontalOverflow(page, label) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  }));
  assert.ok(
    dims.scrollWidth <= dims.innerWidth,
    `Horizontal overflow on ${label}: scrollWidth=${dims.scrollWidth} > innerWidth=${dims.innerWidth}`
  );
}

async function runDesktopFlow(driver) {
  const page = await driver.newSession({ width: 1440, height: 900 });

  const todayKey = formatLocalDate();
  const daily = getDailyCase(todayKey, CONDITIONS);
  const target = daily.condition;
  const wrong1 = pickWrongCondition(target.id);

  await page.goto(INDEX_FILE_URL);
  await page.waitForSelector('[data-testid="case-header"]');

  const headerText = await page.textContent('[data-testid="case-header"]');
  assert.ok(headerText.includes(`Case #${daily.caseNumber}`), `Unexpected case header: ${headerText}`);
  assert.equal(await page.textContent('[data-testid="guesses-counter"]'), 'Guesses: 0 / 6');

  const patientText = await page.textContent('[data-testid="patient-context"]');
  assert.equal(patientText.trim(), target.patientContext.trim());

  // Clue 1 revealed, Clues 2..5 locked
  assert.ok((await page.getAttribute('[data-testid="clue-item-1"]', 'class')).includes('is-revealed'));
  assert.ok((await page.getAttribute('[data-testid="clue-item-2"]', 'class')).includes('is-locked'));

  await assertNoHorizontalOverflow(page, 'desktop-initial');
  const desktopInitialPath = path.join(SCREENSHOT_DIR, 'desktop-initial.png');
  await page.screenshot(desktopInitialPath);

  // 1. Wrong guess via combobox typing + ArrowDown + Enter
  await page.fill('[data-testid="guess-input"]', wrong1.name);
  await page.waitForVisible('[data-testid="autocomplete-list"]');
  await page.focus('[data-testid="guess-input"]');
  await page.pressKey('ArrowDown');
  await page.pressKey('Enter');

  // Verify differential feedback + Clue 2 unlocked
  await page.waitForVisible('[data-testid="guess-history"]');
  const historyText = await page.textContent('[data-testid="guess-history"]');
  assert.ok(historyText.includes(wrong1.name));
  assert.ok(historyText.includes('System:'));
  assert.ok(historyText.includes('Cause:'));
  assert.ok(historyText.includes('Contagious:'));
  assert.ok(historyText.includes('Shared symptoms:'));
  assert.ok((await page.getAttribute('[data-testid="clue-item-2"]', 'class')).includes('is-revealed'));
  assert.equal(await page.textContent('[data-testid="guesses-counter"]'), 'Guesses: 1 / 6');

  // 2. Duplicate guess rejection does not consume a guess
  await page.fill('[data-testid="guess-input"]', wrong1.name);
  await page.pressKey('Enter');
  const feedback = await page.textContent('#input-feedback');
  assert.ok(feedback.toLowerCase().includes('already guessed'));
  assert.equal(await page.textContent('[data-testid="guesses-counter"]'), 'Guesses: 1 / 6');

  // 3. Reveal Next Clue button unlocks Clue 3 and uses 1 guess
  await page.click('[data-testid="skip-clue-btn"]');
  assert.ok((await page.getAttribute('[data-testid="clue-item-3"]', 'class')).includes('is-revealed'));
  assert.equal(await page.textContent('[data-testid="guesses-counter"]'), 'Guesses: 2 / 6');

  // 4. Winning guess via autocomplete click
  await page.fill('[data-testid="guess-input"]', target.name);
  const targetOptionSel = `[data-testid="autocomplete-list"] [data-condition-id="${target.id}"]`;
  await page.waitForVisible(targetOptionSel);
  await page.click(targetOptionSel);

  // Verify Doctor's Note outcome panel
  await page.waitForVisible('[data-testid="outcome-panel"]');
  const outcomeText = await page.textContent('[data-testid="outcome-panel"]');
  assert.ok(outcomeText.includes(`Solved in 3/6: ${target.name}`));
  assert.ok(outcomeText.includes(target.explanation));
  assert.ok(outcomeText.includes(target.takeawayFact));
  assert.ok(outcomeText.includes(target.careNote));

  await assertNoHorizontalOverflow(page, 'desktop-outcome');
  const desktopOutcomePath = path.join(SCREENSHOT_DIR, 'desktop-outcome.png');
  await page.screenshot(desktopOutcomePath);

  // 5. Copy Result button (clipboard or selectable fallback)
  await page.click('[data-testid="copy-result-btn"]');
  await page.waitForAnyVisible(['.copy-feedback', '.share-fallback-wrap']);
  const copyFeedbackVisible = await page.isVisible('.copy-feedback');
  const fallbackVisible = await page.isVisible('.share-fallback-wrap');
  assert.ok(copyFeedbackVisible || fallbackVisible, 'Copy Result must confirm copy or show fallback textarea');
  if (fallbackVisible) {
    const fallbackVal = await page.inputValue('#share-fallback-textarea');
    assert.ok(fallbackVal.includes(`Case #${daily.caseNumber}`));
    assert.equal(fallbackVal.toLowerCase().includes(target.name.toLowerCase()), false);
  }

  // 6. How to Play modal open & Escape close
  await page.click('[data-testid="how-to-play-btn"]');
  await page.waitForVisible('#how-to-play-modal');
  await page.pressKey('Escape');
  await page.waitForHidden('#how-to-play-modal');

  // 7. Stats modal reflects 1 played, 100% win
  await page.click('[data-testid="stats-btn"]');
  await page.waitForVisible('#stats-modal');
  const statsText = await page.textContent('#stats-modal-body');
  assert.ok(statsText.includes('100%'));
  await page.click('#stats-modal [data-close-modal="stats-modal"]');
  await page.waitForHidden('#stats-modal');

  // 8. Practice mode & Today's Case round-trip
  await page.click('[data-testid="practice-btn"]');
  assert.equal(await page.textContent('[data-testid="case-header"]'), 'Practice Case');
  assert.equal(await page.textContent('[data-testid="guesses-counter"]'), 'Guesses: 0 / 6');
  assert.equal((await page.textContent('[data-testid="practice-btn"]')).trim(), "Today's Case");

  await page.click('[data-testid="practice-btn"]');
  assert.ok((await page.textContent('[data-testid="case-header"]')).includes(`Case #${daily.caseNumber}`));
  await page.waitForVisible('[data-testid="outcome-panel"]');

  // 9. Query param ?date=2026-01-01
  await page.goto(`${INDEX_FILE_URL}?date=2026-01-01`);
  await page.waitForSelector('[data-testid="case-header"]');
  const dateHeader = await page.textContent('[data-testid="case-header"]');
  assert.ok(dateHeader.includes('Case #1'), `Expected Case #1 for ?date=2026-01-01, got: ${dateHeader}`);
  assert.ok(dateHeader.includes('Jan 1, 2026'));

  // 10. Query param ?case=asthma
  const asthma = getCaseById('asthma', CONDITIONS);
  await page.goto(`${INDEX_FILE_URL}?case=asthma`);
  await page.waitForSelector('[data-testid="case-header"]');
  assert.equal(await page.textContent('[data-testid="case-header"]'), 'Practice Case');
  assert.equal((await page.textContent('[data-testid="patient-context"]')).trim(), asthma.patientContext.trim());

  await page.close();
  return { desktopInitialPath, desktopOutcomePath };
}

async function runMobileFlow(driver) {
  const page = await driver.newSession({ width: 390, height: 844 });

  const todayKey = formatLocalDate();
  const daily = getDailyCase(todayKey, CONDITIONS);
  const target = daily.condition;
  const wrong1 = pickWrongCondition(target.id);

  await page.goto(INDEX_FILE_URL);
  await page.waitForSelector('[data-testid="case-header"]');

  await assertNoHorizontalOverflow(page, 'mobile-initial');
  const mobileInitialPath = path.join(SCREENSHOT_DIR, 'mobile-initial.png');
  await page.screenshot(mobileInitialPath);

  // Wrong guess via Browse by Body System drawer
  await page.click('[data-testid="browse-toggle-btn"]');
  await page.waitForVisible('#browse-drawer');
  await page.clickButtonByText('#browse-drawer button.condition-chip', wrong1.name);

  assert.ok((await page.getAttribute('[data-testid="clue-item-2"]', 'class')).includes('is-revealed'));
  assert.equal(await page.textContent('[data-testid="guesses-counter"]'), 'Guesses: 1 / 6');

  // Skip to unlock Clue 3
  await page.click('[data-testid="skip-clue-btn"]');
  assert.ok((await page.getAttribute('[data-testid="clue-item-3"]', 'class')).includes('is-revealed'));

  // Win via combobox
  await page.fill('[data-testid="guess-input"]', target.name);
  const targetOptionSel = `[data-testid="autocomplete-list"] [data-condition-id="${target.id}"]`;
  await page.waitForVisible(targetOptionSel);
  await page.click(targetOptionSel);

  await page.waitForVisible('[data-testid="outcome-panel"]');
  await assertNoHorizontalOverflow(page, 'mobile-outcome');
  const mobileOutcomePath = path.join(SCREENSHOT_DIR, 'mobile-outcome.png');
  await page.screenshot(mobileOutcomePath);

  await page.close();
  return { mobileInitialPath, mobileOutcomePath };
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const errors = {
    consoleErrors: [],
    pageErrors: [],
    failedRequests: []
  };

  const driver = await createActiveDriver(errors);
  try {
    const desktopShots = await runDesktopFlow(driver);
    const mobileShots = await runMobileFlow(driver);

    assert.deepEqual(errors.consoleErrors, [], `Console errors: ${errors.consoleErrors.join('; ')}`);
    assert.deepEqual(errors.pageErrors, [], `Page errors: ${errors.pageErrors.join('; ')}`);
    assert.deepEqual(errors.failedRequests, [], `Failed requests: ${errors.failedRequests.join('; ')}`);

    for (const p of [
      desktopShots.desktopInitialPath,
      desktopShots.desktopOutcomePath,
      mobileShots.mobileInitialPath,
      mobileShots.mobileOutcomePath
    ]) {
      const stat = fs.statSync(p);
      assert.ok(stat.size > 0, `Screenshot file is empty: ${p}`);
    }

    console.log(`E2E_PASS (driver=${driver.name})`);
    console.log(`SCREENSHOT_DESKTOP_INITIAL=${desktopShots.desktopInitialPath}`);
    console.log(`SCREENSHOT_DESKTOP_OUTCOME=${desktopShots.desktopOutcomePath}`);
    console.log(`SCREENSHOT_MOBILE_INITIAL=${mobileShots.mobileInitialPath}`);
    console.log(`SCREENSHOT_MOBILE_OUTCOME=${mobileShots.mobileOutcomePath}`);
  } finally {
    await driver.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
