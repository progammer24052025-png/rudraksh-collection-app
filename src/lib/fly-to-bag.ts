"use client";

/**
 * Sends a copy of the product photo into the shopping bag, so the shopper sees
 * exactly where their piece went. When the paper bag has slid open it drops in
 * through the bag's mouth and the bag sways with the weight; otherwise it flies
 * to the bag in the header. Purely decorative: it never blocks the add, and it
 * is skipped for reduced motion.
 */
export function flyToBag(source: Element | null | undefined) {
  if (typeof window === "undefined" || !source) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const image = source instanceof HTMLImageElement ? source : source.querySelector("img");
  if (!image) return;
  const from = image.getBoundingClientRect();
  if (!from.width) return;
  const src = image.currentSrc || image.src;

  // Give the bag a moment to slide in, then aim for its mouth.
  window.setTimeout(() => {
    const mouth = document.querySelector<HTMLElement>("[data-bag-mouth]");
    const mouthBox = mouth?.getBoundingClientRect();
    const intoBag = Boolean(mouthBox && mouthBox.width && mouthBox.left < window.innerWidth);
    const icon = visibleBagIcon();
    const target = intoBag ? mouth : icon;
    if (!target) return;
    const to = target.getBoundingClientRect();

    const ghost = document.createElement("img");
    ghost.src = src;
    ghost.alt = "";
    ghost.setAttribute("aria-hidden", "true");
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      objectFit: "cover",
      borderRadius: "18px",
      zIndex: "9999",
      pointerEvents: "none",
      boxShadow: "0 22px 44px -20px rgb(58 31 23 / 0.45)",
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.appendChild(ghost);

    const endX = to.left + to.width / 2 - (from.left + from.width / 2);
    // Into the bag: aim just below the fold so it disappears inside.
    const endY = (intoBag ? to.top + to.height * 0.9 : to.top + to.height / 2) - (from.top + from.height / 2);
    const endScale = intoBag
      ? Math.max(0.12, 64 / Math.max(from.width, from.height))
      : Math.max(0.06, 28 / Math.max(from.width, from.height));

    const flight = ghost.animate(
      [
        { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(${endX * 0.6}px, ${Math.min(endY, 0) - 90}px) scale(${Math.max(endScale * 2, 0.4)}) rotate(-8deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${endX}px, ${endY - 30}px) scale(${endScale}) rotate(4deg)`, opacity: 1, offset: 0.85 },
        { transform: `translate(${endX}px, ${endY}px) scale(${endScale * 0.8}) rotate(0deg)`, opacity: 0 },
      ],
      { duration: 760, easing: "cubic-bezier(0.45, 0, 0.3, 1)" },
    );
    flight.onfinish = () => {
      ghost.remove();
      if (intoBag) {
        document.querySelector<HTMLElement>("[data-bag-body]")?.animate(
          [{ transform: "rotate(0)" }, { transform: "rotate(-1.4deg) translateY(4px)" }, { transform: "rotate(0.8deg)" }, { transform: "rotate(0)" }],
          { duration: 520, easing: "ease-out" },
        );
      }
      icon?.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }],
        { duration: 360, easing: "ease-out" },
      );
    };
    flight.oncancel = () => ghost.remove();
  }, 340);
}

/** The bag icon actually on screen: the header's, or the phone bar's once the header has slid away. */
function visibleBagIcon() {
  for (const element of document.querySelectorAll<HTMLElement>("[data-bag-target]")) {
    const box = element.getBoundingClientRect();
    if (box.width && box.bottom > 0 && box.top < window.innerHeight) return element;
  }
  return null;
}
