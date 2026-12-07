/* Accessible, touch-friendly carousel. No dependencies and no network/API calls. */
(function () {
  var root = document.querySelector("[data-chem-carousel]");
  if (!root) return;
  var slides = Array.prototype.slice.call(root.querySelectorAll(".chem-slide"));
  var dots = Array.prototype.slice.call(root.querySelectorAll("[data-carousel-dot]"));
  var count = root.querySelector(".chem-carousel-count");
  var index = 0;
  var startX = 0;
  var startY = 0;
  var pointerDown = false;
  if (!slides.length) return;

  function show(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach(function (slide, i) {
      var active = i === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", active ? "false" : "true");
      var link = slide.querySelector(".chem-slide-cta");
      if (link) link.tabIndex = active ? 0 : -1;
      var credit = slide.querySelector(".chem-photo-credit");
      if (credit) credit.tabIndex = active ? 0 : -1;
    });
    dots.forEach(function (dot, i) {
      var active = i === index;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (count) count.textContent = String(index + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
  }
  var prev = root.querySelector("[data-carousel-prev]");
  var next = root.querySelector("[data-carousel-next]");
  if (prev) prev.addEventListener("click", function () { show(index - 1); });
  if (next) next.addEventListener("click", function () { show(index + 1); });
  dots.forEach(function (dot) {
    dot.addEventListener("click", function () {
      var target = Number(dot.getAttribute("data-carousel-dot"));
      if (Number.isInteger(target)) show(target);
    });
  });
  root.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") { show(index - 1); }
    if (event.key === "ArrowRight") { show(index + 1); }
  });
  root.addEventListener("touchstart", function (event) {
    if (!event.changedTouches || !event.changedTouches.length) return;
    startX = event.changedTouches[0].clientX;
    startY = event.changedTouches[0].clientY;
  }, { passive: true });
  root.addEventListener("touchend", function (event) {
    if (!event.changedTouches || !event.changedTouches.length) return;
    var dx = event.changedTouches[0].clientX - startX;
    var dy = event.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.25) show(index + (dx < 0 ? 1 : -1));
  }, { passive: true });
  show(0);
})();
