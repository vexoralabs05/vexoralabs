/* ==========================================================================
   Vexora Labs — shared behaviour for every page.
   Depends on: assets/js/data.js (VEXORA_DATA).
   Works without any CDN script.
   ========================================================================== */

(function () {
  'use strict';

  var DATA = window.VEXORA_DATA || {
    business: { whatsappNumber: '94727397294' },
    softwares: [],
    vpnPlans: [],
    vpnConfigs: []
  };

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[c];
    });
  }

  function money(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function whatsappUrl(text) {
    var base = 'https://wa.me/' + DATA.business.whatsappNumber;
    return text ? base + '?text=' + encodeURIComponent(text) : base;
  }

  function openWhatsApp(text) {
    var url = whatsappUrl(text);
    var win = window.open(url, '_blank');

    if (win) {
      win.opener = null;
    } else {
      window.location.href = url;
    }
  }

  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }

  function $$(sel, ctx) {
    return Array.prototype.slice.call(
      (ctx || document).querySelectorAll(sel)
    );
  }

  /* ---------- toast ---------- */

  var toastTimer;

  function toast(message, type) {
    var el = $('#vx-toast');

    if (!el) {
      el = document.createElement('div');
      el.id = 'vx-toast';
      el.className = 'vx-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }

    el.textContent = message;
    el.dataset.type = type || 'success';
    el.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2600);
  }

  /* ---------- clipboard ---------- */

  window.copyToClipboard = function (text, message) {
    text = String(text == null ? '' : text);

    if (!text.trim()) {
      toast('Nothing to copy.', 'error');
      return;
    }

    function done() {
      toast(message || 'Copied to clipboard');
    }

    function fallback() {
      var ta = document.createElement('textarea');

      ta.value = text;
      ta.setAttribute('readonly', '');

      ta.style.cssText =
        'position:fixed;top:-1000px;left:-1000px;opacity:0;';

      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);

      var ok = false;

      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }

      document.body.removeChild(ta);

      if (ok) {
        done();
      } else {
        toast('Could not copy. Please copy it manually.', 'error');
      }
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  };

  /* ---------- scroll reveal ---------- */

  var revealObserver = null;

  function observeReveal(root) {
    var targets = $$('[data-aos]', root).concat(
      $$('.stagger-cards', root)
    );

    if (!targets.length) return;

    if (!('IntersectionObserver' in window) || reduceMotion) {
      targets.forEach(function (el) {
        el.classList.add('aos-animate', 'revealed');
      });
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;

          var el = entry.target;
          var delay = parseInt(
            el.getAttribute('data-aos-delay') || '0',
            10
          );

          setTimeout(function () {
            el.classList.add('aos-animate', 'revealed');
          }, delay);

          revealObserver.unobserve(el);
        });
      }, {
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.08
      });
    }

    targets.forEach(function (el) {
      if (
        !el.classList.contains('aos-animate') &&
        !el.classList.contains('revealed')
      ) {
        revealObserver.observe(el);
      }
    });
  }

  /* ---------- mobile menu ---------- */

  function initMenu() {
    var btn = $('#mobile-menu-btn');
    var menu = $('#mobile-menu');
    var icon = $('#menu-icon');

    if (!btn || !menu) return;

    function setOpen(open) {
      menu.hidden = !open;

      btn.setAttribute(
        'aria-expanded',
        open ? 'true' : 'false'
      );

      btn.setAttribute(
        'aria-label',
        open ? 'Close navigation' : 'Open navigation'
      );

      if (icon) {
        icon.className = open
          ? 'fa-solid fa-xmark'
          : 'fa-solid fa-bars';
      }
    }

    setOpen(false);

    btn.addEventListener('click', function () {
      setOpen(menu.hidden);
    });

    menu.addEventListener('click', function (e) {
      var link = e.target.closest('a');

      if (link) {
        setOpen(false);
      }

      var toggle = e.target.closest('.mobile-nav-group-toggle');

      if (toggle) {
        var submenu = toggle.nextElementSibling;

        var expanded =
          toggle.getAttribute('aria-expanded') === 'true';

        toggle.setAttribute(
          'aria-expanded',
          expanded ? 'false' : 'true'
        );

        if (submenu) {
          submenu.hidden = expanded;
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setOpen(false);

        $$('.nav-dropdown.open').forEach(function (d) {
          d.classList.remove('open');

          var b = $('.nav-trigger', d);

          if (b) {
            b.setAttribute('aria-expanded', 'false');
          }
        });
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 960) {
        setOpen(false);
      }
    });
  }

  /* ---------- desktop dropdowns ---------- */

  function initDropdowns() {
    $$('.nav-trigger').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.stopPropagation();

        var parent = button.closest('.nav-dropdown');

        if (!parent) return;

        var willOpen = !parent.classList.contains('open');

        $$('.nav-dropdown.open').forEach(function (item) {
          item.classList.remove('open');

          var trigger = $('.nav-trigger', item);

          if (trigger) {
            trigger.setAttribute('aria-expanded', 'false');
          }
        });

        if (willOpen) {
          parent.classList.add('open');

          button.setAttribute('aria-expanded', 'true');
        }
      });
    });

    document.addEventListener('click', function (event) {
      if (!event.target.closest('.nav-dropdown')) {
        $$('.nav-dropdown.open').forEach(function (item) {
          item.classList.remove('open');

          var trigger = $('.nav-trigger', item);

          if (trigger) {
            trigger.setAttribute('aria-expanded', 'false');
          }
        });
      }
    });
  }

  /* ---------- active navigation ---------- */

  function initActiveNav() {
    function route(path) {
      return path.toLowerCase().replace(/\.html$/, '').replace(/\/$/, '') || '/';
    }
    var page = route(location.pathname);
    if (page === '/index') page = '/';
    var inTools = ['/password-generator', '/word-counter', '/text-case-converter', '/url-encoder-decoder'].includes(page);
    $$('[data-nav-page]').forEach(function (a) {
      var target = route(a.pathname);
      var section = inTools && target === '/free-tools';
      if (target === page || section) {
        a.setAttribute('aria-current', section ? 'location' : 'page');
        a.classList.add('is-current');

        var dropdown = a.closest('.nav-dropdown, .mobile-nav-group');

        if (dropdown) {
          var trigger = $('.nav-trigger, .mobile-nav-group-toggle', dropdown);

          if (trigger) {
            trigger.classList.add('is-current');
          }
        }
      }
    });
  }

  /* ---------- animated counters ---------- */

  function initCounters() {
    var counters = $$('[data-counter]');

    if (!counters.length) return;

    function format(el, value) {
      el.textContent =
        Math.round(value).toLocaleString('en-US') +
        (el.getAttribute('data-suffix') || '');
    }

    function stop(el) {
      if (el._counterRaf) {
        cancelAnimationFrame(el._counterRaf);
        el._counterRaf = null;
      }
    }

    function run(el) {
      var end =
        parseFloat(el.getAttribute('data-counter')) || 0;

      stop(el);

      if (reduceMotion) {
        format(el, end);
        return;
      }

      var start = null;
      var duration =
        parseInt(el.getAttribute('data-duration'), 10) || 3500;

      format(el, 0);

      function tick(ts) {
        if (start === null) start = ts;

        var p = Math.min((ts - start) / duration, 1);

        format(
          el,
          end * (1 - Math.pow(1 - p, 3))
        );

        if (p < 1) {
          el._counterRaf = requestAnimationFrame(tick);
        } else {
          el._counterRaf = null;
        }
      }

      el._counterRaf = requestAnimationFrame(tick);
    }

    if (!('IntersectionObserver' in window)) {
      counters.forEach(function (el) {
        format(
          el,
          parseFloat(el.getAttribute('data-counter')) || 0
        );
      });

      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        var shouldRepeat =
          el.getAttribute('data-counter-repeat') === 'true';

        if (entry.isIntersecting) {
          run(el);
          if (!shouldRepeat) {
            io.unobserve(el);
          }
        } else if (shouldRepeat) {
          stop(el);
          format(el, 0);
        }
      });
    }, {
      threshold: 0.25
    });

    counters.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------- hero particles ---------- */

  function initParticles() {
    var host = $('#hero-particles');

    if (!host || reduceMotion) return;

    var count = window.innerWidth < 640 ? 14 : 28;

    for (var i = 0; i < count; i++) {
      var s = document.createElement('span');

      s.className = 'particle';
      s.style.left = Math.random() * 100 + '%';

      s.style.animationDuration =
        9 + Math.random() * 14 + 's';

      s.style.animationDelay =
        -Math.random() * 20 + 's';

      var size = 2 + Math.random() * 3;

      s.style.width = s.style.height = size + 'px';

      host.appendChild(s);
    }
  }

  /* ---------- back to top ---------- */

  function initBackToTop() {
    var btn = document.createElement('button');

    btn.type = 'button';
    btn.className = 'back-to-top';

    btn.setAttribute('aria-label', 'Back to top');

    btn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';

    btn.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? 'auto' : 'smooth'
      });
    });

    document.body.appendChild(btn);

    var ticking = false;

    window.addEventListener('scroll', function () {
      if (ticking) return;

      ticking = true;

      requestAnimationFrame(function () {
        btn.classList.toggle(
          'show',
          window.scrollY > 600
        );

        ticking = false;
      });
    }, {
      passive: true
    });
  }

  /* ---------- footer year ---------- */

  function initYear() {
    var y = new Date().getFullYear();

    $$('#footer-year, #footerYear, [data-year]').forEach(
      function (el) {
        el.textContent = y;
      }
    );
  }

  /* ---------- software WhatsApp ordering ---------- */

  window.orderSoftwareViaWhatsApp = function (id) {
    var sw = (DATA.softwares || []).filter(function (s) {
      return s.id === id;
    })[0];
    if (sw && sw.inStock === false) return;

    var lines = [
      'Hello Vexora Labs! 👋',
      '',
      "I'd like to order:",
      '📦 *' + (sw ? sw.name : 'Software') + '*'
    ];

    if (sw) {
      lines.push('💰 Price: LKR ' + money(sw.price));
    }

    lines.push(
      '',
      'Please share payment & delivery details. Thank you!'
    );

    openWhatsApp(lines.join('\n'));
  };

  /* ---------- FAQ ---------- */

  window.toggleFaq = function (btn) {
    var item = btn.closest('.faq-item');

    if (!item) return;

    var wasActive = item.classList.contains('active');

    $$('.faq-item.active').forEach(function (el) {
      el.classList.remove('active');

      var b = $('.faq-toggle', el);

      if (b) {
        b.setAttribute('aria-expanded', 'false');
      }
    });

    if (!wasActive) {
      item.classList.add('active');
      btn.setAttribute('aria-expanded', 'true');
    }
  };

  /* ---------- public Vexora API ---------- */

  window.Vexora = {
    data: DATA,
    esc: esc,
    money: money,
    whatsappUrl: whatsappUrl,
    openWhatsApp: openWhatsApp,
    toast: toast,
    reveal: observeReveal,
    $: $,
    $$: $$,
    reduceMotion: reduceMotion
  };

  /* ---------- boot ---------- */

  function boot() {
    initMenu();
    initDropdowns();
    initActiveNav();
    $$('[data-product-availability]').forEach(function (badge) {
      var product = (DATA.softwares || []).find(function (item) {
        return item.id === badge.dataset.productAvailability;
      });
      if (!product || product.inStock === false) return;
      var link = document.createElement('a');
      link.href = '/software?category=' + encodeURIComponent(product.category);
      link.className = badge.className + ' bg-brand-600 text-white';
      link.textContent = 'View Details';
      badge.replaceWith(link);
    });
    initYear();
    initCounters();
    initParticles();
    initBackToTop();

    observeReveal(document);

    document.dispatchEvent(
      new CustomEvent('vexora:ready')
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})();
