(function () {
  "use strict";

  var script = document.currentScript;
  if (!script) {
    var scripts = document.querySelectorAll('script[src*="widget.js"][data-project]');
    script = scripts[scripts.length - 1];
  }
  if (!script) return;

  var rawProject = (script.getAttribute("data-project") || "demo").trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])$/.test(rawProject)) {
    console.warn("[r8] Invalid data-project slug:", rawProject);
    return;
  }

  var layout = script.getAttribute("data-layout") || "masonry";
  var theme = script.getAttribute("data-theme") || "light";
  var accent = script.getAttribute("data-accent") || "#1D4ED8";
  var radius = script.getAttribute("data-radius") || "12";
  var ratings = script.getAttribute("data-ratings") || "true";
  var dates = script.getAttribute("data-dates") || "true";
  var featured = script.getAttribute("data-featured") || "false";
  var tag = script.getAttribute("data-tag") || "";
  var hideBadge = script.getAttribute("data-hide-badge") || "false";
  var targetSelector = script.getAttribute("data-target") || "";

  var origin;
  try {
    origin = new URL(script.src, window.location.href).origin;
  } catch (e) {
    origin = window.location.origin;
  }

  var embedId = "r8-" + Math.random().toString(36).slice(2, 10);
  var params = new URLSearchParams({
    layout: layout,
    theme: theme,
    accent: accent,
    radius: radius,
    ratings: ratings,
    dates: dates,
    featured: featured,
    hideBadge: hideBadge,
    embedId: embedId,
  });
  if (tag) params.set("tag", tag);

  var iframe = document.createElement("iframe");
  iframe.id = embedId;
  iframe.src = origin + "/embed/" + encodeURIComponent(rawProject) + "?" + params.toString();
  iframe.title = "Wall of Love powered by r8";
  iframe.loading = "lazy";
  iframe.setAttribute("frameborder", "0");
  iframe.setAttribute("scrolling", "no");
  iframe.style.width = "100%";
  iframe.style.border = "0";
  iframe.style.display = "block";
  iframe.style.overflow = "hidden";
  iframe.style.background = "transparent";
  iframe.style.minHeight = layout === "badge" ? "96px" : layout === "marquee" ? "320px" : "420px";
  iframe.style.transition = "height 180ms ease";

  window.addEventListener("message", function (event) {
    if (event.origin !== origin) return;
    var data = event.data;
    if (!data || data.type !== "r8-resize" || data.embedId !== embedId) return;
    var nextHeight = Number(data.height);
    if (Number.isFinite(nextHeight) && nextHeight > 40 && nextHeight < 8000) {
      iframe.style.height = Math.ceil(nextHeight) + "px";
    }
  });

  var mountPoint = targetSelector ? document.querySelector(targetSelector) : null;
  if (mountPoint) {
    mountPoint.appendChild(iframe);
  } else if (script.parentNode) {
    script.parentNode.insertBefore(iframe, script.nextSibling);
  }
})();
