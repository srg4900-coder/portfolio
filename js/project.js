/*
  CASE STUDY — builds the whole page for ?project=<slug> from that
  project's entry in js/projects-data.js (field reference at the top of
  that file). project.html only holds an empty <main>.

  Page order:
    HERO      counter (from the portfolio order, js/order.js), title, hook,
              full-bleed image or video, Role + Disciplines, optional
              action button. Nothing else, so the top reads in a glance.
    STEPS     "01 Idea / 02 Friction / 03 Work" progress strip: sticky on
              desktop, slides in on scroll-up on phones (css/project.css)
    01 Idea, 02 Friction, 03 Work
              any section with no data is skipped entirely (and left out
              of the strip); Status "In Progress" renames Work to
              "Work So Far". Idea's images are loose papers (below).
    CREDITS   Duration, Award, Client, Course, Collaborators, Tools:
              whichever exist. Status isn't shown; it only drives
              "Work So Far" for In Progress projects.
    NEXT      next project's title + hero (loops last -> first), All Work,
              Contact

  IDEA PAPERS: Idea images are scattered like sheets on a table, sized to
  fill the section, tilted a little, overlapping (layoutPapers). Click a
  paper: it comes to the front (js/paper.js). Click the front paper again
  (or press Enter on any): it opens in the viewer. Mouse / trackpad can
  drag them anywhere inside the section (js/drag.js). Phones get a plain
  two-across stack where a tap opens the viewer. No captions: the images
  say what they are (the label still shows in the viewer).

  Images with no src render as grey "missing" boxes carrying their label,
  so unfinished projects show exactly what still needs an asset. Every
  real image opens in the shared viewer (js/viewer.js); each section is
  its own set for the arrow keys. Layout is the 8-column grid
  (css/tokens.css, css/project.css).
*/
(function () {
  var PROJECTS = window.PROJECTS || {};
  var ALIASES = window.PROJECT_ALIASES || {};
  var Order = window.PortfolioOrder || { ready: Promise.resolve(window.HOME_ORDER || []), link: function (u) { return u; } };

  var main = document.getElementById('case-study');
  if (!main) return;

  var slug = new URLSearchParams(window.location.search).get('project');
  if (slug && ALIASES[slug]) slug = ALIASES[slug];
  var data = slug && PROJECTS[slug];

  // ---------- helpers ----------
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  // the button's little mark, drawn as an icon: the arrow and play
  // characters (↗ ▶) turn into colour emoji on iPhones
  function actionIcon(name) {
    var path = name === 'play'
      ? '<path d="M4 2.5v11l9-5.5z" fill="currentColor"/>'
      : '<path d="M4.5 11.5l7-7M5.5 4.5h6v6" fill="none" stroke="currentColor" stroke-width="1.3"/>';
    var span = el('span', 'cs-action__arrow');
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16">' + path + '</svg>';
    return span;
  }
  function list(v) {
    if (Array.isArray(v)) return v.map(function (s) { return String(s).trim(); }).filter(Boolean);
    return v ? [String(v).trim()] : [];
  }
  // a field can be a string or a list; either way, '' when empty
  function text(v) { return list(v).join(', '); }
  function pad(n) { return String(n).padStart(2, '0'); }

  // DURATION RULE: a number and a unit ("3 days", "2 weeks", "1 year"), or
  // the one word "Ongoing". Plural is fixed automatically ("1 weeks" ->
  // "1 week"). Anything else returns null: it doesn't render, and the
  // console reminder below flags it.
  // A hyphen and trailing words are kept as written: '3-day group sprint'.
  var DURATION = /^(\d+)[\s-](day|week|month|year)s?(\s+[a-z ]+)?$/i;
  function duration(v) {
    var s = text(v);
    if (!s) return '';
    if (/^ongoing$/i.test(s)) return 'Ongoing';
    var m = s.match(DURATION);
    if (!m) return null;
    var n = Number(m[1]);
    if (m[3]) return s;
    return n + ' ' + m[2].toLowerCase() + (n === 1 ? '' : 's');
  }
  function projectUrl(s) { return Order.link('project.html?project=' + encodeURIComponent(s)); }

  // copy with inline links: [words](project:slug) links to another case
  // study, [words](https://...) opens a site in a new tab. Everything else
  // stays plain text (so [placeholders] without a (link) are untouched).
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  // the About page's letter roll (about.html rolling(), styles in
  // css/components.css): two stacked copies of the words take turns, the
  // shown one lifting away letter by letter as the other rises in
  function roll(a, words) {
    a.setAttribute('aria-label', words);
    var swap = a.appendChild(el('span', 'about__cta-swap'));
    swap.setAttribute('aria-hidden', 'true');
    function layer(cls) {
      var l = swap.appendChild(el('span', 'about__cta-layer' + cls));
      words.split('').forEach(function (ch, k) {
        var c = l.appendChild(el('span'));
        c.textContent = ch;
        c.style.setProperty('--i', k);
      });
      return l;
    }
    var showing = layer(''), waiting = layer(' is-below');
    function go() {
      var inn = waiting, out = showing;
      inn.classList.add('is-still', 'is-below');
      inn.classList.remove('is-above');
      inn.getBoundingClientRect();
      inn.classList.remove('is-still', 'is-below');
      out.classList.add('is-above');
      showing = inn;
      waiting = out;
    }
    a.addEventListener('mouseenter', go);
    a.addEventListener('mouseleave', go);
  }

  function richCopy(node, str) {
    var re = /\[([^\]]+)\]\(([^)\s]+)\)/g, last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) node.appendChild(document.createTextNode(str.slice(last, m.index)));
      var a = el('a', 'cs-inline-link');
      if (finePointer) roll(a, m[1]);
      else a.textContent = m[1];
      var target = m[2];
      if (/^project:/.test(target)) a.href = projectUrl(target.slice(8));
      else {
        a.href = target;
        if (/^https?:/.test(target)) { a.target = '_blank'; a.rel = 'noopener'; }
      }
      node.appendChild(a);
      last = re.lastIndex;
    }
    if (last < str.length) node.appendChild(document.createTextNode(str.slice(last)));
    return node;
  }
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // img, or a muted loop when the entry has `video` (src becomes the poster)
  function media(item, cls, eager) {
    var node;
    if (item.video) {
      node = document.createElement('video');
      node.src = item.video;
      if (item.src) node.poster = item.src;
      node.muted = true;
      node.defaultMuted = true;
      node.loop = true;
      node.playsInline = true;
      node.autoplay = !reduceMotion;
      node.preload = eager ? 'auto' : 'metadata';
      node.setAttribute('role', 'img');
      node.setAttribute('aria-label', item.alt || '');
    } else {
      node = document.createElement('img');
      node.src = item.src;
      node.alt = item.alt || '';
      node.loading = eager ? 'eager' : 'lazy';
      node.decoding = 'async';
    }
    node.className = cls;
    if (item.position) node.style.objectPosition = item.position;
    return node;
  }

  // grey box standing in for an asset that isn't in the folder yet
  function missing(label, cls) {
    var box = el('div', cls + ' is-missing');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Image to come: ' + (label || 'image'));
    box.appendChild(el('span', 'is-missing__tag text-label', 'Missing'));
    if (label) box.appendChild(el('span', 'is-missing__label text-label', label));
    return box;
  }

  // one labeled image that opens in the viewer (or a missing box).
  // The label is written twice and CSS picks one by input device:
  //   mouse / trackpad  -> inside the image, bottom-left, on hover only
  //                        (the caption under it is kept for screen readers
  //                        but not shown)
  //   touch (phone, tablet without a mouse) -> the caption under the image,
  //                        since there's no hover
  // A "View" word (top-right) shows on hover; the cursor stays the plain dot.
  function figure(item) {
    var fig = el('figure', 'cs-fig' + (item.large ? ' cs-fig--large' : '') +
      (item.cutout ? ' cs-fig--cutout' : '') + (item.contain ? ' cs-fig--contain' : ''));
    // ratio: this image keeps its own shape (no crop by the grid), even as
    // a large tile; the grid's rows size around it
    if (item.ratio) {
      fig.classList.add('cs-fig--own');
      fig.style.setProperty('--own-ratio', item.ratio);
    }
    // zoom: push the image in slightly from its centre to trim its edges
    if (item.zoom) fig.style.setProperty('--zoom', item.zoom);
    if (!item.src) {
      // the label is already printed inside the grey box
      fig.appendChild(missing(item.label, 'cs-fig__open'));
      return fig;
    }
    var open = el('button', 'cs-fig__open');
    open.setAttribute('data-cursor-solid', 'open');   // the dot grows, solid white: click to view (js/cursor.js)
    open.type = 'button';
    open.setAttribute('data-viewer', '');
    open.setAttribute('data-src', item.src);
    if (item.video) open.setAttribute('data-video', item.video);
    open.setAttribute('data-alt', item.alt || '');
    open.setAttribute('data-label', item.label || '');
    open.setAttribute('aria-label', 'View larger: ' + (item.alt || item.label || 'image'));
    var img = media(item, 'cs-fig__media');
    open.appendChild(img);
    // note: a small image pinned on top like a post-it (e.g. the
    // storyboard sketch on its final frame); decorative, the alt of the
    // main image describes the pair
    if (item.note) {
      var note = el('img', 'cs-fig__note');
      note.src = item.note;
      note.alt = '';
      note.loading = 'lazy';
      open.appendChild(note);
    }
    var icon = el('span', 'cs-fig__icon', item.video ? 'Play' : 'View');
    icon.setAttribute('aria-hidden', 'true');
    open.appendChild(icon);
    if (item.label) {
      var tag = el('span', 'cs-fig__overlay', item.label);
      tag.setAttribute('aria-hidden', 'true'); // the caption below carries it for screen readers
      open.appendChild(tag);
    }
    fig.appendChild(open);
    if (item.label) fig.appendChild(el('figcaption', 'cs-fig__label', item.label));
    if (!item.video && !item.cutout && !item.contain) matchContrast(img, fig);
    return fig;
  }

  // "Opposite color" text on the image: once it loads, measure how light the
  // two corners the words sit on are (bottom-left label, top-right View) and
  // switch that word to dark ink on a light corner; white stays on dark ones.
  function matchContrast(img, fig) {
    function corner(ctx, x, y) {
      var d = ctx.getImageData(x, y, 12, 8).data, sum = 0;
      for (var i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      return sum / (d.length / 4) / 255;
    }
    function run() {
      try {
        var c = document.createElement('canvas');
        c.width = 40; c.height = 40;
        var ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, 40, 40);
        fig.classList.toggle('is-light-bl', corner(ctx, 0, 32) > 0.62);
        fig.classList.toggle('is-light-tr', corner(ctx, 28, 0) > 0.62);
      } catch (e) { /* unreadable image: keep white text */ }
    }
    if (img.complete && img.naturalWidth) run();
    else img.addEventListener('load', run);
  }

  // ratio: optional per-section tile shape, e.g. '16 / 10' for film frames
  function figures(items, cls, ratio) {
    var wrap = el('div', cls);
    wrap.setAttribute('data-viewer-group', '');
    if (ratio) wrap.style.setProperty('--tile-ratio', ratio);
    items.forEach(function (item) { wrap.appendChild(figure(item)); });
    return wrap;
  }

  // ---------- 03 Work stages (work.groups) ----------
  // One block per brand: the brand name in the left column, a STAGE (one
  // large image or looping video, every stage the same shape) and, beside
  // it, the brand's projects as a list. Picking a project puts its images
  // on the stage and opens its copy and links.
  //   Thumbnails: a uniform row under the stage. On a computer they slide
  //   down into view while the pointer is over the stage (their space is
  //   kept, so nothing below moves); on touch screens they always show.
  //   Click a thumbnail (or press Left / Right while over the stage) to
  //   step; swipe on touch.
  //   Clicking the stage opens the full-size viewer on that project's set
  //   (js/viewer.js: arrows, Esc or a click outside closes).
  var stages = [], hoverStage = null;
  document.addEventListener('keydown', function (e) {
    if (document.documentElement.classList.contains('is-viewer-open')) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    var st = hoverStage;
    if (!st) stages.forEach(function (x) { if (x.root.contains(document.activeElement)) st = x; });
    if (!st || st.count() < 2) return;
    e.preventDefault();
    st.step(e.key === 'ArrowLeft' ? -1 : 1);
  });

  function isInstagram(l) { return !!(l && l.url && /instagram\.com\//.test(l.url)); }

  function brandStage(g) {
    var projects = (g.projects || [{ links: g.links, ratio: g.ratio, images: g.images, copy: g.copy }])
      .map(function (pr) { return { data: pr, imgs: usable(pr.images).filter(function (i) { return i.src; }) }; })
      .filter(function (pr) { return pr.imgs.length || text(pr.data.title); });

    var root = el('div', 'cs-stage');
    var frame = el('button', 'cs-stage__frame');
    frame.setAttribute('data-cursor-solid', 'open');
    frame.type = 'button';
    var thumbs = el('div', 'cs-stage__thumbs');
    var set = el('div', 'cs-stage__set');      // hidden: the viewer's set for the current project
    set.setAttribute('data-viewer-group', '');
    set.hidden = true;
    // under the stage: the thumbnails, and on the right the project's
    // Instagram post (the site's Instagram glyph; "View post" slides in
    // beside it on hover)
    var bar = el('div', 'cs-stage__bar');
    var ig = el('a', 'cs-ig');
    ig.target = '_blank';
    ig.rel = 'noopener';
    ig.setAttribute('aria-label', 'View the post on Instagram (opens in a new tab)');
    ig.appendChild(el('span', 'cs-ig__text text-label', 'View post'));
    var glyph = el('span', 'cs-ig__glyph');
    glyph.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle class="dot" cx="17.3" cy="6.7" r="1.1"/></svg>';
    ig.appendChild(glyph);
    bar.appendChild(thumbs);
    bar.appendChild(ig);
    root.appendChild(frame);
    root.appendChild(bar);
    root.appendChild(set);

    var list = el('div', 'cs-plist');
    var cur = 0, idx = 0, entries = [];

    projects.forEach(function (pr, n) {
      var item = el('div', 'cs-pitem');
      var headTag = projects.length > 1 ? 'button' : 'div';
      var head = el(headTag, 'cs-pitem__head');
      if (headTag === 'button') {
        head.type = 'button';
        head.addEventListener('click', function () { pick(n); });
      }
      head.appendChild(el('span', 'cs-pitem__title', text(pr.data.title) || text(g.title)));
      if (text(pr.data.kind)) head.appendChild(el('span', 'cs-pitem__kind', text(pr.data.kind)));
      item.appendChild(head);
      var body = el('div', 'cs-pitem__body');
      var inner = el('div', 'cs-pitem__inner');
      // a line break in the copy (\n) starts a new paragraph
      if (text(pr.data.copy)) text(pr.data.copy).split(/\n+/).forEach(function (para) {
        if (para.trim()) inner.appendChild(el('p', 'cs-pitem__copy', para.trim()));
      });
      (pr.data.links || []).forEach(function (l) {
        if (!l || !l.label || isInstagram(l)) return;   // that one sits under the stage
        var a;
        if (l.url) {
          a = el('a', 'cs-group__link cs-link', l.label);
          a.href = l.url;
          a.target = '_blank';
          a.rel = 'noopener';
          a.setAttribute('aria-label', l.label + ' (opens in a new tab)');
          a.appendChild(actionIcon('out'));
        } else {
          a = el('span', 'cs-group__link cs-link is-unavailable', l.label);
          a.setAttribute('aria-disabled', 'true');
        }
        inner.appendChild(a);
      });
      body.appendChild(inner);
      item.appendChild(body);
      list.appendChild(item);
      entries.push({ item: item, head: head });
    });

    function show(i, dir) {
      var imgs = projects[cur].imgs;
      if (!imgs.length) { frame.innerHTML = ''; frame.appendChild(missing('', 'cs-stage__media')); return; }
      idx = (i + imgs.length) % imgs.length;
      var it = imgs[idx];
      var node = media(it, 'cs-stage__media', true);
      if (it.contain) node.classList.add('is-contain');
      if (dir) node.style.setProperty('--from', (dir * 14) + 'px');
      frame.innerHTML = '';
      frame.appendChild(node);
      frame.classList.toggle('is-contain', !!it.contain);
      frame.setAttribute('aria-label', 'View larger: ' + (it.alt || it.label || 'image'));
      if (it.label) {
        var tag = el('span', 'cs-stage__label', it.label);
        tag.setAttribute('aria-hidden', 'true');
        frame.appendChild(tag);
      }
      if (imgs.length > 1) frame.appendChild(el('span', 'cs-stage__count text-label', (idx + 1) + ' / ' + imgs.length));
      Array.prototype.forEach.call(thumbs.children, function (t, k) {
        t.classList.toggle('is-active', k === idx);
        t.setAttribute('aria-current', k === idx ? 'true' : 'false');
      });
    }

    function pick(n) {
      cur = n;
      entries.forEach(function (e, k) {
        e.item.classList.toggle('is-active', k === n);
        if (e.head.tagName === 'BUTTON') e.head.setAttribute('aria-expanded', k === n ? 'true' : 'false');
      });
      var imgs = projects[n].imgs;
      thumbs.innerHTML = '';
      set.innerHTML = '';
      imgs.forEach(function (it, k) {
        var t = el('button', 'cs-stage__thumb');
        t.type = 'button';
        t.setAttribute('aria-label', 'Show image ' + (k + 1) + ' of ' + imgs.length);
        t.style.setProperty('--k', k);
        var im = el('img');
        im.src = it.src;
        im.alt = '';
        im.loading = 'lazy';
        im.decoding = 'async';
        t.appendChild(im);
        if (it.video) t.appendChild(el('span', 'cs-stage__play'));
        t.addEventListener('click', function () { show(k, k > idx ? 1 : -1); });
        thumbs.appendChild(t);
        var v = el('span');
        v.setAttribute('data-viewer', '');
        v.setAttribute('data-viewer-manual', '');
        v.setAttribute('data-src', it.src);
        if (it.video) v.setAttribute('data-video', it.video);
        v.setAttribute('data-alt', it.alt || '');
        v.setAttribute('data-label', it.label || '');
        set.appendChild(v);
      });
      root.classList.toggle('has-many', imgs.length > 1);
      var post = (projects[n].data.links || []).filter(isInstagram)[0];
      if (post) ig.href = post.url;
      ig.hidden = !post;
      show(0, 0);
    }

    frame.addEventListener('click', function () {
      if (swiped) { swiped = false; return; }
      var v = set.children[idx];
      if (v && window.ImageViewer) window.ImageViewer.open(v);
    });

    // touch: a sideways swipe on the stage steps
    var sx = 0, sy = 0, swiped = false;
    frame.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiped = false; }, { passive: true });
    frame.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4 && projects[cur].imgs.length > 1) {
        swiped = true;
        show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    var api = {
      root: root,
      count: function () { return projects[cur].imgs.length; },
      step: function (d) { show(idx + d, d); }
    };
    root.addEventListener('mouseenter', function () { hoverStage = api; });
    root.addEventListener('mouseleave', function () { if (hoverStage === api) hoverStage = null; });
    stages.push(api);
    pick(0);
    return { stage: root, list: list };
  }

  // entries worth rendering: a real image, or a labeled placeholder
  function usable(items) {
    return (items || []).filter(function (i) { return i && (i.src || i.label); });
  }

  // ---------- Idea papers ----------
  var wide = window.matchMedia('(min-width: 761px)');

  function papers(items) {
    var wrap = el('div', 'cs-papers');
    wrap.setAttribute('data-drag-bounds', '');
    wrap.setAttribute('data-viewer-group', '');
    items.forEach(function (item) {
      var paper = el('div', 'paper cs-paper' + (item.cutout ? ' is-cutout' : ''));
      paper.setAttribute('data-draggable', '');
      paper.setAttribute('data-cursor-solid', 'grab');   // the dot grows, solid white (js/cursor.js)
      if (item.scale) paper.setAttribute('data-scale', item.scale);
      // place: [left, top, width, stack, tilt] fixes where it starts on a
      // computer (left / top / width as fractions of the section's width)
      if (item.place) paper.setAttribute('data-place', item.place.join(','));
      var inner = el('div', 'paper__inner');
      if (item.src) {
        // opens in the viewer itself (on the second click), not on the first
        paper.setAttribute('role', 'button');
        paper.tabIndex = 0;
        paper.setAttribute('data-viewer', '');
        paper.setAttribute('data-viewer-manual', '');
        paper.setAttribute('data-src', item.src);
        if (item.video) paper.setAttribute('data-video', item.video);
        paper.setAttribute('data-alt', item.alt || '');
        paper.setAttribute('data-label', item.label || '');
        paper.setAttribute('aria-label', 'View larger: ' + (item.alt || item.label || 'image'));
        var img = media(item, 'cs-paper__img', true);
        img.draggable = false; // the browser's own image drag would hijack the pointer
        inner.appendChild(img);
      } else {
        inner.appendChild(missing(item.label, 'cs-paper__img'));
      }
      paper.appendChild(inner);
      wrap.appendChild(paper);
    });
    return wrap;
  }

  // small seeded random, so each project's scatter is the same every visit
  function seeded(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shape(paper) {
    var m = paper.querySelector('img, video');
    if (m && m.naturalWidth) return m.naturalWidth / m.naturalHeight;
    if (m && m.videoWidth) return m.videoWidth / m.videoHeight;
    return 4 / 3;
  }

  // Desktop / tablet: papers scattered across the section width.
  //   SIZE: every paper gets about the same visual area (a tall photo is
  //     drawn narrower, a wide slide wider), so mixed shapes read as one
  //     even set; `scale` on an image (e.g. 1.2) makes just that one bigger.
  //     Sizes are a share of the section width, so they keep the same
  //     proportions at every desktop / tablet width.
  //   PLACE: up to 4 papers in one loose row; more than that become two
  //     overlapping rows. Each row spreads edge to edge, alternately a bit
  //     high and low, with seeded jitter and tilt (same scatter every visit).
  //   STACK: larger sheets go underneath smaller ones; grey "missing"
  //   placeholders are drawn smaller and always sit under real images.
  //   The section grows to fit the lowest paper, so nothing hangs outside.
  function layoutPapers(wrap) {
    var list = Array.prototype.slice.call(wrap.children);
    if (!wide.matches) {
      list.forEach(function (p) { p.style.left = p.style.top = p.style.width = p.style.zIndex = ''; });
      wrap.style.height = '';
      // phones: an even grid (css/project.css). Wide sheets (moodboards,
      // slides) run the full width, the rest pair up two across; a last
      // one left on its own runs full width too, so no row has a gap
      var singles = [];
      list.forEach(function (p) {
        var isWide = shape(p) > 1.15;
        p.classList.toggle('is-wide', isWide);
        if (!isWide) singles.push(p);
      });
      if (singles.length % 2) singles[singles.length - 1].classList.add('is-wide');
      return;
    }
    list.forEach(function (p) { p.classList.remove('is-wide'); });
    var W = wrap.clientWidth;
    // hand-set arrangement: every sheet has a place, so start exactly there
    if (list.length && list.every(function (p) { return p.hasAttribute('data-place'); })) {
      var low = 0;
      list.forEach(function (p) {
        var v = p.getAttribute('data-place').split(',').map(Number);
        var w = Math.round(v[2] * W), h = w / shape(p);
        p.style.width = w + 'px';
        p.style.left = Math.round(v[0] * W) + 'px';
        p.style.top = Math.round(v[1] * W) + 'px';
        p.style.zIndex = String(v[3] || 1);
        p.style.setProperty('--tilt', (v[4] || 0) + 'deg');
        low = Math.max(low, v[1] * W + h);
      });
      wrap.style.height = Math.ceil(low + 32) + 'px';
      return;
    }
    var rand = seeded(slug);
    var n = list.length;
    var rows = n > 4 ? 2 : 1;
    var perRow = Math.ceil(n / rows);
    var base = W * (perRow === 1 ? 0.5 : perRow === 2 ? 0.44 : perRow === 3 ? 0.38 : 0.32);
    var sizes = list.map(function (p) {
      var aspect = shape(p);
      var w = base * Math.sqrt(aspect / (4 / 3));                   // equal-area width
      w = Math.max(base * 0.7, Math.min(base * 1.35, w));            // keep extremes in check
      w *= Number(p.getAttribute('data-scale')) || 1;
      if (!p.hasAttribute('data-viewer')) w *= 0.8;                // grey placeholders: smaller
      w = Math.min(w, W);
      return { w: Math.round(w), h: w / aspect };
    });
    // stacking: bigger sheets sit underneath smaller ones, so a small photo
    // never disappears behind a large slide (clicking still brings any to front)
    var stack = [];
    sizes.map(function (sz, i) {
      // placeholders always sit at the very bottom, under every real image
      var placeholder = !list[i].hasAttribute('data-viewer');
      return { i: i, area: sz.w * sz.h + (placeholder ? 1e9 : 0) };
    })
      .sort(function (a, b) { return b.area - a.area || a.i - b.i; })
      .forEach(function (o, rank) { stack[o.i] = rank + 1; });
    var bottom = 0, rowTop = 0;
    for (var r = 0; r < rows; r++) {
      var start = r * perRow, end = Math.min(n, start + perRow), count = end - start;
      var rowTall = 0;
      for (var i = start; i < end; i++) rowTall = Math.max(rowTall, sizes[i].h);
      for (var k = 0, j = start; j < end; j++, k++) {
        var p = list[j], sz = sizes[j];
        var x = count === 1 ? (W - sz.w) / 2 : k * (W - sz.w) / (count - 1);
        var y = rowTop + ((k % 2 ? 0.16 : 0.02) + rand() * 0.08) * rowTall;
        p.style.width = sz.w + 'px';
        p.style.left = Math.round(x) + 'px';
        p.style.top = Math.round(y) + 'px';
        p.style.zIndex = String(stack[j]);
        p.style.setProperty('--tilt', ((rand() * 2 - 1) * 4).toFixed(1) + 'deg');
        bottom = Math.max(bottom, y + sz.h);
      }
      rowTop += rowTall * 0.62;  // the next row tucks up under this one
    }
    wrap.style.height = Math.ceil(bottom + 32) + 'px'; // room for tilt + shadow
  }

  function startPapers(wrap) {
    var list = Array.prototype.slice.call(wrap.children);
    var relayout = function () { if (!wrap.querySelector('.was-dragged')) layoutPapers(wrap); };
    layoutPapers(wrap);
    // re-place as each image's real shape arrives (until someone drags)
    wrap.querySelectorAll('img').forEach(function (img) { if (!img.complete) img.addEventListener('load', relayout); });
    wrap.querySelectorAll('video').forEach(function (v) { v.addEventListener('loadedmetadata', relayout); });
    var lastW = wrap.clientWidth, resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (Math.abs(wrap.clientWidth - lastW) < 2) return;
        lastW = wrap.clientWidth;
        list.forEach(function (p) { p.classList.remove('was-dragged'); });
        layoutPapers(wrap);
      }, 150);
    });

    if (window.PaperInteraction) window.PaperInteraction.refresh();
    if (window.DragAndDrop) window.DragAndDrop.refresh();

    // whichever paper the layout put on top starts as the front one
    var front = list.reduce(function (top, p) {
      return Number(p.style.zIndex) > Number(top.style.zIndex) ? p : top;
    }, list[0]);
    if (front && window.PaperInteraction) window.PaperInteraction.setFront(front);


    wrap.addEventListener('paper:activate', function (e) {
      var p = e.target;
      if (e.detail.source === 'drag' || !p.hasAttribute('data-viewer') || !window.ImageViewer) return;
      // phones: no stack to shuffle, so a tap opens it straight away
      if (e.detail.wasActive || !wide.matches) window.ImageViewer.open(p);
    });
    wrap.addEventListener('keydown', function (e) {
      var p = e.target.closest('.cs-paper');
      if (!p || !p.hasAttribute('data-viewer') || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      if (window.PaperInteraction) window.PaperInteraction.setFront(p);
      window.ImageViewer.open(p);
    });
  }

  // ---------- no such project ----------
  if (!data) {
    document.title = 'Project not found | Sadie Gold';
    var lost = el('section', 'cs-missing grid');
    lost.appendChild(el('h1', 'text-h1', 'Project not found'));
    var back = el('a', 'cs-link', 'See all work →');
    back.href = Order.link('index.html#work');
    lost.appendChild(back);
    main.appendChild(lost);
    return;
  }

  // the portfolio order (default, or a company link's) decides the
  // counter and Next Project, so build once it's known
  Order.ready.then(function (ORDER) { build(ORDER.filter(function (s) { return PROJECTS[s]; })); });

  function build(ORDER) {
    document.title = data.title + ' | Sadie Gold';
    document.body.setAttribute('data-project', slug);
    var inProgress = data.status === 'In Progress';
    var position = ORDER.indexOf(slug); // -1 for a draft or a project left out of this link

    // ---------- HERO ----------
    var hero = el('header', 'cs-hero');
    var head = el('div', 'cs-hero__head grid');
    if (position > -1) {
      var count = el('p', 'cs-hero__count text-label load-rise', pad(position + 1) + ' / ' + pad(ORDER.length));
      count.setAttribute('aria-label', 'Project ' + (position + 1) + ' of ' + ORDER.length);
      head.appendChild(count);
    }
    // "Name: Subtitle" -> the subtitle sits smaller under the name
    var split = data.title.indexOf(': ');
    var h1 = el('h1', 'cs-hero__title');
    var name = el('span', 'cs-hero__name text-title letter-reveal', split > -1 ? data.title.slice(0, split) : data.title);
    h1.appendChild(name);
    if (split > -1) h1.appendChild(el('span', 'cs-hero__subtitle load-rise', data.title.slice(split + 2)));
    head.appendChild(h1);
    if (text(data.hook)) {
      // words wrapped in *asterisks* are set in italics
      var hook = el('p', 'cs-hero__hook load-rise');
      text(data.hook).split(/(\*[^*]+\*)/).forEach(function (part) {
        if (!part) return;
        if (/^\*[^*]+\*$/.test(part)) hook.appendChild(el('em', '', part.slice(1, -1)));
        else hook.appendChild(document.createTextNode(part));
      });
      hook.style.setProperty('--load-delay', '300ms');
      head.appendChild(hook);
    }
    hero.appendChild(head);

    var heroData = data.hero || {};
    var heroFig = el('figure', 'cs-hero__media load-rise');
    heroFig.style.setProperty('--load-delay', '420ms');
    if (heroData.src) {
      var heroMedia = media(heroData, 'cs-hero__img', true);
      heroFig.appendChild(heroMedia);
      // moving hero: muted by default, sound only from this button
      if (heroData.video) {
        // silent: true for a screen recording with no sound (no Unmute button)
        var mute = heroData.silent ? null : el('button', 'cs-hero__mute', 'Unmute');
        if (mute) {
          mute.type = 'button';
          mute.setAttribute('data-cursor-solid', 'white');
          mute.addEventListener('click', function () {
            heroMedia.muted = !heroMedia.muted;
            mute.textContent = heroMedia.muted ? 'Unmute' : 'Mute';
            heroMedia.play().catch(function () {});
          });
          heroFig.appendChild(mute);
        }
        if (reduceMotion) heroMedia.controls = true;
        else heroMedia.play().catch(function () {});
      }
    } else {
      heroFig.appendChild(missing(heroData.label || 'Hero image', 'cs-hero__img'));
    }
    // action.hero: true makes the hero image itself the action too: the
    // cursor reads the action's label ("View Site") and a click follows it.
    // Until the url is filled in, the cursor says so and nothing happens.
    var heroAct = data.action || {};
    if (heroAct.hero && heroAct.label && heroData.src && !heroData.video) {
      if (heroAct.url) {
        var heroLink = el('a', 'cs-hero__link');
        heroLink.href = heroAct.url;
        if (/^https?:/.test(heroAct.url)) {
          heroLink.target = '_blank';
          heroLink.rel = 'noopener';
        }
        heroLink.setAttribute('aria-label', heroAct.label + ' (opens in a new tab)');
        heroLink.setAttribute('data-cursor-label', heroAct.label);
        heroLink.appendChild(heroFig.firstChild);
        heroFig.insertBefore(heroLink, heroFig.firstChild);
      } else {
        heroFig.setAttribute('data-cursor-label', heroAct.soon || 'Site coming soon');
      }
    }
    // hero.cursor: a word the cursor shows over the hero, with no link
    // (e.g. "In Progress"), the same tag as the Site coming soon one
    else if (heroData.cursor && heroData.src) heroFig.setAttribute('data-cursor-label', heroData.cursor);
    hero.appendChild(heroFig);

    var info = el('div', 'cs-hero__info grid');
    var meta = el('dl', 'cs-meta');
    // stacked: one entry per line (collaborators: each entry is one person,
    // 'Name, Role', and the role after the first comma shows lighter);
    // otherwise comma-separated
    function metaRow(target, label, value, opts) {
      var items = list(value);
      if (!items.length) return;
      opts = opts || {};
      var row = el('div', 'cs-meta__row' + (opts.stacked ? ' cs-meta__row--wide' : ''));
      row.appendChild(el('dt', 'text-label', label));
      var dd = el('dd');
      if (opts.stamp) {
        var stamp = dd.appendChild(el('img', 'award-stamp cs-award-stamp'));
        stamp.src = opts.stamp;
        stamp.alt = items[0].replace(/\n/g, ' ');
      }
      else if (opts.tag) dd.appendChild(el('span', (opts.award ? 'award-tag' : 'cs-tag') + ' text-label', items[0]));
      else if (opts.stacked) items.forEach(function (i) {
        var line = el('span', 'cs-meta__line');
        var cut = i.indexOf(', ');
        line.appendChild(document.createTextNode(cut > -1 ? i.slice(0, cut) : i));
        if (cut > -1) line.appendChild(el('span', 'cs-meta__role', i.slice(cut + 2)));
        dd.appendChild(line);
      });
      else dd.textContent = items.join(', ');
      row.appendChild(dd);
      target.appendChild(row);
    }
    // the top only answers "what did she do here"; the rest is in CREDITS
    metaRow(meta, 'Role', data.role);
    metaRow(meta, 'Disciplines', data.disciplines);
    if (meta.children.length) info.appendChild(meta);

    var act = data.action || {};
    if (act.label) {
      var action;
      if (!act.url && !act.video) {
        // no address yet: shown greyed out and inert, like the site's other
        // not-ready links (Resume, social icons), so it's visibly coming
        action = el('span', 'cs-action is-unavailable', act.label);
        action.setAttribute('aria-disabled', 'true');
      } else if (act.video) {
        // plays right here, in the viewer, with sound and controls
        action = el('button', 'cs-action', act.label);
        action.type = 'button';
        action.setAttribute('data-viewer', '');
        action.setAttribute('data-video', act.video);
        action.setAttribute('data-src', heroData.src || '');
        action.setAttribute('data-alt', data.title);
        action.setAttribute('data-label', data.title);
        action.appendChild(actionIcon('play'));
      } else {
        action = el('a', 'cs-action', act.label);
        action.href = act.url;
        if (/^https?:/.test(act.url)) {
          action.target = '_blank';
          action.rel = 'noopener';
          action.appendChild(actionIcon('out'));
          action.setAttribute('aria-label', act.label + ' (opens in a new tab)');
        }
      }
      if (act.url || act.video) action.setAttribute('data-cursor-solid', 'white');
      info.appendChild(action);
    }
    if (info.children.length) hero.appendChild(info);
    main.appendChild(hero);

    // ---------- SECTIONS ----------
    function section(id, num, label) {
      var sec = el('section', 'cs-section grid');
      sec.id = id;
      sec.setAttribute('aria-labelledby', id + '-title');
      var h = el('h2', 'cs-section__title');
      h.id = id + '-title';
      h.appendChild(el('span', 'cs-section__num', num));
      h.appendChild(document.createTextNode(label));
      sec.appendChild(h);
      return sec;
    }

    var sections = [];

    var idea = data.idea || {};
    var ideaImages = usable(idea.images);
    if (text(idea.copy) || ideaImages.length) {
      var ideaSec = section('idea', '01', 'Idea');
      if (text(idea.copy)) ideaSec.appendChild(richCopy(el('p', 'cs-section__copy text-project-body'), text(idea.copy)));
      var ideaPapers = ideaImages.length ? papers(ideaImages) : null;
      if (ideaPapers) ideaSec.appendChild(ideaPapers);
      sections.push({ node: ideaSec, num: '01', name: 'Idea' });
    }

    var friction = data.friction || {};
    var beats = [['Problem', text(friction.problem)], ['Response', text(friction.response)], ['Result', text(friction.result)]]
      .filter(function (b) { return b[1]; });
    var frictionImages = usable(friction.images);
    if (beats.length || frictionImages.length) {
      var frictionSec = section('friction', '02', 'Friction');
      if (beats.length) {
        var dl = el('dl', 'cs-beats');
        beats.forEach(function (b) {
          var row = el('div', 'cs-beats__row');
          row.appendChild(el('dt', 'cs-beats__label', b[0]));
          row.appendChild(el('dd', 'cs-beats__text', b[1]));
          dl.appendChild(row);
        });
        frictionSec.appendChild(dl);
      }
      if (frictionImages.length) frictionSec.appendChild(figures(frictionImages, 'cs-figs cs-figs--' + Math.min(frictionImages.length, 4), friction.ratio));
      sections.push({ node: frictionSec, num: '02', name: 'Friction' });
    }

    var work = data.work || {};
    var workImages = usable(work.images);
    var workGroups = (work.groups || []).filter(function (g) { return g && text(g.title); });
    if (workImages.length || workGroups.length || text(work.outcome)) {
      var workName = inProgress ? 'Work So Far' : 'Work';
      var workSec = section('work', '03', workName);
      // the outcome sits under the heading, small like the Idea / Friction copy
      if (text(work.outcome)) workSec.appendChild(richCopy(el('p', 'cs-section__copy cs-outcome text-project-body'), text(work.outcome)));
      if (workImages.length) workSec.appendChild(figures(workImages, 'cs-grid', work.ratio));
      // groups: one block per brand: name left, stage, project list
      // (brandStage() above)
      workGroups.forEach(function (g) {
        var block = el('div', 'cs-group subgrid');
        var head = el('div', 'cs-group__head');
        var h = el('h3', 'cs-group__title', text(g.title));
        if (text(g.kind)) h.appendChild(el('span', 'cs-group__kind', text(g.kind)));
        head.appendChild(h);
        block.appendChild(head);
        var b = brandStage(g);
        block.appendChild(b.stage);
        block.appendChild(b.list);
        workSec.appendChild(block);
      });
      sections.push({ node: workSec, num: '03', name: workName });
    }

    if (sections.length) {
      var bodyWrap = el('div', 'cs-body');

      // STEPS: the slim progress strip
      var steps = el('nav', 'cs-steps');
      steps.setAttribute('aria-label', 'Sections');
      var stepList = el('ol', 'cs-steps__list');
      var links = sections.map(function (s) {
        var li = el('li');
        var a = el('a', 'cs-steps__link');
        a.href = '#' + s.node.id;
        a.appendChild(el('span', 'cs-steps__num', s.num));
        a.appendChild(document.createTextNode(s.name));
        li.appendChild(a);
        stepList.appendChild(li);
        return a;
      });
      steps.appendChild(stepList);
      bodyWrap.appendChild(steps);
      sections.forEach(function (s) { bodyWrap.appendChild(s.node); });
      main.appendChild(bodyWrap);

      // highlight the section crossing the middle of the screen
      if ('IntersectionObserver' in window) {
        var spy = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            links.forEach(function (a) {
              var on = a.getAttribute('href') === '#' + e.target.id;
              a.classList.toggle('is-current', on);
              if (on) a.setAttribute('aria-current', 'location');
              else a.removeAttribute('aria-current');
            });
          });
        }, { rootMargin: '-45% 0px -50% 0px' });
        sections.forEach(function (s) { spy.observe(s.node); });
      }

      // phones: the strip hides while scrolling down, slides in on scroll-up
      // (only once past the hero; css/project.css decides when this applies)
      var lastY = window.scrollY, ticking = false;
      var onScroll = function () {
        ticking = false;
        var y = window.scrollY;
        var pastHero = bodyWrap.getBoundingClientRect().top < 0;
        if (!pastHero || y > lastY + 4) steps.classList.remove('is-shown');
        else if (y < lastY - 4) steps.classList.add('is-shown');
        if (Math.abs(y - lastY) > 4) lastY = y;
      };
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
      }, { passive: true });
      // following a step link (or Tab-ing into the strip) keeps it visible
      steps.addEventListener('focusin', function () { steps.classList.add('is-shown'); });
    }

    if (ideaPapers) startPapers(ideaPapers);

    // ---------- CREDITS ----------
    var credits = el('section', 'cs-credits grid');
    credits.setAttribute('aria-label', 'Credits');
    var creditList = el('dl', 'cs-meta cs-meta--credits');
    var dur = duration(data.duration);
    metaRow(creditList, 'Duration', dur || '');
    if (data.awardPlain && data.award) {
      // a plain line of text, not a tag, with **word** shown bold
      var awardRow = el('div', 'cs-meta__row');
      awardRow.appendChild(el('dt', 'text-label', 'Award'));
      var awardDd = awardRow.appendChild(el('dd'));
      data.award.replace(/\n/g, ' ').split(/\*\*(.+?)\*\*/).forEach(function (part, k) {
        if (part) awardDd.appendChild(k % 2 ? el('strong', 'cs-meta__strong', part) : document.createTextNode(part));
      });
      creditList.appendChild(awardRow);
    } else {
      metaRow(creditList, 'Award', data.award, { tag: true, award: true, stamp: data.awardStamp });
    }
    // Released is hidden for now (Sadie, Oct 2026); the data stays in projects-data.js.
    // metaRow(creditList, 'Released', data.released);
    if (data.client && typeof data.client === 'object') clientRow(creditList, data.client);
    else metaRow(creditList, 'Client', data.client);
    metaRow(creditList, 'Course', data.course);
    metaRow(creditList, 'Collaborators', data.collaborators, { stacked: true });
    metaRow(creditList, 'Tools', data.tools);
    if (creditList.children.length) {
      credits.appendChild(creditList);
      main.appendChild(credits);
    }

    // Client with links: the name goes to their site (underline on hover),
    // a small Instagram glyph beside it goes to their profile
    function clientRow(target, c) {
      if (!c.name) return;
      var row = el('div', 'cs-meta__row');
      row.appendChild(el('dt', 'text-label', 'Client'));
      var dd = el('dd', 'cs-client');
      var name = el(c.url ? 'a' : 'span', 'cs-client__name', c.name);
      if (c.url) {
        name.href = c.url;
        name.target = '_blank';
        name.rel = 'noopener';
        name.setAttribute('aria-label', c.name + ' website (opens in a new tab)');
      }
      dd.appendChild(name);
      if (c.instagram) {
        var ig = el('a', 'cs-client__ig');
        ig.href = c.instagram;
        ig.target = '_blank';
        ig.rel = 'noopener';
        ig.setAttribute('aria-label', c.name + ' on Instagram (opens in a new tab)');
        ig.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle class="dot" cx="17.3" cy="6.7" r="1.1"/></svg>';
        dd.appendChild(ig);
      }
      row.appendChild(dd);
      target.appendChild(row);
    }

    // ---------- NEXT ----------
    var next = el('nav', 'cs-next grid');
    next.setAttribute('aria-label', 'More work');
    var nextSlug = position > -1 ? ORDER[(position + 1) % ORDER.length] : ORDER[0];
    var nextData = nextSlug && nextSlug !== slug ? PROJECTS[nextSlug] : null;
    if (nextData) {
      var card = el('a', 'cs-next__card subgrid');
      card.href = projectUrl(nextSlug);
      var cardText = el('div', 'cs-next__text');
      var nextPos = ORDER.indexOf(nextSlug);
      var kicker = el('span', 'cs-next__kicker', 'Next project ');
      kicker.appendChild(el('span', 'cs-num', pad(nextPos + 1) + ' / ' + pad(ORDER.length)));
      cardText.appendChild(kicker);
      cardText.appendChild(el('span', 'cs-next__title text-h1', nextData.title));
      if (text(nextData.role)) cardText.appendChild(el('span', 'cs-next__role', text(nextData.role)));
      card.appendChild(cardText);
      var nextHero = nextData.hero || {};
      var cardMedia = el('div', 'cs-next__media');
      // the project's preview thumbnail (home.image) if it has one, else its hero
      var nextImg = (nextData.home && nextData.home.image) || nextHero.src;
      // decorative here: the title right beside it already names the link
      // every Next Project image gets the same black-and-white grade for a
      // uniform footer (css/project.css), unless the hero already is (bw: true)
      if (nextImg) cardMedia.appendChild(media({ src: nextImg, alt: '', position: nextHero.position }, 'cs-next__img' + (nextHero.bw ? '' : ' is-graded')));
      else cardMedia.appendChild(missing(nextHero.label || 'Hero image', 'cs-next__img'));
      card.appendChild(cardMedia);
      next.appendChild(card);
    }
    var nextLinks = el('div', 'cs-next__links');
    var all = el('a', 'cs-link', 'All work');
    all.href = Order.link('index.html#work');
    var contact = el('button', 'cs-link', 'Contact');
    contact.type = 'button';
    contact.setAttribute('data-open-contact', '');
    [all, contact].forEach(function (n) { n.setAttribute('data-cursor-solid', 'white'); nextLinks.appendChild(n); });
    next.appendChild(nextLinks);
    main.appendChild(next);

    revealTitle(name);

    // ---------- reminders for Sadie (console only) ----------
    var todo = [];
    if (!text(data.role) || /^\[/.test(text(data.role))) todo.push('role');
    if (dur === null) todo.push('duration "' + text(data.duration) + '": use a number + day/week/month/year, or Ongoing');
    if (!heroData.src) todo.push('hero image');
    else if (/^\[|^$/.test(heroData.alt || '')) todo.push('hero alt text');
    [ideaImages, frictionImages, workImages].forEach(function (items) {
      items.forEach(function (i) {
        if (!i.src) todo.push('missing asset: ' + i.label);
        else if (/^\[|^$/.test(i.alt || '')) todo.push(i.src + ' (alt text)'); // labels are optional
      });
    });
    if (todo.length) console.info('[case study] still to fill in for "' + slug + '":\n  ' + todo.join('\n  '));
  }

  /*
    PAGE LOAD-IN
    The counter, hook and hero glide up via .load-rise (CSS-only), and the
    title reveals letter by letter with the homepage title's timing
    (30ms stagger / 220ms per letter).
  */
  function revealTitle(title) {
    var STAGGER_MS = 30, DURATION_MS = 220, START_DELAY_MS = 120;
    var words = title.textContent;
    title.textContent = '';
    title.parentNode.setAttribute('aria-label', data.title);
    title.style.setProperty('--letter-duration', DURATION_MS + 'ms');
    // Letters are grouped per WORD (nowrap) with real spaces between words,
    // so a long title only ever wraps between words, never mid-word.
    var i = 0;
    words.split(' ').forEach(function (word, w) {
      if (w > 0) title.appendChild(document.createTextNode(' '));
      var wordEl = document.createElement('span');
      wordEl.style.display = 'inline-block';
      wordEl.style.whiteSpace = 'nowrap';
      wordEl.setAttribute('aria-hidden', 'true');
      word.split('').forEach(function (ch) {
        var span = document.createElement('span');
        span.className = 'letter';
        span.textContent = ch;
        span.style.transitionDelay = (START_DELAY_MS + i * STAGGER_MS) + 'ms';
        wordEl.appendChild(span);
        i++;
      });
      i++; // the space between words counts as one beat in the stagger
      title.appendChild(wordEl);
    });
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { title.classList.add('is-in'); });
    });
  }
})();
