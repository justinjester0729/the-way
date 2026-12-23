/* "Send to a friend": opens the phone's own share sheet, or copies the link.
   Sends only the page's address, never anything written on the page. */
(function () {
  var b = document.querySelector('.sharebtn');
  if (!b) return;
  var label = b.textContent;
  var link = document.querySelector('link[rel="canonical"]');
  var url = link ? link.href : location.origin + location.pathname;
  function say(t) {
    b.textContent = t;
    setTimeout(function () { b.textContent = label; }, 2500);
  }
  function show() {
    var i = document.getElementById('sharelink');
    if (!i) {
      i = document.createElement('input');
      i.id = 'sharelink';
      i.readOnly = true;
      i.setAttribute('aria-label', 'Link to copy');
      b.insertAdjacentElement('afterend', i);
    }
    i.value = url;
    i.focus();
    i.select();
  }
  function copy() {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return show();
    navigator.clipboard.writeText(url).then(function () { say('Link copied'); }, show);
  }
  b.addEventListener('click', function () {
    if (!navigator.share) return copy();
    navigator.share({ title: document.title.replace(' · The Way', ''), url: url }).catch(function (e) {
      if (e && e.name !== 'AbortError') copy();
    });
  });
})();
