/*
  CUSTOM CURSOR
  -------------
  Desktop-only (pointer:fine). Hides the real cursor and replaces it with
  a small dot that expands into a filled label rectangle whenever the
  pointer is over an element carrying `data-cursor-label`.

  USAGE (from any page):
    <div class="paper" data-cursor-label="Art Direction"
         data-cursor-fill="#557EAA" data-cursor-text="#FCFCFC">

  data-cursor-fill / data-cursor-text are optional per-element overrides;
  if omitted the label uses the CSS defaults in components.css.

  A separate, independent attribute — data-cursor-solid="white" — forces
  the dot to plain un-blended white (no label, no expansion) while over
  that element, for cases like the nav's "Mind Cloud"/"Contact" where the
  text itself recolors on hover and the dot's usual difference-blend
  would otherwise react to that in an unintended way.
  data-cursor-solid="grab" (or "open") does the same and doubles the dot's size: used
  on images that open full size (open) and
  on things you can drag (the Idea papers on a case study), so the
  cursor itself says "you can pick this up".

  Hit-testing is CONTINUOUS (re-run every animation frame via
  elementFromPoint at the label's own rendered position) rather than tied
  to mouseenter/mouseleave + a scroll listener. Content on this page
  moves under a stationary cursor for more reasons than just scrolling
  (the scroll-scrubbed paper rise/rotate in js/main.js, drag-and-drop on
  the project page, anything added later) — enter/leave pairs only fire
  for the one reason (the mouse itself moving), so any of those other
  cases left the label stuck on stale content. Polling every frame is
  cheap and makes the label correct unconditionally, so there's no
  per-element binding step (and no window.CursorLabel.refresh()) needed
  anymore — new [data-cursor-label] elements just work the moment they
  exist in the DOM.
*/

(function () {
  if (!window.matchMedia('(pointer: fine)').matches) return;

  document.body.classList.add('custom-cursor-active');

  var label = document.createElement('div');
  label.className = 'cursor-label';
  label.setAttribute('aria-hidden', 'true');
  document.body.appendChild(label);

  var targetX = window.innerWidth / 2;
  var targetY = window.innerHeight / 2;
  var curX = targetX;
  var curY = targetY;
  var hasMoved = false;
  var lastFrame = performance.now();
  var FOLLOW_TAU_MS = 91; // 100 / 1.1: 10% faster tracking (smaller tau = tighter, faster follow)

  window.addEventListener('mousemove', function (e) {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!hasMoved) { curX = targetX; curY = targetY; hasMoved = true; }
    label.classList.add('is-visible');
  }, { passive: true });

  // BUG FIX: `mouseleave` never fires on window itself — it has to be
  // the document element. Leaving the browser window now also fully
  // resets the label instead of leaving it expanded at the edge.
  document.documentElement.addEventListener('mouseleave', function () {
    label.classList.remove('is-visible');
    currentTarget = null;
    collapse();
  });

  var currentTarget = null;
  var currentSolidTarget = null;

  function expandFor(el) {
    var text = el.getAttribute('data-cursor-label');
    if (!text) return;
    label.textContent = text;
    label.style.backgroundColor = el.getAttribute('data-cursor-fill') || '';
    label.style.color = el.getAttribute('data-cursor-text') || '';
    // optional data-cursor-shape="square": a sharp-cornered rectangle
    // instead of the default rounded pill (e.g. Boy's Club "OPEN SITE")
    label.classList.toggle('is-square', el.getAttribute('data-cursor-shape') === 'square');
    label.classList.add('is-expanded');
  }

  // BUG FIX: collapse() used to only remove .is-expanded and leave the
  // old label text in the element — the resting 10px dot has no room
  // for it, so "ART DIRECTION"/"MOTION"/etc. kept rendering beside the
  // dot everywhere after leaving a paper. The text MUST be cleared here
  // (and .cursor-label also clips overflow in components.css as a
  // second guard), so the resting cursor is only ever the plain dot.
  function collapse() {
    label.textContent = '';
    label.classList.remove('is-expanded', 'is-square');
    label.style.backgroundColor = '';
    label.style.color = '';
  }

  var drawnX = -1e4, drawnY = -1e4;        // last position written (a number, not NaN: NaN never compares as "moved")
  var hitX = NaN, hitY = NaN, lastHitT = 0; // last hit-test position/time

  function loop(now) {
    var dt = now - lastFrame;
    lastFrame = now;
    var ease = 1 - Math.exp(-dt / FOLLOW_TAU_MS);
    curX += (targetX - curX) * ease;
    curY += (targetY - curY) * ease;
    // PERF: position via the `translate` property (GPU-composited, no
    // layout) instead of left/top, and only when the dot actually moved.
    // It stacks with the CSS transform's translate(-50%, -50%) centering.
    var moved = Math.abs(curX - drawnX) > 0.05 || Math.abs(curY - drawnY) > 0.05;
    if (moved) {
      drawnX = curX; drawnY = curY;
      var pos = curX.toFixed(2) + 'px ' + curY.toFixed(2) + 'px';
      label.style.translate = pos;
    }

    // PERF: hit-test every frame only while the pointer is moving; when
    // it's still, ~10x/sec is plenty to notice content sliding under it
    // (papers animating, scrolling) without querying the page 60x/sec.
    var pointerMoved = targetX !== hitX || targetY !== hitY;
    if (hasMoved && (pointerMoved || now - lastHitT > 100)) {
      hitX = targetX; hitY = targetY; lastHitT = now;
      // Hit-test at the REAL pointer position, not the eased/lagging dot
      // position — otherwise the label lingers on a paper for a beat
      // after the mouse has actually left it.
      var hit = document.elementFromPoint(targetX, targetY);

      var target = hit ? hit.closest('[data-cursor-label]') : null;
      if (target !== currentTarget) {
        currentTarget = target;
        if (target) { expandFor(target); } else { collapse(); }
      }

      var solidTarget = hit ? hit.closest('[data-cursor-solid]') : null;
      if (solidTarget !== currentSolidTarget) {
        currentSolidTarget = solidTarget;
        var solid = solidTarget ? solidTarget.getAttribute('data-cursor-solid') : '';
        // "grab" (drag me) and "open" (click to view full size) look the same
        var big = solid === 'grab' || solid === 'open';
        label.classList.toggle('is-solid-white', solid === 'white' || big);
        // "grab": over something you can drag, the dot also doubles in size
        label.classList.toggle('is-grab', big);
      }
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
