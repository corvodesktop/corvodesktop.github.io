// /reviews/: Corvo's own reviews (cloud/reviews, written in Corvo's Rate tab), every one on
// screen at once and none repeated: a field of cards in staggered columns, each drifting
// at its own pace. The card under the mouse tilts toward it and lights up in its color.
// Reduced motion: the same cards, standing still.
// Words come from users, so they only ever go in as text (never as HTML).
(function () {
  var API = "https://reviews.corvodesktop.com/reviews";
  var list = document.getElementById("rv-list");
  var empty = document.getElementById("rv-empty");
  var avg = document.getElementById("rv-avg");
  var starsEl = document.getElementById("rv-stars");
  var count = document.getElementById("rv-count");
  if (!list || !window.fetch) return;

  var HUES = ["#ff6a2b", "#ffb547", "#3cf2de", "#a78bfa", "#ff5d8f", "#7ee787"];
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ago(t) {
    var d = Math.floor((Date.now() - t) / 864e5);
    if (d < 1) return "today";
    if (d < 2) return "yesterday";
    if (d < 30) return d + " days ago";
    var m = Math.floor(d / 30);
    if (m < 12) return m === 1 ? "a month ago" : m + " months ago";
    var y = Math.floor(d / 365);
    return y <= 1 ? "a year ago" : y + " years ago";
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function starText(n) {
    return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
  }

  function card(r, i) {
    var li = el("li", "rv-cell");
    // Each card drifts on its own clock, so the field never moves in step.
    li.style.setProperty("--dly", (-(i * 1.7) % 9).toFixed(2) + "s");
    li.style.setProperty("--dur", (7 + (i % 4) * 1.3).toFixed(1) + "s");
    li.style.setProperty("--in", i * 70 + "ms");
    var c = el("div", "n-say rv-card");
    c.style.setProperty("--c", HUES[i % HUES.length]);
    var stars = el("span", "n-say-stars", starText(r.stars));
    stars.setAttribute("aria-label", r.stars + " out of 5 stars");
    c.appendChild(stars);
    c.appendChild(el("blockquote", "n-say-text", "“" + r.text + "”"));
    var who = el("p", "n-say-who");
    var name = (r.name || "").trim() || "A Corvo user";
    var badge = el("span", "n-say-avatar", name.charAt(0).toUpperCase());
    badge.setAttribute("aria-hidden", "true");
    who.appendChild(badge);
    who.appendChild(el("b", null, name));
    who.appendChild(el("span", null, " · " + ago(r.created)));
    c.appendChild(who);
    li.appendChild(c);
    if (!still) tilt(c);
    return li;
  }

  /** Leans the card toward the mouse, with a glow where the pointer is. */
  function tilt(c) {
    c.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var b = c.getBoundingClientRect();
      var x = (e.clientX - b.left) / b.width;
      var y = (e.clientY - b.top) / b.height;
      c.style.setProperty("--rx", ((0.5 - y) * 14).toFixed(2) + "deg");
      c.style.setProperty("--ry", ((x - 0.5) * 16).toFixed(2) + "deg");
      c.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      c.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      c.classList.add("lit");
    });
    c.addEventListener("pointerleave", function () {
      c.style.setProperty("--rx", "0deg");
      c.style.setProperty("--ry", "0deg");
      c.classList.remove("lit");
    });
  }

  function show(d) {
    var reviews = (d && d.reviews) || [];
    if (d && d.count && d.average) {
      avg.textContent = d.average.toFixed(1);
      starsEl.textContent = starText(Math.round(d.average));
      count.textContent = "average from " + d.count + (d.count === 1 ? " review" : " reviews");
    } else {
      count.textContent = "No reviews yet";
    }
    if (!reviews.length) {
      empty.hidden = false;
      return;
    }
    list.classList.toggle("few", reviews.length < 3);
    reviews.forEach(function (r, i) {
      list.appendChild(card(r, i));
    });
    list.hidden = false;
  }

  fetch(API)
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .then(show)
    .catch(function () {
      count.textContent = "Reviews couldn't load right now";
    });
})();
