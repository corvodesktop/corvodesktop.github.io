// "want the new stuff first?": Corvo's email list (cloud/reviews/src/news.ts). The section
// and every link to it ([data-news], also the copies in the phone menu) stay hidden until
// the server says sign-ups are open.
(function () {
  var API = "https://reviews.corvodesktop.com/news";
  var sec = document.getElementById("news");
  var form = document.getElementById("news-form");
  var note = document.getElementById("news-note");
  if (!sec || !form || !note || !window.fetch) return;

  fetch(API)
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .then(function (d) {
      if (!d || !d.on) return;
      sec.hidden = false;
      document.querySelectorAll("[data-news]").forEach(function (e) {
        e.hidden = false;
      });
      // Came in on corvodesktop.com/#news: the box was still hidden when the browser looked.
      if (location.hash === "#news") sec.scrollIntoView({ block: "center" });
    })
    .catch(function () {});

  // A link to the box: show it in the middle, ready to type in.
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest('a[href="#news"]')) return;
    e.preventDefault();
    history.replaceState(null, "", "#news");
    sec.scrollIntoView({ block: "center" });
    if (!form.hidden) form.elements.email.focus({ preventScroll: true });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = form.querySelector("button");
    if (btn.disabled) return;
    btn.disabled = true;
    note.textContent = "sending…";
    fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.elements.email.value, website: form.elements.website.value }),
    })
      .then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok || !d.ok) throw new Error(d.error || "That didn't work. Try again in a minute?");
          form.hidden = true;
          note.tabIndex = -1; // (the button they were on is gone)
          note.textContent = "check your email 👀 press the button in it and you're in. not there? look in spam";
          note.focus({ preventScroll: true });
        });
      })
      .catch(function (err) {
        btn.disabled = false;
        note.textContent = err instanceof TypeError || err instanceof SyntaxError ? "Couldn't connect. Check your internet and try again?" : err.message;
      });
  });
})();
