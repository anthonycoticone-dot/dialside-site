// Clickjacking guard. GitHub Pages can't send X-Frame-Options or a frame-ancestors header,
// so if another site loads this page inside a frame, hide it and try to break out.
// Loaded without defer in <head> so it runs before anything is shown.
(function () {
  'use strict';
  var framed;
  try { framed = window.top !== window.self; } catch (e) { framed = true; }
  if (!framed) return;
  document.documentElement.style.display = 'none';
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* sandboxed frame: stay hidden */ }
})();
