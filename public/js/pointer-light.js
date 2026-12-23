/* ============================================================
   POINTER LIGHT — a soft light that travels with the mouse.
   It brightens what is already on the page (lines, points,
   card surfaces) instead of laying a pale haze over it, and it
   follows the pointer frame by frame, so it never trails behind.
   Mouse only: nothing runs on touch screens or with reduced motion.
   ============================================================ */
(function () {
  'use strict';
  var mq = window.matchMedia ? function (q) { return window.matchMedia(q).matches; } : function () { return false; };
  if (!mq('(hover: hover) and (pointer: fine)') || mq('(prefers-reduced-motion: reduce)')) return;
  if (!window.CSS || !CSS.supports || !CSS.supports('mix-blend-mode', 'color-dodge')) return;

  var SIZE = 620;
  var el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = [
    'position:fixed', 'left:0', 'top:0', 'width:' + SIZE + 'px', 'height:' + SIZE + 'px',
    'margin:-' + SIZE / 2 + 'px 0 0 -' + SIZE / 2 + 'px', 'border-radius:50%', 'pointer-events:none',
    'z-index:5', 'opacity:0', 'transition:opacity 0.7s ease', 'will-change:transform,opacity',
    'mix-blend-mode:color-dodge',
    'background:radial-gradient(circle closest-side, rgba(150,96,255,0.21) 0%, rgba(196,76,240,0.10) 38%, rgba(34,211,238,0.035) 68%, rgba(34,211,238,0) 100%)'
  ].join(';');

  var tx = 0, ty = 0, x = 0, y = 0, raf = 0, last = 0, shown = false, idle = 0;

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    /* close most of the gap every frame: reads as attached to the pointer, with just enough ease to feel soft */
    var k = 1 - Math.exp(-dt * 16);
    x += (tx - x) * k; y += (ty - y) * k;
    el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    if (Math.abs(tx - x) + Math.abs(ty - y) < 0.3) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
  }
  function show() { if (!shown) { shown = true; el.style.opacity = '1'; } }
  function hide() { if (shown) { shown = false; el.style.opacity = '0'; } }

  function start() {
    document.body.appendChild(el);
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!shown) { x = tx; y = ty; el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; }
      show();
      clearTimeout(idle); idle = setTimeout(hide, 2600);   /* rests when the hand rests */
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', hide);
    window.addEventListener('blur', hide);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
