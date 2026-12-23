import fs from "node:fs";
import path from "node:path";

const spaPath = path.resolve("quartz/components/scripts/spa.inline.ts");
if (!fs.existsSync(spaPath)) {
  throw new Error("Quartz SPA script was not found at " + spaPath);
}

let source = fs.readFileSync(spaPath, "utf8");

function replaceExactly(oldLines, newLines, label) {
  const oldText = oldLines.join("\n");
  const newText = newLines.join("\n");
  const count = source.split(oldText).length - 1;
  if (count !== 1) {
    throw new Error(label + ": expected exactly one match, found " + count + ". Quartz source may have changed.");
  }
  source = source.replace(oldText, newText);
}

replaceExactly(
  ['const getOpts = ({ target }: Event): { url: URL; scroll?: boolean } | undefined => {'],
  ['const getOpts = ({ target }: Event): { url: URL; scroll?: boolean; source?: Element } | undefined => {'],
  "link source capture",
);

replaceExactly(
  ['return { url: new URL(href), scroll: "routerNoscroll" in a.dataset ? false : undefined }'],
  ['return { url: new URL(href), scroll: "routerNoscroll" in a.dataset ? false : undefined, source: a }'],
  "link source return",
);

replaceExactly(
  [
    "function stopLoading() {",
    '  const loadingBar = document.querySelector(".navigation-progress")',
    "  if (loadingBar) {",
    "    loadingBar.remove()",
    "  }",
    "}",
  ],
    'const SCROLL_STATE_KEY = "copypasterScrollPosition"',
    "",
    'if ("scrollRestoration" in history) history.scrollRestoration = "manual"',
    "",
    "function saveCurrentScroll(source?: Element) {",
    '  const card = source?.closest<HTMLElement>(".blog-post-preview")',
    "  const snapshot: ScrollSnapshot = {",
    "    x: window.scrollX,",
    "    y: window.scrollY,",
    "    cardId: card?.id || undefined,",
    "    cardTop: card ? card.getBoundingClientRect().top : undefined,",
    "  }",
    "",
    "  history.replaceState(",
    "    { ...(history.state ?? {}), [SCROLL_STATE_KEY]: snapshot },
    '    "",',
    "    window.location.href,",
    "  )",
    "}",
    "",
    "function restoreScrollPosition(snapshot: ScrollSnapshot | undefined, url: URL) {",
    "  const restoreDefault = () => {",
    "    if (url.hash) {",
    "      const el = document.getElementById(decodeURIComponent(url.hash.substring(1)))",
    "      el?.scrollIntoView()",
    "    } else {",
    "      window.scrollTo(0, 0)",
    "    }",
    "  }",
    "",
    "  requestAnimationFrame(() => requestAnimationFrame(() => {",
    "    if (!snapshot) {",
    "      restoreDefault()",
    "      return",
    "    }",
    "",
    "    const card = snapshot.cardId ? document.getElementById(snapshot.cardId) : null",
    "    if (!card || typeof snapshot.cardTop !== 'number') {",
    "      window.scrollTo(snapshot.x, snapshot.y)",
    "      return",
    "    }",
    "",
    "    // Keep the selected card at its original viewport offset while images",
    "    // above it and web fonts finish loading and alter the page height.",
    "    const startedAt = performance.now()",
    "    let lastLayoutChange = startedAt",
    "    let lastCardTop = Number.NaN",
    "    let rafId = 0",
    "    let timeoutId = 0",
    "    const images = Array.from(document.querySelectorAll<HTMLImageElement>('img'))",
    "    let observer: ResizeObserver | undefined",
    "    const cleanup = () => {",
    "      observer?.disconnect()",
    "      if (rafId) cancelAnimationFrame(rafId)",
    "      if (timeoutId) window.clearTimeout(timeoutId)",
    "      images.forEach((image) => image.removeEventListener('load', onLayoutChange))",
    "    }",
    "    const scheduleCorrection = () => {",
    "      lastLayoutChange = performance.now()",
    "      if (!rafId) rafId = requestAnimationFrame(correctPosition)",
    "    }",
    "    const onLayoutChange = () => scheduleCorrection()",
    "    const correctPosition = () => {",
    "      rafId = 0",
    "      const currentCard = snapshot.cardId ? document.getElementById(snapshot.cardId) : null",
    "      if (!currentCard) {",
    "        window.scrollTo(snapshot.x, snapshot.y)",
    "        cleanup()",
    "        return",
    "      }",
    "      const currentTop = currentCard.getBoundingClientRect().top",
    "      const delta = currentTop - snapshot.cardTop!",
    "      if (Math.abs(delta) > 1) window.scrollTo(snapshot.x, Math.max(0, window.scrollY + delta))",
    "      const correctedTop = currentCard.getBoundingClientRect().top",
    "      const now = performance.now()",
    "      if (!Number.isFinite(lastCardTop) || Math.abs(correctedTop - lastCardTop) > 1) lastLayoutChange = now",
    "      lastCardTop = correctedTop",
    "      if (now - startedAt >= 6000 || now - lastLayoutChange >= 900) cleanup()",
    "      else rafId = requestAnimationFrame(correctPosition)",
    "    }",
    "    observer = new ResizeObserver(onLayoutChange)",
    "    observer.observe(document.body)",
    "    images.forEach((image) => { if (!image.complete) image.addEventListener('load', onLayoutChange) })",
    "    document.fonts?.ready.then(onLayoutChange).catch(() => {})",
    "    timeoutId = window.setTimeout(cleanup, 6500)",
    "    correctPosition()",
    "  }))",
    "}",
  ],
  "scroll snapshot helpers",

