(function () {
  function enhanceSeasonPicker(wrap) {
    if (!wrap || wrap.classList.contains('season-tabs-ready')) return;

    var blocks = Array.from(wrap.querySelectorAll('.season-block'));
    if (!blocks.length) return;

    var tabList = document.createElement('div');
    tabList.className = 'season-tabs';
    tabList.setAttribute('role', 'tablist');
    tabList.setAttribute('aria-label', 'Choose season');

    blocks.forEach(function (block, index) {
      var header = block.querySelector('.season-header');
      var title  = (block.querySelector('.season-header-title') || {}).textContent || ('Season ' + (index + 1));
      var meta   = (block.querySelector('.season-header-meta')  || {}).textContent || '';
      var panel  = block.querySelector('.season-body');
      var tab    = document.createElement('button');

      title = title.trim();
      meta  = meta.trim();

      if (!block.id) block.id = 'season-panel-' + (index + 1);
      if (panel && !panel.id) panel.id = block.id + '-body';

      tab.type = 'button';
      tab.className = 'season-tab';
      tab.id = 'season-tab-' + (index + 1);
      tab.setAttribute('role', 'tab');
      if (panel) tab.setAttribute('aria-controls', panel.id);
      tab.setAttribute('aria-selected', 'false');
      tab.dataset.seasonIndex = String(index);
      tab.innerHTML = '<span>' + title + '</span><small>' + meta + '</small>';

      if (header) {
        header.setAttribute('aria-hidden', 'true');
        header.tabIndex = -1;
      }

      tabList.appendChild(tab);
    });

    wrap.insertBefore(tabList, wrap.firstChild);
    wrap.classList.add('season-tabs-ready');

    var tabs = Array.from(tabList.querySelectorAll('.season-tab'));

    function selectSeason(index, shouldFocus) {
      blocks.forEach(function (block, blockIndex) {
        var isActive = blockIndex === index;
        var header   = block.querySelector('.season-header');
        var panel    = block.querySelector('.season-body');
        var tab      = tabs[blockIndex];

        block.classList.toggle('open', isActive);

        /* Hide the PANEL (not the whole block) so CSS
           transitions and content-visibility still work correctly */
        if (panel) {
          panel.setAttribute('role', 'tabpanel');
          if (isActive) {
            panel.removeAttribute('hidden');
            panel.setAttribute('aria-hidden', 'false');
          } else {
            panel.setAttribute('hidden', '');
            panel.setAttribute('aria-hidden', 'true');
          }
        }

        if (header) header.setAttribute('aria-expanded', String(isActive));

        if (tab) {
          tab.classList.toggle('active', isActive);
          tab.setAttribute('aria-selected', String(isActive));
          tab.tabIndex = isActive ? 0 : -1;
          if (isActive && tab.scrollIntoView) {
            tab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
          }
          if (shouldFocus && isActive) tab.focus();
        }
      });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        selectSeason(index, false);
      });

      tab.addEventListener('keydown', function (event) {
        var nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft')  nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home')       nextIndex = 0;
        if (event.key === 'End')        nextIndex = tabs.length - 1;
        if (nextIndex !== index) {
          event.preventDefault();
          selectSeason(nextIndex, true);
        }
      });
    });

    var initiallyOpen = blocks.findIndex(function (block) {
      return block.classList.contains('open');
    });

    selectSeason(initiallyOpen >= 0 ? initiallyOpen : 0, false);
  }

  function initSeasonPickers() {
    document.querySelectorAll('.seasons-wrap').forEach(enhanceSeasonPicker);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSeasonPickers);
  } else {
    initSeasonPickers();
  }
})();
