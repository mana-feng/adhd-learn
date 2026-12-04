/* 提高内联图的标签可读性，并为复杂图提供放大阅读窗口。 */
(function () {
  "use strict";

  var cloneSequence = 0;
  var idRefAttributes = new Set(["aria-activedescendant", "aria-controls", "aria-describedby",
    "aria-details", "aria-errormessage", "aria-flowto", "aria-labelledby", "aria-owns"]);
  var paintAttributes = new Set(["clip-path", "color-profile", "cursor", "fill", "filter", "marker",
    "marker-end", "marker-mid", "marker-start", "mask", "stroke", "style"]);

  function remapCssUrls(css, ids) {
    // Skip comments and strings outside url(); replace only a mapped local fragment.
    return css.replace(/\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\burl\((\s*)(["']?)(#[^\s"'()\\]+)\2(\s*)\)/gi,
      function (value, before, quote, fragment, after, offset) {
        if (!fragment || /[-\w]/.test(css.charAt(offset - 1))) return value;
        var replacement = ids.get(fragment.slice(1));
        return replacement ? value.slice(0, 4) + before + quote + "#" + replacement + quote + after + ")" : value;
      });
  }

  function namespaceClone(clone) {
    var elements = [clone].concat(Array.from(clone.querySelectorAll("*")));
    var ids = new Map();
    var prefix = "diagram-clone-" + (++cloneSequence) + "-";
    var ordinal = 0;
    elements.forEach(function (element) {
      var original = element.getAttribute("id");
      if (!original) return;
      var id;
      do { id = prefix + (++ordinal); } while (document.getElementById(id));
      if (!ids.has(original)) ids.set(original, id);
      element.setAttribute("id", id);
    });
    if (!ids.size) return;

    elements.forEach(function (element) {
      Array.from(element.attributes).forEach(function (attribute) {
        var value = attribute.value;
        var replacement = value;
        if (idRefAttributes.has(attribute.name)) {
          replacement = value.replace(/[^\t\n\f\r ]+/g, function (id) { return ids.get(id) || id; });
        } else if (attribute.localName === "href" && value.charAt(0) === "#") {
          var id = ids.get(value.slice(1));
          if (id) replacement = "#" + id;
        } else if (paintAttributes.has(attribute.name)) {
          replacement = remapCssUrls(value, ids);
        }
        if (value !== replacement) attribute.value = replacement;
      });
      if (element.localName === "style") {
        var css = element.textContent;
        var rewritten = remapCssUrls(css, ids);
        // SVG styles participate in the document cascade. Scope the clone's URL
        // rules to the stage without increasing their authored specificity.
        if (rewritten !== css) element.textContent = ":where(#diagram-reader-stage) {\n" + rewritten + "\n}";
      }
    });
  }

  function addStyles() {
    var style = document.createElement("style");
    style.textContent = [
      "figure.dia{position:relative}",
      ".diagram-tools{position:absolute;z-index:2;width:44px;height:44px;display:grid;place-items:center}",
      ".diagram-expand{position:relative;isolation:isolate;width:44px;height:44px;border:0;padding:0;display:grid;place-items:center;background:transparent;color:var(--muted,#7b6558);font:inherit;cursor:pointer;transition:color 180ms ease}",
      ".diagram-expand::before{content:\"\";position:absolute;z-index:0;width:30px;height:30px;border:1px solid rgba(128,100,82,.22);border-radius:50%;background:rgba(255,253,249,.88);box-shadow:0 2px 9px rgba(75,54,38,.09);transition:background 180ms ease,border-color 180ms ease,box-shadow 180ms ease}",
      "figure.dia .diagram-expand svg{position:relative;z-index:1;width:18px;min-width:18px;max-width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
      ".diagram-expand:hover{color:#b95e3c}.diagram-expand:hover::before{background:#fff9f5;border-color:rgba(194,98,62,.42);box-shadow:0 4px 12px rgba(125,70,43,.14)}",
      ".diagram-zoom,.diagram-close{min-height:44px;border:1px solid var(--border,#d9e0ea);background:var(--card,#fff);color:var(--fg,#172033);font:inherit;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(25,38,60,.16)}",
      ".diagram-zoom:hover,.diagram-close:hover{background:var(--quote-bg,#f2f5f8)}",
      ".diagram-expand:focus-visible,.diagram-zoom:focus-visible,.diagram-close:focus-visible,.diagram-reader-stage:focus-visible{outline:3px solid #c8724e;outline-offset:3px}",
      "#diagram-reader{box-sizing:border-box;width:min(1120px,calc(100% - 24px));height:fit-content;max-height:calc(100dvh - 24px);border:1px solid var(--border,#d9e0ea);border-radius:16px;padding:0;overflow:hidden;background:var(--card,#fff);color:var(--fg,#172033);box-shadow:0 20px 65px rgba(0,0,0,.3)}",
      "#diagram-reader::backdrop{background:rgba(20,28,42,.52)}",
      ".diagram-reader-sheet{box-sizing:border-box;max-height:calc(100dvh - 28px);display:flex;flex-direction:column;padding:18px}",
      ".diagram-reader-head{flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}",
      ".diagram-reader-title{margin:0;font-size:1.1em;line-height:1.35;min-width:0}",
      ".diagram-reader-actions{display:flex;flex-shrink:0;align-items:center;gap:7px}",
      ".diagram-zoom{min-width:44px;border-radius:9px;padding:8px}.diagram-close{min-width:44px;border-radius:9px;padding:8px;font-size:1.25em}",
      ".diagram-reader-help{flex-shrink:0;margin:0 0 12px;font-size:.85em;line-height:1.5;color:var(--muted,#7b6558)}",
      ".diagram-reader-stage{flex:0 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;border:1px solid var(--border,#d9e0ea);border-radius:10px;background:var(--quote-bg,#f4f7fb);padding:16px}",
      ".diagram-reader-stage svg{display:block;width:calc(var(--diagram-base-width,760px) * var(--diagram-zoom,1));min-width:0;max-width:none;height:auto;margin:0}",
      ".diagram-reader-stage svg text{paint-order:stroke;stroke:var(--card,#fff);stroke-width:.7px;stroke-linejoin:round}",
      ".diagram-reader-caption{max-width:65ch;margin:20px 0 0;font-size:.9em;line-height:1.8;overflow-wrap:anywhere}",
      ".diagram-reader-caption>p{margin:0;font:inherit;line-height:inherit;color:inherit}",
      ".diagram-reader-caption>p+p{margin-top:20px}",
      "@media(max-width:640px){",
      "figure.dia .diagram-tools,[data-module] figure.dia .diagram-tools,[data-module] figure.dia:is([data-ml-diagram=wide],.ml-explainer) > .diagram-tools{position:sticky;left:0!important;right:auto;top:auto!important;width:100%;height:auto;display:flex;justify-content:flex-end;margin:0 0 4px}",
      "[data-module] figure.dia:is([data-ml-diagram=wide],.ml-explainer) > svg{grid-row:2}",
      ".diagram-reader-sheet{padding:12px}.diagram-reader-stage{padding:10px}.diagram-reader-title{font-size:1em}.diagram-reader-head{align-items:flex-start;flex-wrap:wrap;gap:8px}.diagram-reader-actions{margin-left:auto}}"
    ].join("");
    document.head.appendChild(style);
  }

  function increaseSmallLabels(svg) {
    Array.prototype.forEach.call(svg.querySelectorAll("text[font-size]"), function (text) {
      if (text.dataset.diagramFontAdjusted) return;
      var original = parseFloat(text.getAttribute("font-size"));
      if (!isFinite(original) || original >= 12) return;
      var adjusted = Math.min(12.8, Math.max(11.7, original * 1.15));
      text.dataset.diagramFontAdjusted = String(original);
      text.setAttribute("font-size", String(adjusted));
    });
  }

  function makeDialog() {
    var dialog = document.createElement("dialog");
    dialog.id = "diagram-reader";
    dialog.setAttribute("aria-labelledby", "diagram-reader-title");
    dialog.innerHTML = "<div class=\"diagram-reader-sheet\"><div class=\"diagram-reader-head\"><h2 class=\"diagram-reader-title\" id=\"diagram-reader-title\">图示放大阅读</h2><div class=\"diagram-reader-actions\"><button class=\"diagram-zoom\" type=\"button\" data-change=\"-0.2\" aria-label=\"缩小图示\">−</button><button class=\"diagram-zoom\" type=\"button\" data-change=\"0.2\" aria-label=\"放大图示\">＋</button><button class=\"diagram-close\" type=\"button\" aria-label=\"关闭放大图示\">×</button></div></div><div class=\"diagram-reader-stage\" id=\"diagram-reader-stage\"></div></div>";
    dialog.querySelector(".diagram-close").addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (event) { if (event.target === dialog) dialog.close(); });
    document.body.appendChild(dialog);
    var stage = dialog.querySelector("#diagram-reader-stage");
    stage.tabIndex = 0;
    stage.setAttribute("role", "region");
    stage.setAttribute("aria-label", "图示；放大后可左右滑动，或聚焦后用方向键移动");
    var help = document.createElement("p");
    help.className = "diagram-reader-help";
    help.textContent = "按原图尺寸读细节；点 − 看更大范围。可滑动图示，或 Tab 到图示后用方向键、Home / End 移动。";
    stage.before(help);
    stage.addEventListener("keydown", function (event) {
      if (event.target !== stage || event.altKey || event.metaKey || event.ctrlKey) return;
      var x = stage.scrollLeft, y = stage.scrollTop;
      var page = Math.max(40, stage.clientHeight * 0.85);
      switch (event.key) {
        case "ArrowLeft": x -= 60; break;
        case "ArrowRight": x += 60; break;
        case "ArrowUp": y -= 60; break;
        case "ArrowDown": y += 60; break;
        case "PageUp": y -= page; break;
        case "PageDown": y += page; break;
        case "Home": x = 0; y = 0; break;
        case "End": x = stage.scrollWidth; y = stage.scrollHeight; break;
        case " ": y += event.shiftKey ? -page : page; break;
        default: return;
      }
      // Do not let a non-overflowing axis hand keyboard scrolling to the page.
      event.preventDefault();
      stage.scrollTo({left: x, top: y, behavior: "instant"});
    });
    dialog.addEventListener("close", function () {
      // A queued close event may belong to an earlier opening of this dialog.
      // Never release the current opening's scroll lock or reading position.
      if (dialog.open) return;
      stage.replaceChildren();
      var saved = dialog._readingPosition;
      if (!saved) return;
      dialog._readingPosition = null;
      document.documentElement.style.overflow = saved.overflow;
      document.documentElement.style.scrollbarGutter = saved.gutter;
      if (saved.trigger && saved.trigger.isConnected) saved.trigger.focus({preventScroll: true});
      window.scrollTo({left: saved.x, top: saved.y, behavior: "instant"});
    });
    return dialog;
  }

  // Rebuild only readable text and explicit line breaks; never clone caption HTML.
  function captionParagraphs(caption) {
    var paragraphs = [];
    var current = document.createElement("p");
    function finishParagraph() {
      if (current.textContent.trim()) {
        current.normalize();
        if (current.firstChild.nodeType === 3) current.firstChild.nodeValue = current.firstChild.nodeValue.trimStart();
        if (current.lastChild.nodeType === 3) current.lastChild.nodeValue = current.lastChild.nodeValue.trimEnd();
        paragraphs.push(current);
      }
      current = document.createElement("p");
    }
    function read(node) {
      if (node.nodeType === 3) {
        current.appendChild(document.createTextNode(node.nodeValue));
        return;
      }
      if (node.nodeType !== 1) return;
      var name = node.tagName;
      // Glossary buttons wrap authored words; keep their text, never their controls.
      if (name === "BUTTON" && node.classList.contains("glossary-term") && node.hasAttribute("data-glossary-id")) {
        Array.prototype.forEach.call(node.childNodes, read);
        return;
      }
      if (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|BUTTON|INPUT|SELECT|TEXTAREA|IFRAME|OBJECT)$/.test(name)) return;
      if (name === "BR") {
        current.appendChild(document.createElement("br"));
        return;
      }
      if (name === "P") finishParagraph();
      Array.prototype.forEach.call(node.childNodes, read);
      if (name === "P") finishParagraph();
    }
    read(caption);
    finishParagraph();
    return paragraphs;
  }

  function openDialog(dialog, figure, original) {
    if (dialog.open) return;
    var stage = dialog.querySelector("#diagram-reader-stage");
    var clone = original.cloneNode(true);
    namespaceClone(clone);
    stage.replaceChildren(clone);
    var caption = figure.querySelector("figcaption");
    var paragraphs = caption ? captionParagraphs(caption) : [];
    if (paragraphs.length) {
      // Keep one caption container; old single-paragraph captions keep their p.
      var explanation = paragraphs.length === 1 ? paragraphs[0] : document.createElement("div");
      explanation.className = "diagram-reader-caption";
      if (paragraphs.length > 1) paragraphs.forEach(function (paragraph) { explanation.appendChild(paragraph); });
      stage.appendChild(explanation);
    }
    stage.style.setProperty("--diagram-zoom", "1");
    dialog.querySelector("#diagram-reader-title").textContent = "图示放大阅读";
    // Cancel a pending smooth anchor scroll before saving the reading position.
    window.scrollTo({left: window.scrollX, top: window.scrollY, behavior: "instant"});
    // Native close restores focus before its queued close event is dispatched.
    // A rapid reopen must keep the original styles, not save our own lock.
    var pendingClose = dialog._readingPosition;
    dialog._readingPosition = {
      x: window.scrollX, y: window.scrollY, trigger: document.activeElement,
      overflow: pendingClose ? pendingClose.overflow : document.documentElement.style.overflow,
      gutter: pendingClose ? pendingClose.gutter : document.documentElement.style.scrollbarGutter
    };
    // Overlay scrollbars take no layout space. Adding a gutter there would
    // narrow the article on mobile and trigger scroll anchoring while opening.
    if (window.innerWidth > document.documentElement.clientWidth) {
      document.documentElement.style.scrollbarGutter = "stable";
    }
    document.documentElement.style.overflow = "hidden";
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    var viewBox = original.viewBox && original.viewBox.baseVal;
    var natural = viewBox && viewBox.width > 0 ? viewBox.width : parseFloat(original.getAttribute("width")) || 640;
    var style = window.getComputedStyle(stage);
    var available = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    // Keep labels at their authored scale on narrow screens; pan instead of shrinking.
    stage.style.setProperty("--diagram-base-width", Math.max(natural, available) + "px");
    stage.scrollLeft = 0;
    stage.scrollTop = 0;
  }

  var compactTools = window.matchMedia("(max-width:640px)");

  function placeTools(figure, tools, svg) {
    if (compactTools.matches) {
      tools.style.removeProperty("left");
      tools.style.removeProperty("top");
      return;
    }
    var figureBox = figure.getBoundingClientRect();
    var svgBox = svg.getBoundingClientRect();
    // The absolute tool lives in the figure's scrollable content coordinates.
    // Convert the visible SVG edge back into those coordinates so horizontal
    // panning cannot carry the control off screen. Keep small centered drawings
    // and any text above the SVG anchored to the same edge as before.
    tools.style.left = (figure.scrollLeft + Math.max(0, Math.round(Math.min(svgBox.right, figureBox.right) - figureBox.left - 44))) + "px";
    tools.style.top = (figure.scrollTop + Math.max(0, Math.round(svgBox.top - figureBox.top + 5))) + "px";
  }

  function addButton(figure, dialog, svg) {
    if (figure.querySelector(".diagram-tools")) return;
    var tools = document.createElement("div");
    tools.className = "diagram-tools";
    var button = document.createElement("button");
    button.type = "button";
    button.className = "diagram-expand";
    button.innerHTML = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"10.5\" cy=\"10.5\" r=\"5.5\"></circle><path d=\"m14.5 14.5 4 4\"></path></svg>";
    button.setAttribute("aria-label", "放大阅读此图");
    button.addEventListener("click", function () { openDialog(dialog, figure, svg); });
    tools.appendChild(button);
    svg.parentNode.insertBefore(tools, svg);
    var position = function () { placeTools(figure, tools, svg); };
    position();
    figure.addEventListener("scroll", position, { passive: true });
    return position;
  }

  function run() {
    addStyles();
    var dialog = makeDialog();
    dialog.querySelectorAll(".diagram-zoom").forEach(function (button) {
      button.addEventListener("click", function () {
        var stage = dialog.querySelector("#diagram-reader-stage");
        var current = parseFloat(stage.style.getPropertyValue("--diagram-zoom")) || 1;
        var next = Math.max(0.25, Math.min(3, current + parseFloat(button.dataset.change)));
        stage.style.setProperty("--diagram-zoom", String(next));
      });
    });
    var positions = [];
    Array.prototype.forEach.call(document.querySelectorAll("figure.dia"), function (figure) {
      var svg = figure.querySelector("svg");
      if (!svg) return;
      increaseSmallLabels(svg);
      var position = addButton(figure, dialog, svg);
      if (position) positions.push(position);
    });
    window.addEventListener("resize", function () {
      positions.forEach(function (position) { position(); });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
