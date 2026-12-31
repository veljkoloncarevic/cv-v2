// "Play full screen" on a game page. Without it, the in-page game still works.
(function () {
  var button = document.querySelector('.game__full');
  var frame = document.querySelector('.game__frame');
  if (!button || !frame || !document.fullscreenEnabled) return;

  button.hidden = false;
  button.addEventListener('click', function () {
    var game = frame.contentWindow;
    // A game can offer its own version, for example to turn the phone sideways.
    if (typeof game.toggleFullscreen === 'function') game.toggleFullscreen();
    else frame.requestFullscreen();
    game.focus();
  });
})();