replaceExactly(
  [
    "async function _navigate(url: URL, isBack: boolean = false) {",
    "  isNavigating = true",
    "  startLoading()",
  ],
  [
    "async function _navigate(url: URL, isBack: boolean = false, source?: Element) {",
    "  if (!isBack) saveCurrentScroll(source)",
    "  isNavigating = true",
    "  startLoading()",
  ],
  "save scroll before navigation",
);

replaceExactly(
  [
    "  // scroll into place and add history",
    "  if (!isBack) {",
    "    if (url.hash) {",
    "      const el = document.getElementById(decodeURIComponent(url.hash.substring(1)))",
    "      el?.scrollIntoView()",
    "    } else {",
    "      window.scrollTo({ top: 0 })",
    "    }",
    "  }",
    "",
    "  // now, patch head, re-executing scripts",
  ],
  [
    "  // Scroll after the DOM and page head have been patched below.",
    "",
    "  // now, patch head, re-executing scripts",
  ],
  "defer scroll handling until after DOM patch",
);

replaceExactly(
  [
    '  const elementsToAdd = html.head.querySelectorAll(":not([data-persist])")',
    "  elementsToAdd.forEach((el) => document.head.appendChild(el))",
    "",
    "  // delay setting the url until now",
  ],
  [
    '  const elementsToAdd = html.head.querySelectorAll(":not([data-persist])")',
    "  elementsToAdd.forEach((el) => document.head.appendChild(el))",
    "",
    "  if (isBack) {",
    "    const snapshot = (history.state ?? {})[SCROLL_STATE_KEY] as ScrollSnapshot | undefined",
    "    restoreScrollPosition(snapshot, url)",
    "  } else if (url.hash) {",
    "    const el = document.getElementById(decodeURIComponent(url.hash.substring(1)))",
    "    el?.scrollIntoView()",
    "  } else {",
    "    window.scrollTo(0, 0)",
    "  }",
    "",
    "  // delay setting the url until now",
  ],
  "restore scroll after DOM and head patch",
);

replaceExactly(
  [
    "async function navigate(url: URL, isBack: boolean = false) {",
    "  if (isNavigating) return",
    "  isNavigating = true",
    "  try {",
    "    await _navigate(url, isBack)",
  ],
  [
    "async function navigate(url: URL, isBack: boolean = false, source?: Element) {",
    "  if (isNavigating) return",
    "  isNavigating = true",
    "  try {",
    "    await _navigate(url, isBack, source)",
  ],
  "pass source through SPA navigation",
);

replaceExactly(
  [
    '    window.addEventListener("click", async (event) => {',
    '      const { url } = getOpts(event) ?? {}',
  ],
  [
    '    window.addEventListener("click", async (event) => {',
    '      const { url, source } = getOpts(event) ?? {}',
  ],
  "capture clicked link source",
);

replaceExactly(
  [
    "      if (isSamePage(url) && url.hash) {",
    "        const el = document.getElementById(decodeURIComponent(url.hash.substring(1)))",
    "        el?.scrollIntoView()",
    '        history.pushState({}, "", url)',
    "        return",
    "      }",
    "",
    "      navigate(url, false)",
  ],
  [
    "      if (isSamePage(url) && url.hash) {",
    "        saveCurrentScroll(source)",
    "        const el = document.getElementById(decodeURIComponent(url.hash.substring(1)))",
    "        el?.scrollIntoView()",
    '        history.pushState({}, "", url)',
    "        return",
    "      }",
    "",
    "      navigate(url, false, source)",
  ],
  "save and pass clicked card",
);

fs.writeFileSync(spaPath, source, "utf8");
console.log("Applied Copypaster scroll restoration patch to Quartz SPA navigation.");
