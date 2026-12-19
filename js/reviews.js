// "Let our users speak for us": Corvo's own reviews (cloud/reviews), written in Corvo's
// Rate tab. The section stays hidden until there's at least one worth showing.
// Words come from users, so they only ever go in as text (never as HTML).
(function () {
  var API = "https://reviews.corvodesktop.com/reviews";
  var MAX = 6;
  var sec = document.getElementById("reviews");
  var grid = document.getElementById("says-grid");
  var score = document.getElementById("says-score");
  if (!sec || !grid || !window.fetch) return;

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

  fetch(API)
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .then(function (d) {
      if (!d || !d.reviews || !d.reviews.length) return;
      if (d.count && d.average) {
        score.textContent = "";
        score.appendChild(el("b", null, d.average.toFixed(1) + " ★"));
        score.appendChild(document.createTextNode(" average from " + d.count + (d.count === 1 ? " review" : " reviews")));
      }
      d.reviews.slice(0, MAX).forEach(function (r, i) {
        var li = el("li", "n-say");
        li.style.setProperty("--i", i);
        var stars = el("span", "n-say-stars", "★★★★★".slice(0, r.stars) + "☆☆☆☆☆".slice(0, 5 - r.stars));
        stars.setAttribute("aria-label", r.stars + " out of 5 stars");
        li.appendChild(stars);
        li.appendChild(el("blockquote", "n-say-text", "“" + r.text + "”"));
        var who = el("p", "n-say-who");
        var name = (r.name || "").trim() || "A Corvo user";
        var badge = el("span", "n-say-avatar", name.charAt(0).toUpperCase());
        badge.setAttribute("aria-hidden", "true");
        who.appendChild(badge);
        who.appendChild(el("b", null, name));
        who.appendChild(el("span", null, " · " + ago(r.created)));
        li.appendChild(who);
        grid.appendChild(li);
      });
      sec.hidden = false;
    })
    .catch(function () {});
})();
