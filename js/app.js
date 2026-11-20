/* запуск игры */
(function (ED) {
  const { $ } = ED.u;

  function init() {
    /* картинки, которые рисуются один раз */
    $('#menu-art').innerHTML = ED.art.menu();
    $('#brief-iskra').innerHTML = ED.art.iskra();
    $('#iskra-face').innerHTML = ED.art.iskra();

    ED.ui.bind();
    ED.game.bind();
    ED.ui.applySettings();
    ED.ui.updateMenu();
    ED.ui.show('menu');

    /* играть → карта города */
    $('#btn-play').addEventListener('click', () => {
      ED.sound.play('click');
      ED.ui.renderMap();
      ED.ui.show('map');
    });

    /* продолжить незаконченное дело */
    $('#btn-continue').addEventListener('click', () => {
      const run = ED.store.data.run;
      if (run) ED.game.start(run.caseId, { fresh: false });
    });

    /* сохраняем перед закрытием вкладки */
    window.addEventListener('beforeunload', () => ED.store.save());
  }

  init();
})(window.ED);
