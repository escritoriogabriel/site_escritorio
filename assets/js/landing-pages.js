(function () {
  var toggle = document.querySelector('.cro-menu-toggle');
  var nav = document.getElementById('cro-main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var mobileCta = document.querySelector('.cro-mobile-cta');
  if (mobileCta) {
    var onScroll = function () {
      if (window.scrollY > 280) {
        mobileCta.classList.add('is-scroll-visible');
      } else {
        mobileCta.classList.remove('is-scroll-visible');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  var filterButtons = document.querySelectorAll('[data-blog-filter]');
  var blogCards = document.querySelectorAll('[data-blog-grid] .cro-blog-card');
  if (filterButtons.length && blogCards.length) {
    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var selected = btn.getAttribute('data-blog-filter');
        filterButtons.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        blogCards.forEach(function (card) {
          var cat = card.getAttribute('data-category');
          var show = selected === 'all' || cat === selected;
          card.hidden = !show;
        });
      });
    });
  }
})();
