// Thomas Eïto — portfolio : script commun à toutes les pages (aucune dépendance).
(() => {
  const html = document.documentElement;
  const reduce = html.classList.contains('reduce');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const EN = html.lang === 'en';
  const T = (fr, en) => (EN ? en : fr);
  // couleur des points = couleur du texte (change avec le mode clair)
  let ink = getComputedStyle(html).getPropertyValue('--text').trim();
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, in: false };
  addEventListener('pointermove', e => {
    const now = performance.now(), dt = Math.max(now - (mouse.t || now - 16), 1);
    mouse.vx = (e.clientX - mouse.x) / dt; mouse.vy = (e.clientY - mouse.y) / dt;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = now; mouse.in = true;
  }, { passive: true });
  // un lecteur intégré (Spotify) ne renvoie aucun évènement à la page quand la souris y entre :
  // si la page ne reçoit plus rien alors que la souris filait vers le lecteur, on considère qu'elle y est entrée
  const frames = $$('iframe');
  if (frames.length) (function watchFrames() {
    requestAnimationFrame(watchFrames);
    if (!mouse.in || performance.now() - mouse.t < 50) return;
    const px = mouse.x + (mouse.vx || 0) * 60, py = mouse.y + (mouse.vy || 0) * 60;
    for (const f of frames) {
      const r = f.getBoundingClientRect();
      if (px >= r.left - 2 && px <= r.right + 2 && py >= r.top - 2 && py <= r.bottom + 2) { mouse.in = false; break; }
    }
  })();
  document.addEventListener('pointerleave', () => { mouse.in = false; });
  // un lecteur intégré (Spotify) prend la souris : le curseur du site disparaît, il revient dès qu'on ressort
  document.addEventListener('mouseout', e => { if (!e.relatedTarget) mouse.in = false; });
  document.addEventListener('mouseover', e => { if (e.target.tagName === 'IFRAME') mouse.in = false; });

  // ── Titres découpés en lettres (animées ligne par ligne) ─────
  // <h1 data-split>Ligne 1<br>Ligne 2</h1> : chaque <br> = une ligne masquée
  $$('[data-split]').forEach(el => {
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    let i = 0;
    const lines = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = lines.map(l => {
      const tmp = document.createElement('div');
      tmp.innerHTML = l;
      const out = [...tmp.childNodes].map(n => {
        // un mot = un bloc insécable ; on ne passe à la ligne qu'entre deux mots
        const chars = n.textContent.split(/( +)/).map(wd => /^ +$/.test(wd) ? ' ' : wd ? `<span class="wd">${[...wd].map(c => `<span class="ch" style="--i:${i++}">${c}</span>`).join('')}</span>` : '').join('');
        return n.nodeType === 1 ? `<span class="${n.className}">${chars}</span>` : chars;
      }).join('');
      return `<span class="ln" aria-hidden="true">${out}</span>`;
    }).join('');
    el.setAttribute('aria-label', label);
    el.classList.add('split');
  });

  // ── Titres pleine largeur : la taille s'ajuste pour remplir exactement la ligne ─
  const fit = () => $$('[data-fit]').forEach(el => {
    el.style.fontSize = '100px';
    el.style.fontSize = 100 * el.parentElement.clientWidth / el.scrollWidth + 'px';
  });
  document.fonts.ready.then(fit);
  addEventListener('resize', fit);

  // ── Apparition au défilement ─────────────────────────────────
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  const watch = () => $$('.rv, .split:not([data-hold]), .clip-in').forEach(el => io.observe(el));

  // ── Préchargement (accueil) : compteur 000 → 100 puis le panneau remonte ─
  const loader = document.querySelector('.loader');
  const start = () => { $$('[data-hold]').forEach(el => el.classList.add('in')); watch(); };
  if (loader && !html.classList.contains('seen') && !reduce) {
    const count = loader.querySelector('.loader-count');
    const t0 = performance.now(), MIN = 1900;
    let loaded = false;
    Promise.all([document.fonts.ready, new Promise(r => addEventListener('load', r, { once: true }))]).then(() => { loaded = true; });
    setTimeout(() => { loaded = true; }, 5000); // ne jamais bloquer le visiteur
    (function tick(now) {
      let p = Math.min((now - t0) / MIN, 1);
      if (!loaded) p = Math.min(p, .9);
      const v = Math.round((1 - Math.pow(1 - p, 3)) * 100);
      count.textContent = count.dataset.text = String(v).padStart(3, '0');
      loader.style.setProperty('--p', v / 100);
      if (v < 100) return requestAnimationFrame(tick);
      sessionStorage.setItem('seen', '1');
      setTimeout(() => { loader.classList.add('done'); setTimeout(start, 350); }, 250);
    })(t0);
  } else setTimeout(start, html.classList.contains('from-link') ? 350 : 0);

  // ── Défilement animé vers les ancres (lent au départ et à l'arrivée) ─
  let scrollAnim;
  const stopScroll = () => cancelAnimationFrame(scrollAnim);
  addEventListener('wheel', stopScroll, { passive: true });     // la molette ou le doigt reprend la main
  addEventListener('touchstart', stopScroll, { passive: true });
  const scrollToY = y => {
    stopScroll();
    if (reduce) return scrollTo(0, y);
    const from = scrollY, d = y - from, dur = Math.min(1800, 700 + Math.abs(d) * .25), t0 = performance.now();
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const step = now => {
      const t = Math.min((now - t0) / dur, 1);
      scrollTo(0, from + d * ease(t));
      if (t < 1) scrollAnim = requestAnimationFrame(step);
    };
    scrollAnim = requestAnimationFrame(step);
  };

  // ── Menu plein écran ─────────────────────────────────────────
  const menu = document.querySelector('.menu'), menuBtn = document.querySelector('.menu-btn');
  if (menu && menuBtn) {
    const num = menu.querySelector('.menu-num');
    const setNum = t => { if (num.dataset.shape !== t) { num.dataset.shape = t; num.rebuild && num.rebuild(); } };
    const toggleMenu = open => {
      menu.classList.toggle('open', open);
      html.classList.toggle('menu-open', open);
      menu.setAttribute('aria-hidden', !open);
      menuBtn.setAttribute('aria-expanded', open);
      menuBtn.querySelector('span').textContent = open ? T('Fermer', 'Close') : 'Menu';
      if (open) { setNum('TE'); num.rebuild && num.rebuild(); }
    };
    menuBtn.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
    addEventListener('keydown', e => { if (e.key === 'Escape') toggleMenu(false); });
    $$('.menu-list li', menu).forEach(li => {
      const a = li.querySelector('a');
      a.addEventListener('pointerenter', () => { menu.classList.add('hovering'); li.classList.add('on'); setNum(a.dataset.num); });
      a.addEventListener('pointerleave', () => { menu.classList.remove('hovering'); li.classList.remove('on'); });
      a.addEventListener('click', () => toggleMenu(false));
    });
  }

  // ── Retour à la même position après un changement de langue ─
  const langPos = sessionStorage.getItem('lang-pos');
  if (langPos) {
    sessionStorage.removeItem('lang-pos');
    history.scrollRestoration = 'manual';
    const [i, f] = JSON.parse(langPos);
    const go = () => { const b = $$('main > *, body > .contact')[i]; if (b) scrollTo(0, b.getBoundingClientRect().top + scrollY + f * b.offsetHeight); };
    go(); document.fonts.ready.then(go); addEventListener('load', () => setTimeout(go, 50));
  }

  // ── Rideau entre les pages du portfolio ──────────────────────
  const curtain = document.querySelector('.curtain');
  if (html.classList.contains('from-link')) {
    sessionStorage.removeItem('curtain');
    requestAnimationFrame(() => requestAnimationFrame(() => curtain.classList.add('leave')));
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || reduce || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname && url.hash) {
      const target = url.hash === '#top' ? document.body : document.querySelector(url.hash);
      if (!target) return;
      e.preventDefault();
      scrollToY(target === document.body ? 0 : target.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0));
      return;
    }
    if (url.origin !== location.origin || !url.pathname.endsWith('.html') && !url.pathname.endsWith('/') || url.href.split('#')[0] === location.href.split('#')[0]) return;
    e.preventDefault();
    sessionStorage.setItem('curtain', '1');
    // FR <-> EN : on retrouve la même section, au même endroit, sur la page traduite
    if (a.closest('.dock-seg')) {
      const blocks = $$('main > *, body > .contact');
      const i = blocks.findIndex(b => b.getBoundingClientRect().bottom > 0);
      const b = blocks[i];
      if (b) sessionStorage.setItem('lang-pos', JSON.stringify([i, -b.getBoundingClientRect().top / b.offsetHeight]));
    }
    // bouton retour : revient à la page précédente du portfolio si on en vient, sinon à la liste des projets
    const back = a.hasAttribute('data-back') && document.referrer.startsWith(location.origin) && history.length > 1;
    curtain.classList.remove('leave');
    curtain.classList.add('cover');
    setTimeout(() => { if (back) history.back(); else location.href = url.href; }, 600);
  });
  // retour arrière depuis le cache du navigateur : la page revient encore couverte, le rideau finit sa course
  // (avant on le retirait d'un coup : seule la première moitié de l'animation se voyait)
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    sessionStorage.removeItem('curtain');
    if (curtain.classList.contains('cover')) curtain.classList.add('leave');
    else curtain.className = 'curtain';
  });

  // ── Logo TE en couleur inversée (comme le curseur) ──────────────
  // la barre fixe isole ses enfants du fond : le mode « différence » doit vivre hors d'elle. Le logo d'origine
  // garde sa place (invisible), une copie fixe posée au même endroit est le vrai lien.
  const logo = document.querySelector('.nav .nav-logo');
  if (logo) {
    const fx = logo.cloneNode(true);
    fx.classList.add('nav-logo-fx');
    document.body.append(fx);
    logo.classList.add('nav-logo-ghost');
    const place = () => { const r = logo.getBoundingClientRect(); fx.style.left = r.left + 'px'; fx.style.top = r.top + 'px'; };
    place(); addEventListener('resize', place); document.fonts.ready.then(place);
  }

  // ── Curseur : un point qui suit la souris et disparaît sur les boutons ─
  if (fine && !reduce) {
    html.classList.add('has-cursor');
    const c = document.createElement('div');
    c.className = 'cursor';
    document.body.append(c);
    let cx = mouse.x, cy = mouse.y;
    (function loop() {
      cx += (mouse.x - cx) * .22; cy += (mouse.y - cy) * .22;
      c.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      c.classList.toggle('on', mouse.in);
      requestAnimationFrame(loop);
    })();
    document.addEventListener('pointerover', e => {
      c.classList.toggle('hide', !!e.target.closest('[data-magnetic]'));
    });
  }

  // ── Boutons aimantés : le remplissage part de là où la souris entre ─
  $$('[data-magnetic]').forEach(b => {
    const inner = b.querySelector('span');
    const pos = e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--x', e.clientX - r.left + 'px');
      b.style.setProperty('--y', e.clientY - r.top + 'px');
      return r;
    };
    b.addEventListener('pointerenter', e => { pos(e); b.classList.add('hover'); });
    b.addEventListener('pointermove', e => {
      if (!fine || reduce) return;
      const r = b.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      b.style.transform = `translate(${dx * .25}px, ${dy * .35}px)`;
      if (inner) inner.style.transform = `translate(${dx * .12}px, ${dy * .18}px)`;
    });
    b.addEventListener('pointerleave', e => {
      pos(e); b.classList.remove('hover');
      b.style.transform = '';
      if (inner) inner.style.transform = '';
    });
  });

  // ── Formes en points (trame) qui s'écartent de la souris ─────
  // <canvas class="dots" data-shape="circle"> ou data-shape="TEXTE"
  // images des formes : chemins relatifs à la racine du site (même depuis /en/)
  const root = new URL('..', document.querySelector('script[src$="main.js"]').src);
  const imgs = {}, loading = {};
  const loadImg = src => loading[src] || (loading[src] = new Promise(r => {
    const im = new Image();
    im.onload = () => { imgs[src] = im; r(); };
    im.src = new URL(src, root).href;
  }));
  $$('canvas.dots').forEach(cv => {
    const ctx = cv.getContext('2d');
    let pts = [], buckets = [], w, h, dpr, gap;
    const build = () => {
      const shape = cv.dataset.shape || 'circle';
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = cv.clientWidth; h = cv.clientHeight;
      if (!w || !h) { pts = []; return; } // canvas caché (aperçus sur mobile)
      cv.width = w * dpr; cv.height = h * dpr;
      const full = !!cv.closest('.pn-img'); // petit aperçu : le logo remplit tout le cadre, centré
      gap = full ? 5 : shape === 'blackhole' ? (w < 700 ? 4 : 5) : /^(img|inv):/.test(shape) ? (w < 700 ? 6 : 7) : (w < 700 ? 8 : 10);
      const off = document.createElement('canvas');
      off.width = w; off.height = h;
      const o = off.getContext('2d', { willReadFrequently: true });
      if (shape === 'blackhole') {
        // trou noir façon Interstellar : anneau de lumière déviée autour de l'ombre, disque d'accrétion aplati
        // qui passe devant, côté gauche plus lumineux (effet Doppler). Cadré comme l'image de référence : grand, à droite,
        // un peu rogné par le bord, le disque traverse l'écran vers la gauche
        const small = w < 700;
        const x = small ? w * .7 : w * .84, y = small ? h * .3 : h * .36;
        const S = Math.min(w * (small ? .24 : .15), h * (small ? .12 : .28)), tilt = -.2, flat = .16;
        const rnd = i => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; // pseudo-hasard fixe : mêmes stries à chaque rendu
        // halo de lumière déviée (l'arrière du disque, ramené autour de l'ombre)
        const halo = o.createRadialGradient(x, y, S, x, y, S * 1.75);
        halo.addColorStop(0, '#fff'); halo.addColorStop(.18, 'rgba(255,255,255,.85)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
        o.fillStyle = halo; o.beginPath(); o.arc(x, y, S * 1.75, 0, 7); o.fill();
        // disque d'accrétion : bandes concentriques d'intensité irrégulière (les stries)
        const disk = (a0, a1) => {
          o.save(); o.translate(x, y); o.rotate(tilt); o.scale(1, flat);
          for (let i = 0; i < 26; i++) {
            const r = S * (1.12 + i * .14);
            o.beginPath(); o.arc(0, 0, r, a0, a1);
            o.lineWidth = S * .14; o.strokeStyle = `rgba(255,255,255,${(1 - i / 26) * (.35 + .65 * rnd(i + 1))})`; o.stroke();
          }
          o.restore();
        };
        disk(Math.PI, Math.PI * 2);
        // l'ombre : un disque vide, cerné du fin anneau de photons
        o.globalCompositeOperation = 'destination-out';
        o.beginPath(); o.arc(x, y, S, 0, 7); o.fill();
        o.globalCompositeOperation = 'source-over';
        o.strokeStyle = '#fff'; o.lineWidth = Math.max(2, S * .05); o.beginPath(); o.arc(x, y, S * 1.03, 0, 7); o.stroke();
        disk(0, Math.PI);
        // effet Doppler : la gauche (matière qui vient vers nous) plus lumineuse que la droite
        const dop = o.createLinearGradient(x - S * 4.6, 0, x + S * 2, 0);
        dop.addColorStop(0, '#fff'); dop.addColorStop(.45, '#fff'); dop.addColorStop(1, 'rgba(255,255,255,.45)');
        o.globalCompositeOperation = 'destination-in'; o.fillStyle = dop; o.fillRect(0, 0, w, h);
        o.globalCompositeOperation = 'source-over';
      } else if (/^(img|inv):/.test(shape)) {
        // une image (logo) convertie en trame : le clair devient des points (inv: le sombre, pour un logo sur fond blanc)
        const src = shape.slice(4), im = imgs[src];
        if (!im) { loadImg(src).then(build); return; }
        const small = w < 700, bw = full ? w * .9 : w * (small ? .8 : .56), bh = full ? h * .9 : h * (small ? .3 : 1.05);
        const k = Math.min(bw / im.width, bh / im.height), iw = im.width * k, ih = im.height * k;
        const ix = small || full ? (w - iw) / 2 : w * .96 - iw, iy = full ? (h - ih) / 2 : h * (small ? .2 : .5) - ih / 2;
        o.drawImage(im, ix, iy, iw, ih);
        const d = o.getImageData(0, 0, w, h);
        for (let i = 0; i < d.data.length; i += 4) {
          let l = (d.data[i] * .3 + d.data[i + 1] * .59 + d.data[i + 2] * .11) / 255;
          if (shape.startsWith('inv')) l = d.data[i + 3] ? 1 - l : 0;
          d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
          d.data[i + 3] = Math.max(0, l - .08) / .92 * d.data[i + 3];
        }
        o.putImageData(d, 0, 0);
      } else if (shape === 'circle') {
        // sphère éclairée en haut à gauche, placée à droite du héros
        const r = Math.min(w, h) * (w < 700 ? .42 : .46), x = w < 700 ? w * .62 : w * .7, y = h * .45;
        const g = o.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r);
        g.addColorStop(0, '#fff'); g.addColorStop(.75, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        o.fillStyle = g; o.beginPath(); o.arc(x, y, r, 0, 7); o.fill();
      } else {
        const fit = cv.matches('.menu-num, .footer-te'), left = cv.classList.contains('footer-te'); // footer : TE calé à gauche
        const top = !full && !fit && w < 700; // mobile : le texte passe au-dessus du titre, centré
        let size = top ? Math.min(h * .34, w * 1.1 / Math.max(shape.length, 1)) : Math.min(h * .8, w * 1.5 / Math.max(shape.length, 1));
        const font = () => { o.font = `${size}px "Anton", Impact, sans-serif`; return o.measureText(shape); };
        let m = font();
        // menu : les chiffres remplissent tout le cadre (même hauteur que la liste)
        if (fit) { size *= Math.min(h * .97 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), w * .98 / m.width); m = font(); }
        o.textAlign = full || top ? 'center' : left ? 'left' : 'right'; o.textBaseline = fit ? 'alphabetic' : 'middle';
        const g = o.createLinearGradient(0, h * .1, 0, h * .9);
        g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,.25)');
        o.fillStyle = g;
        o.fillText(shape, full || top ? w / 2 : left ? w * .01 : w * .98, fit ? (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 : top ? h * .26 : h * .58);
      }
      const data = o.getImageData(0, 0, w, h).data;
      pts = [];
      for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) {
        const a = data[((y | 0) * w + (x | 0)) * 4 + 3] / 255 * data[((y | 0) * w + (x | 0)) * 4] / 255;
        if (a > .04) pts.push({ x, y, ox: x, oy: y, a });
      }
      cv._n = pts.length; base = null;
      buckets = Array.from({ length: 8 }, () => []);
      pts.forEach(p => { p.r = Math.pow(p.a, shape === 'blackhole' ? 1 : 1.4) * gap * (shape === 'blackhole' ? .6 : .44); p.ph = p.ox * .012 + p.oy * .008; buckets[Math.min(7, p.a * 8 | 0)].push(p); });
    };
    let visible = true, base, baseInk, dirty;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
    const draw = t => {
      requestAnimationFrame(draw);
      if (!visible || !pts.length || cv.closest('.menu:not(.open)')) return;
      const r = cv.getBoundingClientRect();
      let mx = mouse.x - r.left, my = mouse.y - r.top;
      const R = 130, box = cv.parentElement;
      if (box.classList.contains('pn-img')) {
        // logo penché : la souris passe dans le repère du canvas tourné (le rect ci-dessus est la boîte englobante)
        const m = new DOMMatrix(getComputedStyle(box).transform), k = Math.hypot(m.a, m.b) || 1;
        const dx = mx - r.width / 2, dy = my - r.height / 2;
        mx = (dx * m.a + dy * m.b) / k / k + w / 2; my = (-dx * m.b + dy * m.a) / k / k + h / 2;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const near = mouse.in && !reduce && mx > -R && my > -R && mx < w + R && my < h + R;
      const move = p => {
        let tx = p.ox, ty = p.oy;
        if (near) {
          const dx = p.ox - mx, dy = p.oy - my;
          if (dx < R && dx > -R && dy < R && dy > -R) {
            const d = Math.hypot(dx, dy);
            if (d < R) { const f = (1 - d / R) ** 2 * 38; tx += dx / (d || 1) * f; ty += dy / (d || 1) * f; }
          }
        }
        p.x += (tx - p.x) * .12; p.y += (ty - p.y) * .12;
        if (tx === p.ox && ty === p.oy && Math.abs(p.x - tx) < .15 && Math.abs(p.y - ty) < .15) { p.x = tx; p.y = ty; }
      };
      // un seul tracé par niveau de transparence (8 au lieu de milliers)
      const paint = (c, keep, rad) => {
        c.fillStyle = ink;
        for (let b = 0; b < 8; b++) {
          c.globalAlpha = .25 + (b + .5) / 8 * .6;
          c.beginPath();
          for (const p of buckets[b]) if (keep(p)) { const r = rad(p); c.moveTo(p.x + r, p.y); c.arc(p.x, p.y, r, 0, 6.2832); }
          c.fill();
        }
        c.globalAlpha = 1;
      };
      if (pts.length < 4000) {
        // petite trame : tout est redessiné, avec la respiration des points
        ctx.clearRect(0, 0, w, h);
        pts.forEach(move);
        paint(ctx, () => true, p => Math.max(.6, p.r * (reduce ? 1 : .85 + .15 * Math.sin(t / 900 + p.ph))));
        return;
      }
      // grande trame (trou noir, ~13 000 points) : tout redessiner coûtait ~28 ms par image.
      // On garde une image fixe de la trame au repos, et on ne redessine que la zone des points qui bougent.
      if (!base || baseInk !== ink) {
        base = document.createElement('canvas'); base.width = w * dpr; base.height = h * dpr;
        const b = base.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
        pts.forEach(p => { p.x = p.ox; p.y = p.oy; });
        paint(b, () => true, p => Math.max(.6, p.r));
        baseInk = ink; dirty = true;
      }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of pts) {
        if (!near && p.x === p.ox && p.y === p.oy) continue;
        move(p);
        if (p.x !== p.ox || p.y !== p.oy) {
          x0 = Math.min(x0, p.x, p.ox); x1 = Math.max(x1, p.x, p.ox);
          y0 = Math.min(y0, p.y, p.oy); y1 = Math.max(y1, p.y, p.oy);
        }
      }
      if (x1 < x0 && !dirty) return; // rien ne bouge : rien à dessiner
      ctx.clearRect(0, 0, w, h);
      if (x1 < x0) { ctx.drawImage(base, 0, 0, w, h); dirty = false; return; }
      x0 -= gap; y0 -= gap; x1 += gap; y1 += gap;
      // l'image fixe partout sauf dans la zone qui bouge…
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip('evenodd');
      ctx.drawImage(base, 0, 0, w, h); ctx.restore();
      // …où l'on redessine les points (et leurs voisins qui débordent sur la zone)
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
      paint(ctx, p => p.ox > x0 - gap && p.ox < x1 + gap && p.oy > y0 - gap && p.oy < y1 + gap, p => Math.max(.6, p.r));
      ctx.restore();
      dirty = true;
    };
    cv.rebuild = build;
    document.fonts.ready.then(() => { build(); requestAnimationFrame(draw); });
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (cv.clientWidth !== w || Math.abs(cv.clientHeight - h) > 120) build(); }, 200); }); // évite de reconstruire à chaque défilement mobile (barre d'adresse)
  });

  // ── Projets : défilement horizontal épinglé (grand écran seulement) ─
  const hs = document.querySelector('.hscroll');
  if (hs) {
    const track = hs.querySelector('.hscroll-track'), bar = hs.querySelector('.hscroll-progress');
    const mq = matchMedia('(min-width: 900px)');
    const size = () => {
      html.classList.toggle('hs', mq.matches && !reduce);
      // le bloc garde sa hauteur naturelle et se centre dans l'écran pendant qu'il est épinglé :
      // avant et après, il est séparé des autres blocs comme n'importe quelle section
      const st = hs.querySelector('.hscroll-sticky');
      hs.style.setProperty('--hs-top', Math.max(0, (innerHeight - st.offsetHeight) / 2) + 'px');
      hs.style.height = html.classList.contains('hs') ? track.scrollWidth - innerWidth + st.offsetHeight + 'px' : '';
      move();
    };
    const move = () => {
      if (!html.classList.contains('hs')) { track.style.transform = ''; return; }
      const st = hs.querySelector('.hscroll-sticky'), top = parseFloat(hs.style.getPropertyValue('--hs-top')) || 0;
      const max = hs.offsetHeight - st.offsetHeight;
      const p = Math.min(Math.max((top - hs.getBoundingClientRect().top) / max, 0), 1);
      track.style.transform = `translate3d(${-p * (track.scrollWidth - innerWidth)}px, 0, 0)`;
      bar.style.setProperty('--p', p);
    };
    addEventListener('scroll', move, { passive: true });
    // mobile : les cartes se font glisser au doigt, la barre montre la part déjà vue
    const swipe = () => { if (!html.classList.contains('hs')) bar.style.setProperty('--p', (track.scrollLeft + track.clientWidth) / track.scrollWidth); };
    track.addEventListener('scroll', swipe, { passive: true });
    addEventListener('resize', swipe); swipe();
    addEventListener('resize', size);
    addEventListener('load', size);
    size();
  }

  // ── Bandeau : tourne seul, plus vite quand on descend, moins vite quand on remonte ─
  $$('.marquee-track').forEach(track => {
    let x = 0, last = scrollY, boost = 0, prev = performance.now();
    const BASE = 60; // px par seconde à l'arrêt
    (function loop(now) {
      const dt = Math.min((now - prev) / 1000, .1); prev = now;
      const dy = scrollY - last; last = scrollY;
      boost += (dy * 6 - boost) * .1; // vitesse du défilement, lissée
      const speed = Math.max(BASE * .2, BASE + boost * 4);
      if (!reduce) x = (x - speed * dt) % (track.scrollWidth / 2);
      track.style.transform = `translate3d(${x}px, 0, 0)`;
      requestAnimationFrame(loop);
    })(prev);
  });

  // ── Parcours : l'année change de 2024 à 2027 avec le scroll ──
  // l'année reste fixée à gauche, les diplômes défilent à droite : celui au centre de l'écran donne l'année
  $$('.years').forEach(sec => {
    const roll = sec.querySelector('.years-roll'), items = $$('.years-item', sec);
    const update = () => {
      let k = 0, best = Infinity;
      items.forEach((li, i) => {
        const r = li.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight / 2);
        if (d < best) { best = d; k = i; }
      });
      roll.style.transform = `translateY(${-k * 1.3}em)`;
      items.forEach((li, i) => li.classList.toggle('on', i === k));
    };
    addEventListener('scroll', update, { passive: true });
    update();
  });

  // ── Texte qui s'allume mot par mot au défilement ─────────────
  $$('[data-scrub]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    const words = $$('.w', el);
    const update = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(Math.max((innerHeight * .85 - r.top) / (r.height + innerHeight * .35), 0), 1);
      const n = reduce ? words.length : Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('lit', i < n));
    };
    addEventListener('scroll', update, { passive: true });
    update();
  });

  // ── Barre du bas : mode clair / sombre et langue ────────────
  const themeBtns = $$('[data-theme]');
  const setTheme = t => {
    html.classList.toggle('light', t === 'light');
    themeBtns.forEach(b => { b.classList.toggle('on', b.dataset.theme === t); b.setAttribute('aria-pressed', b.dataset.theme === t); });
    ink = getComputedStyle(html).getPropertyValue('--text').trim();
    try { localStorage.setItem('theme', t); } catch (e) {}
  };
  // changement de mode : le nouveau thème s'ouvre en cercle depuis le bouton cliqué
  themeBtns.forEach(b => b.addEventListener('click', e => {
    const t = b.dataset.theme;
    if (t === (html.classList.contains('light') ? 'light' : 'dark')) return;
    if (!document.startViewTransition || reduce) return setTheme(t);
    const x = e.clientX, y = e.clientY, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => setTheme(t)).ready.then(() => {
      html.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' });
    });
  }));
  themeBtns.forEach(b => { const on = b.dataset.theme === (html.classList.contains('light') ? 'light' : 'dark'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });

  // ── Copier l'e-mail (pour ceux qui n'ont pas de logiciel de mail) ─
  $$('[data-copy]').forEach(b => {
    const label = b.querySelector('span'), txt = label.textContent;
    b.addEventListener('click', () => navigator.clipboard.writeText(b.dataset.copy).then(() => {
      label.textContent = T('Copié !', 'Copied!');
      setTimeout(() => { label.textContent = txt; }, 2000);
    }, () => {}));
  });
  $$('.lang-' + (EN ? 'en' : 'fr')).forEach(a => a.classList.add('on'));

  // ── Vidéos : lecture seulement quand elles sont visibles ─────
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !reduce) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }), { threshold: .25 });
  $$('video').forEach(v => vio.observe(v));

  // ── Visionneuse : clic sur une image .zoom ───────────────────
  const zooms = $$('.zoom');
  if (zooms.length) {
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.innerHTML = '<img alt="">';
    document.body.append(dlg);
    dlg.addEventListener('click', () => dlg.close());
    zooms.forEach(img => img.addEventListener('click', () => {
      dlg.firstChild.src = img.currentSrc || img.src;
      dlg.firstChild.alt = img.alt;
      dlg.showModal();
    }));
  }

  // ── Heure de Bordeaux (barre du haut) ──────────────────────
  const clocks = $$('.nav-clock');
  const f = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  const tick = () => clocks.forEach(c => { c.textContent = f.format(new Date()); });
  tick(); setInterval(tick, 15000);
})();
