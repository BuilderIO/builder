// Measures Builder content hydration cost for the Angular 19 SSR app.
// Usage: BASE_URL=http://localhost:4000 node scripts/measure-hydration.mjs [path] [runs] > out.json
//
// Build the app with `ng build --configuration=production,hydration` to measure the opt-in
// (`provideBuilderHydration()`), or with the default configuration to measure the default.
// A development build (`--configuration=development,hydration`) also logs Angular's hydration
// errors (NG05xx) and stats, which the script collects.
import { chromium } from 'playwright';

const BASE_URL = process.env.BASE_URL || 'http://localhost:4000';
const PATH = process.argv[2] || '/';
const RUNS = Number(process.argv[3] || process.env.RUNS || 10);
const CPU_THROTTLE = Number(process.env.CPU_THROTTLE || 4);
const HOST = 'content-component';

// Runs before any page script. Records content-root churn, LCP and long tasks.
const initScript = () => {
  const HOST = 'content-component';
  const m = (window.__m = {
    removed: 0,
    added: 0,
    reAdded: 0,
    removedSet: new WeakSet(),
    lcp: 0,
    longTasks: [],
    fcp: 0,
  });
  const inRoot = (node) => {
    const el = node && node.nodeType === 1 ? node : node && node.parentElement;
    return !!(el && el.closest && el.closest(HOST));
  };
  new MutationObserver((records) => {
    for (const r of records) {
      if (!inRoot(r.target)) continue;
      for (const n of r.removedNodes) {
        m.removed++;
        m.removedSet.add(n);
      }
      for (const n of r.addedNodes) {
        m.added++;
        if (m.removedSet.has(n)) m.reAdded++;
      }
    }
  }).observe(document, { childList: true, subtree: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) m.lcp = e.startTime;
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (e.name === 'first-contentful-paint') m.fcp = e.startTime;
    }
  }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries())
      m.longTasks.push({ start: e.startTime, dur: e.duration });
  }).observe({ type: 'longtask', buffered: true });
};

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  if (!s.length) return null;
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

// Angular removes `ngh` from the host once the browser has hydrated it, so what the server
// rendered has to be read from the SSR HTML, not from the live DOM.
const checkSsrHtml = async (url) => {
  const html = await (await fetch(url)).text();
  const hostTag = html.match(new RegExp(`<${HOST}\\b[^>]*>`, 'i'))?.[0] || null;
  return {
    htmlBytes: html.length,
    hostTagFound: !!hostTag,
    hostHasNgh: !!hostTag && /\sngh="/i.test(hostTag),
    hostHasNgSkipHydration: !!hostTag && /\sngskiphydration\b/i.test(hostTag),
    hostTag,
  };
};

const runOnce = async (browser, url) => {
  const ssr = await checkSsrHtml(url);
  const context = await browser.newContext();
  await context.addInitScript(initScript);
  const page = await context.newPage();
  const ngConsole = [];
  let hydrationStats = null;
  page.on('console', (msg) => {
    const text = msg.text();
    if (/NG05\d\d/.test(text)) ngConsole.push(text.slice(0, 300));
    if (/Angular hydrated/.test(text)) hydrationStats = text.slice(0, 300);
  });
  page.on('pageerror', (err) => {
    if (/NG05\d\d/.test(err.message))
      ngConsole.push(`pageerror: ${err.message.slice(0, 300)}`);
  });

  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_THROTTLE });

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector(HOST, { timeout: 15000 });
  // Let hydration (or the re-render) settle.
  await page.waitForTimeout(2000);

  const result = await page.evaluate((HOST) => {
    const m = window.__m;
    const host = document.querySelector(HOST);
    const tbt = m.longTasks
      .filter((t) => t.start >= m.fcp)
      .reduce((sum, t) => sum + Math.max(0, t.dur - 50), 0);
    return {
      contentElements: host ? host.querySelectorAll('*').length : 0,
      domRemoved: m.removed,
      domAdded: m.added,
      domReAdded: m.reAdded,
      fcpMs: Math.round(m.fcp),
      lcpMs: Math.round(m.lcp),
      tbtMs: Math.round(tbt),
      longTaskCount: m.longTasks.length,
    };
  }, HOST);

  await context.close();
  return {
    ssrHtml: ssr,
    ...result,
    hydrationStats,
    ngConsoleMessages: ngConsole,
  };
};

const main = async () => {
  const url = new URL(PATH, BASE_URL).toString();
  const browser = await chromium.launch();
  const runs = [];
  try {
    for (let i = 0; i < RUNS; i++) runs.push(await runOnce(browser, url));
  } finally {
    await browser.close();
  }

  const nums = [
    'domRemoved',
    'domAdded',
    'domReAdded',
    'fcpMs',
    'lcpMs',
    'tbtMs',
    'contentElements',
    'longTaskCount',
  ];
  const medians = Object.fromEntries(
    nums.map((k) => [k, median(runs.map((r) => r[k]))])
  );
  const count = (pick) => `${runs.filter(pick).length}/${RUNS}`;

  const out = {
    url,
    path: PATH,
    runCount: RUNS,
    cpuThrottleRate: CPU_THROTTLE,
    generatedAt: new Date().toISOString(),
    summary: {
      ssrHostTagFound: count((r) => r.ssrHtml.hostTagFound),
      ssrHostHasNgh: count((r) => r.ssrHtml.hostHasNgh),
      ssrHostHasNgSkipHydration: count((r) => r.ssrHtml.hostHasNgSkipHydration),
      ngConsoleMessagesTotal: runs.reduce(
        (n, r) => n + r.ngConsoleMessages.length,
        0
      ),
      hydrationStats: runs[0]?.hydrationStats ?? null,
      median: medians,
    },
    runs,
  };
  console.log(JSON.stringify(out, null, 2));
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
