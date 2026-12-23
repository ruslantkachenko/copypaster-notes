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
  [
    "function stopLoading() {",
    '  const loadingBar = document.querySelector(".navigation-progress")',
    "  if (loadingBar) {",
    "    loadingBar.remove()",
    "  }",
    "}",
    "",
    "// Keep the source page's scroll position in its own history entry. For feed",
    "// cards, also remember the card's viewport offset to correct layout shifts.",
    "type ScrollSnapshot = {",
    "  x: number",
    "  y: number",
    "  cardId?: string",
    "  cardTop?: number",
    "}",
    "",
    'const SCROLL_STATE_KEY = "copypasterScrollPosition"',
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
    "    { ...(history.state ?? {}), [SCROLL_STATE_KEY]: snapshot },",
    '    "",',
    "    window.location.href,",
    "  )",
    "}",
    "",
    "function restoreScrollPosition(snapshot: ScrollSnapshot | undefined, url: URL) {",
    "  // Wait for micromorph and the browser's next layout pass before measuring",
    "  // the restored card. This avoids returning to the top of a long feed.",
    "  requestAnimationFrame(() => {",
    "    requestAnimationFrame(() => {",
    "      if (snapshot) {",
    "        const card = snapshot.cardId ? document.getElementById(snapshot.cardId) : null",
    "        if (card && typeof snapshot.cardTop === 'number') {",
    "          const delta = card.getBoundingClientRect().top - snapshot.cardTop",
    "          window.scrollTo(snapshot.x, Math.max(0, window.scrollY + delta))",
    "        } else {",
    "          window.scrollTo(snapshot.x, snapshot.y)",
    "        }",
    "        return",
    "      }",
    "",
    "      if (url.hash) {",
    "        const el = document.getElementById(decodeURIComponent(url.hash.substring(1)))",
    "        el?.scrollIntoView()",
    "      } else {",
    "        window.scrollTo(0, 0)",
    "      }",
    "    })",
    "  })",
    "}",
  ],
  "scroll snapshot helpers",
);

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
