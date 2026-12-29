const links = Array.from(document.querySelectorAll("main nav a"));
const sections = links.map((a) => document.querySelector(a.hash));
function mark() {
  const active = Math.max(
    0,
    sections.findLastIndex((s) => s && s.getClientRects().length && s.getBoundingClientRect().top <= 125),
  );
  links.forEach((a, i) => {
    if (i === active) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
}
mark();
window.addEventListener("scroll", mark, { passive: true });
window.addEventListener("resize", mark);

new ResizeObserver(mark).observe(document.querySelector("main"));
