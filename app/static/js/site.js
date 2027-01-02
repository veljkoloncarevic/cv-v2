// Enhancements on the public site: the dark mode switch and the mobile nav toggle.
// Nothing here is required to render or index the page.
(function () {
  var root = document.documentElement, button = document.querySelector('.themeswitch');
  if (!button) return;
  function show() {                          // the switch says what it changes to
    var dark = root.dataset.theme === 'dark';
    button.querySelector('i').className = 'fa-solid ' + (dark ? 'fa-sun' : 'fa-moon');
    button.querySelector('span').textContent = dark ? 'Light mode' : 'Dark mode';
  }
  button.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('site-theme', root.dataset.theme); } catch (e) {}
    show();
  });
  root.addEventListener('themechange', show);
  show();
  button.hidden = false;
})();

(function () {
  var toggle = document.querySelector('.topbar__toggle');
  var nav = document.getElementById('topnav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  // Close the menu when a link is tapped or the viewport grows past the breakpoint.
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  window.matchMedia('(min-width: 721px)').addEventListener('change', function (e) {
    if (e.matches) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
})();
