// /reviews/: every one of Corvo's own reviews (cloud/reviews, written in its Rate tab).
// Words come from users, so they only ever go in as text (never as HTML).
(function () {
  var API = "https://reviews.corvodesktop.com/reviews";
  var list = document.getElementById("rv-list");
  var empty = document.getElementById("rv-empty");
  var avg = document.getElementById("rv-avg");
  var starsEl = document.getElementById("rv-stars");
  var count = document.getElementById("rv-count");
  if (!list || !window.fetch) return;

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

  function card(r) {
    var li = el("li", "n-say");
    var stars = el("span", "n-say-stars", starText(r.stars));
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", r.stars + " out of 5 stars");
    li.appendChild(stars);
    li.appendChild(el("blockquote", "n-say-text", "\u201c" + r.text + "\u201d"));
    var who = el("p", "n-say-who");
    who.appendChild(el("b", null, (r.name || "").trim() || "A Corvo user"));
    who.appendChild(el("span", null, ", " + ago(r.created)));
    li.appendChild(who);
    return li;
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
    reviews.forEach(function (r) {
      list.appendChild(card(r));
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
