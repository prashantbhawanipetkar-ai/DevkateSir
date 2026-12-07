/* Lightweight accessible 3D-style facts carousel; no framework or backend calls. */
(function () {
  var root = document.querySelector("[data-stats-carousel]");
  if (!root) return;
  var cards = Array.prototype.slice.call(root.querySelectorAll("[data-stat-slide]"));
  var dots = Array.prototype.slice.call(root.querySelectorAll("[data-stat-dot]"));
  var count = root.querySelector("[data-stat-count]");
  var previous = root.querySelector("[data-stat-prev]");
  var next = root.querySelector("[data-stat-next]");
  var index = 0;
  var timer = null;
  var startX = 0;
  var startY = 0;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!cards.length) return;

  function render() {
    cards.forEach(function (card, i) {
      var distance = (i - index + cards.length) % cards.length;
      card.classList.toggle("is-active", distance === 0);
      card.classList.toggle("is-next", distance === 1);
      card.classList.toggle("is-prev", distance === cards.length - 1);
      card.setAttribute("aria-hidden", distance === 0 ? "false" : "true");
      card.setAttribute("aria-label", (i + 1) + " of " + cards.length);
    });
    dots.forEach(function (dot, i) {
      dot.setAttribute("aria-pressed", i === index ? "true" : "false");
    });
    if (count) count.textContent = String(index + 1).padStart(2, "0") + " / " + String(cards.length).padStart(2, "0");
  }
  function show(nextIndex) {
    index = (nextIndex + cards.length) % cards.length;
    render();
    restart();
  }
  function stop() {
    if (timer) window.clearInterval(timer);
    timer = null;
  }
  function restart() {
    stop();
    if (reduced || document.hidden || root.matches(":hover") || root.contains(document.activeElement)) return;
    timer = window.setInterval(function () { index = (index + 1) % cards.length; render(); }, 4800);
  }
  if (previous) previous.addEventListener("click", function () { show(index - 1); });
  if (next) next.addEventListener("click", function () { show(index + 1); });
  dots.forEach(function (dot) {
    dot.addEventListener("click", function () { show(Number(dot.getAttribute("data-stat-dot"))); });
  });
  root.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") { event.preventDefault(); show(index - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); show(index + 1); }
  });
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", restart);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", function () { window.setTimeout(restart, 0); });
  root.addEventListener("touchstart", function (event) {
    if (!event.changedTouches || !event.changedTouches.length) return;
    startX = event.changedTouches[0].clientX;
    startY = event.changedTouches[0].clientY;
    stop();
  }, { passive: true });
  root.addEventListener("touchend", function (event) {
    if (!event.changedTouches || !event.changedTouches.length) return;
    var dx = event.changedTouches[0].clientX - startX;
    var dy = event.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) index = (index + (dx < 0 ? 1 : -1) + cards.length) % cards.length;
    render();
    restart();
  }, { passive: true });
  document.addEventListener("visibilitychange", restart);
  render();
  restart();
})();
