// LiquidX site — brand links, nav state, scroll reveals and the hero demo loop.

// Everything that points outside the site lives here. Anything left empty
// stays hidden on the page, so the site never shows a dead or wrong link.
const SITE = {
  // Chrome Web Store listing URL, once the extension is approved there.
  chromeStoreUrl: '',
  // GitHub repo of the extension as "owner/repo". Until this or the store URL
  // is set, the install button reads "Download coming soon".
  github: 'liquidx972-lang/liquidx',
  // X handle, without the @.
  x: 'liquidxely',
  // Optional token box under the hero. Leave address empty for no token.
  token: {
    ticker: 'LX',
    address: '0x33AB84a00a97dCC2Af2F9a2C877d8bE17C9d4165',
    chartUrl: 'https://dexscreener.com/elysium/0xddb870e46525c70dc0a2b15dcb45bcba097bc57d10e1d3d1d68a41fe0e05e991',
  },
};

document.documentElement.classList.add('js');

const external = (a, href) => {
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.hidden = false;
};

// GitHub links: data-gh holds the path inside the repo ("" = the repo itself).
if (SITE.github) {
  for (const a of document.querySelectorAll('[data-gh]')) external(a, `https://github.com/${SITE.github}${a.dataset.gh}`);
}

if (SITE.x) {
  for (const a of document.querySelectorAll('[data-x]')) {
    a.textContent = `@${SITE.x}`;
    external(a, `https://x.com/${SITE.x}`);
  }
  document.querySelectorAll('[data-x-wrap]').forEach((el) => (el.hidden = false));
}

// Install button: the store listing wins, then GitHub releases, else "coming soon".
const download = document.querySelector('[data-download]');
const installUrl = SITE.chromeStoreUrl || (SITE.github && `https://github.com/${SITE.github}/releases/latest`);
if (download && installUrl) {
  external(download, installUrl);
  download.classList.remove('is-off');
  download.removeAttribute('aria-disabled');
  download.querySelector('span').textContent = SITE.chromeStoreUrl ? 'Add to Chrome' : 'Download from GitHub';
}
if (SITE.chromeStoreUrl) {
  for (const a of document.querySelectorAll('[data-cta]')) external(a, SITE.chromeStoreUrl);
  document.querySelectorAll('[data-manual]').forEach((el) => (el.hidden = true));
}

const { ticker, address, chartUrl } = SITE.token;
const tokenBox = document.querySelector('[data-token]');
if (tokenBox && ticker && address) {
  tokenBox.querySelector('[data-token-label]').textContent = `$${ticker} contract`;
  tokenBox.querySelector('[data-token-addr]').textContent = address;
  tokenBox.querySelector('[data-token-copy]').dataset.copy = address;
  tokenBox.setAttribute('aria-label', `Official $${ticker} contract address`);
  if (chartUrl) external(tokenBox.querySelector('[data-token-chart]'), chartUrl);
  tokenBox.hidden = false;
}
const tokenLegal = document.querySelector('[data-token-legal]');
if (tokenLegal && ticker && address) {
  const code = document.createElement('code');
  code.textContent = address;
  tokenLegal.append(`Official $${ticker} contract: `, code, '. This is the only official address.');
  tokenLegal.hidden = false;
}

for (const btn of document.querySelectorAll('.copy-btn')) {
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Select & copy';
    }
    setTimeout(() => (btn.textContent = 'Copy'), 1600);
  });
}

const year = document.querySelector('[data-year]');
if (year) year.textContent = String(new Date().getFullYear());

// The nav pill tightens a little once the page scrolls.
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Soft highlight: follows the hovered link, otherwise the section in view.
const links = [...document.querySelectorAll('.nav-links a')];
const blob = document.querySelector('.nav-blob');
let activeLink = null;
function moveBlob(a) {
  if (!a) {
    blob.classList.remove('on');
    return;
  }
  blob.style.left = `${a.offsetLeft}px`;
  blob.style.width = `${a.offsetWidth}px`;
  blob.classList.add('on');
}
function setActive(a) {
  activeLink = a;
  links.forEach((l) => l.classList.toggle('active', l === a));
  moveBlob(a);
}
for (const a of links) {
  a.addEventListener('mouseenter', () => moveBlob(a));
  a.addEventListener('focus', () => moveBlob(a));
  a.addEventListener('click', () => setActive(a));
}
document.querySelector('.nav-links').addEventListener('mouseleave', () => moveBlob(activeLink));
if ('IntersectionObserver' in window) {
  // On /privacy the links are "/#how" etc., so take the id from the hash.
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) setActive(byId.get(e.target.id) || null);
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const id of [...byId.keys(), 'top']) {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  }
}

// Fade sections in as they enter the viewport.
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('in'));
}

// ---- Hero demo: price ticks, tap Long, sheet opens, order fills, toast. ----
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pxEls = document.querySelectorAll('[data-px]');
const posEl = document.querySelector('[data-pos]');
const longPill = document.querySelector('[data-long]');
const sheet = document.getElementById('demo-sheet');
const submit = document.querySelector('[data-submit]');
const toast = document.getElementById('demo-toast');

const SIZE = 5.34;
let price = 46.81;
let entry = null;

const usd = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function render() {
  for (const el of pxEls) el.textContent = usd(price);
  if (entry != null) {
    const pnl = (price - entry) * SIZE;
    posEl.textContent = `Long ${pnl >= 0 ? '+' : '-'}${usd(Math.abs(pnl))}`;
  }
}

if (!sheet) {
  // Not the home page (e.g. /privacy): no demo to run.
} else if (reduceMotion) {
  sheet.classList.add('open');
} else {
  setInterval(() => {
    // Drift upward, more so while the demo position is open, so it shows a profit.
    const bias = entry != null ? 0.25 : 0.45;
    price = Math.max(40, price * (1 + (Math.random() - bias) * 0.0016));
    render();
  }, 1100);

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  (async function loop() {
    for (;;) {
      await wait(1500);
      longPill.classList.add('press');
      await wait(220);
      longPill.classList.remove('press');
      sheet.classList.add('open');
      await wait(1700);
      submit.classList.add('press');
      await wait(160);
      submit.classList.remove('press');
      submit.classList.add('busy');
      await wait(900);
      submit.classList.remove('busy');
      sheet.classList.remove('open');
      entry = price * 0.9995; // fill a touch below the next tick, as a market buy would look
      toast.textContent = `Bought ${SIZE} HYPE at ${usd(entry)}`;
      toast.classList.add('show');
      posEl.hidden = false;
      render();
      await wait(2600);
      toast.classList.remove('show');
      await wait(4200);
      posEl.hidden = true;
      entry = null;
    }
  })();
}
