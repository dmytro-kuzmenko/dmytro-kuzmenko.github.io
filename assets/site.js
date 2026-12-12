/* Shared behaviour for all pages. Every block no-ops if its elements are absent. */

/* Theme toggle: light <-> dark.
   No stored preference means "follow the OS", which the CSS handles on its own;
   the first click resolves that into an explicit choice. Icons swap in CSS. */
(function() {
  const media = window.matchMedia('(prefers-color-scheme: dark)');

  function stored() {
    try {
      const t = localStorage.getItem('theme');
      return (t === 'light' || t === 'dark') ? t : null;
    } catch (e) { return null; }
  }

  function effective() {
    return document.documentElement.getAttribute('data-theme') || stored() || (media.matches ? 'dark' : 'light');
  }

  function paintButton() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const next = effective() === 'dark' ? 'light' : 'dark';
    btn.title = 'Switch to ' + next + ' theme';
    btn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
  }

  document.addEventListener('DOMContentLoaded', function() {
    paintButton();
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', function() {
        const next = effective() === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) {}
        paintButton();
      });
    }
    media.addEventListener('change', function() { if (!stored()) paintButton(); });
  });
})();

/* Mobile nav */
document.addEventListener('DOMContentLoaded', function() {
  const toggle = document.getElementById('nav-toggle');
  const links = document.getElementById('nav-links');
  if (!toggle || !links) return;
  toggle.addEventListener('click', function() {
    const isOpen = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
  links.querySelectorAll('a').forEach(function(a) {
    a.addEventListener('click', function() {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
});

/* Active nav on scroll (only meaningful on pages with in-page section links).
   Active = the lowest row of sections whose top has passed a line 20% down the
   viewport. Sections side by side share a top, so they light up together.
   At the page bottom the last visible row wins, even if it never reached the line. */
document.addEventListener('DOMContentLoaded', function() {
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const navLinks = document.querySelectorAll('.nav-right a[href^="#"]');
  if (!sections.length || !navLinks.length) return;

  function update() {
    const vh = window.innerHeight;
    const line = vh * 0.2;
    const atBottom = vh + window.scrollY >= document.documentElement.scrollHeight - 2;
    const tops = sections.map(function(s) { return s.getBoundingClientRect().top; });

    let rowTop = -Infinity;
    tops.forEach(function(top) {
      if ((top <= line || (atBottom && top < vh)) && top > rowTop) rowTop = top;
    });

    const active = new Set();
    tops.forEach(function(top, i) {
      if (Math.abs(top - rowTop) < 2) active.add('#' + sections[i].id);
    });
    navLinks.forEach(function(link) {
      link.classList.toggle('active', active.has(link.getAttribute('href')));
    });
  }

  let ticking = false;
  window.addEventListener('scroll', function() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function() { ticking = false; update(); });
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
});

/* BibTeX toggles (one open at a time) and copy buttons */
document.addEventListener('click', function(e) {
  const btn = e.target.closest('.bib-toggle');
  if (!btn) return;
  const box = document.getElementById(btn.dataset.bibId);
  if (!box) return;
  const willOpen = !box.classList.contains('open');
  document.querySelectorAll('.bib-box.open').forEach(function(b) { b.classList.remove('open'); });
  document.querySelectorAll('.bib-toggle').forEach(function(b) { b.setAttribute('aria-expanded', 'false'); });
  if (willOpen) {
    box.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
  }
});

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).catch(function() { return legacyCopy(text); });
  }
  return legacyCopy(text);
}
function legacyCopy(text) {
  return new Promise(function(resolve, reject) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    ok ? resolve() : reject(new Error('copy failed'));
  });
}

document.addEventListener('click', function(e) {
  const btn = e.target.closest('.copy-btn');
  if (!btn) return;
  const code = btn.parentElement.querySelector('pre');
  if (!code) return;
  const label = btn.querySelector('span');
  copyText(code.textContent).then(function() {
    btn.classList.add('copied');
    if (label) label.textContent = 'Copied';
    btn.querySelector('use').setAttribute('href', '#i-check');
    setTimeout(function() {
      btn.classList.remove('copied');
      if (label) label.textContent = 'Copy';
      btn.querySelector('use').setAttribute('href', '#i-copy');
    }, 1600);
  }).catch(function() {
    const range = document.createRange();
    range.selectNodeContents(code);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    if (label) label.textContent = 'Press Ctrl+C';
    setTimeout(function() { if (label) label.textContent = 'Copy'; }, 2400);
  });
});

/* Email reveal (hero and footer) */
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('.email-toggle').forEach(function(toggle) {
    const reveal = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!reveal) return;
    toggle.addEventListener('click', function() {
      if (reveal.hasAttribute('hidden')) {
        reveal.textContent = (toggle.dataset.user || '') + ' at ' + (toggle.dataset.domain || '');
        reveal.removeAttribute('hidden');
        toggle.setAttribute('aria-expanded', 'true');
      } else {
        reveal.setAttribute('hidden', '');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  });
});
