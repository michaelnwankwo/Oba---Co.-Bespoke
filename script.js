/* ==========================================================================
   OBA & CO. BESPOKE — script.js
   Vanilla JS. No dependencies. Strict mode.
   Modules: loader, announce, header, drawer, smooth scroll, scrollspy,
            hero carousel (+swipe), marquee, counters, catalog filter,
            quick view modal, measurements, gallery lightbox, testimonials,
            form validation, WhatsApp deep-link engine, toast, reveal.
   ========================================================================== */
"use strict";

(function () {
  /* ------------------------------------------------------------------------
     0. CONFIG
     ------------------------------------------------------------------------ */
  var CONFIG = {
    // International format, digits only — no +, spaces or dashes.
    whatsapp: "2348012345678",
    brand: "Oba & Co. Bespoke",
    heroDelay: 6500,
    quoteDelay: 7000,
  };

  /* ------------------------------------------------------------------------
     1. HELPERS
     ------------------------------------------------------------------------ */
  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }
  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }
  function on(el, evt, fn, opts) {
    if (el) el.addEventListener(evt, fn, opts || false);
  }

  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  function throttle(fn, wait) {
    var last = 0,
      timer = null;
    return function () {
      var now = Date.now(),
        args = arguments,
        self = this;
      if (now - last >= wait) {
        last = now;
        fn.apply(self, args);
      } else if (!timer) {
        timer = setTimeout(
          function () {
            timer = null;
            last = Date.now();
            fn.apply(self, args);
          },
          wait - (now - last),
        );
      }
    };
  }

  function debounce(fn, wait) {
    var t;
    return function () {
      var args = arguments,
        self = this;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(self, args);
      }, wait);
    };
  }

  function formatNaira(n) {
    return "\u20A6" + Number(n).toLocaleString("en-NG");
  }

  /* ------------------------------------------------------------------------
     2. TOAST
     ------------------------------------------------------------------------ */
  var Toast = (function () {
    var el = $("#toast"),
      timer = null;
    return {
      show: function (msg, ms) {
        if (!el) return;
        el.textContent = msg;
        el.classList.add("is-shown");
        clearTimeout(timer);
        timer = setTimeout(function () {
          el.classList.remove("is-shown");
        }, ms || 3200);
      },
    };
  })();

  /* ------------------------------------------------------------------------
     3. SCROLL LOCK (drawer / modal / lightbox share one owner stack)
     ------------------------------------------------------------------------ */
  var ScrollLock = (function () {
    var owners = [],
      y = 0;
    return {
      lock: function (owner) {
        if (owners.indexOf(owner) > -1) return;
        if (!owners.length) {
          y = window.pageYOffset;
          document.body.style.top = -y + "px";
          document.body.style.position = "fixed";
          document.body.style.width = "100%";
          document.body.classList.add("is-locked");
        }
        owners.push(owner);
      },
      unlock: function (owner) {
        var i = owners.indexOf(owner);
        if (i > -1) owners.splice(i, 1);
        if (!owners.length) {
          document.body.style.position = "";
          document.body.style.top = "";
          document.body.style.width = "";
          document.body.classList.remove("is-locked");
          window.scrollTo(0, y);
        }
      },
    };
  })();

  /* ------------------------------------------------------------------------
     4. WHATSAPP ENGINE
     ------------------------------------------------------------------------ */
  var WA = (function () {
    function isMobile() {
      return /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|BlackBerry/i.test(
        navigator.userAgent,
      );
    }

    function buildUrl(text) {
      var encoded = encodeURIComponent(text);
      // wa.me handles both app hand-off on mobile and WhatsApp Web on desktop.
      return "https://wa.me/" + CONFIG.whatsapp + "?text=" + encoded;
    }

    function open(text) {
      var url = buildUrl(text);
      var win = window.open(url, "_blank", "noopener,noreferrer");
      if (!win) {
        window.location.href = url;
      }
    }

    /* Pull whatever measurements the user has entered so every message
       carries the fullest possible brief. */
    function measurementBlock() {
      var mode = $(".mtoggle.is-active");
      var lines = [];

      if (mode && mode.getAttribute("data-mode") === "bespoke") {
        $$("[data-m]").forEach(function (input) {
          if (input.value !== "" && !isNaN(parseFloat(input.value))) {
            var label = input
              .closest(".field")
              .querySelector(".field__label")
              .textContent.trim();
            lines.push("  • " + label + ": " + parseFloat(input.value) + '"');
          }
        });
        if (lines.length)
          return "\n\n*My Measurements (inches):*\n" + lines.join("\n");
      } else {
        var size = $(".size.is-active");
        if (size)
          return "\n\n*Standard Size:* " + size.getAttribute("data-size");
      }
      return "";
    }

    var greeting = "Hello " + CONFIG.brand + ",";

    var templates = {
      hero: function () {
        return (
          greeting +
          "\n\nI would like to book a private fitting for a bespoke piece. Please share your available slots." +
          measurementBlock()
        );
      },
      executive: function () {
        return (
          greeting +
          "\n\nI am interested in your executive senator wear commissions. I would like to speak with a stylist about fabric and fit." +
          measurementBlock()
        );
      },
      drawer: function () {
        return (
          greeting +
          "\n\nI would like to enquire about your bespoke native wear." +
          measurementBlock()
        );
      },
      float: function () {
        return (
          greeting +
          "\n\nI found your website and would like to speak with a stylist about a bespoke commission." +
          measurementBlock()
        );
      },
      footer: function () {
        return (
          greeting +
          "\n\nI would like more information about your atelier and services."
        );
      },
      cta: function () {
        return (
          greeting +
          "\n\nI am ready to start a bespoke commission. Please advise on next steps." +
          measurementBlock()
        );
      },
      bulk: function () {
        return (
          greeting +
          "\n\n*Bulk / Groomsmen Enquiry*\nI need six or more coordinated pieces. Please send your wholesale pricing and available fabrics."
        );
      },
      measure: function () {
        return (
          greeting +
          "\n\nHere are my measurements for a bespoke commission. Please confirm and advise on fabric options." +
          measurementBlock()
        );
      },
      product: function (card) {
        var name = card ? card.getAttribute("data-name") : "a style";
        var price = card ? formatNaira(card.getAttribute("data-price")) : "";
        return (
          greeting +
          "\n\nI am interested in the *" +
          name +
          "*" +
          (price ? " (" + price + ")" : "") +
          " from your collection.\n\nPlease confirm availability and lead time." +
          measurementBlock()
        );
      },
      order: function (data) {
        var t = greeting + "\n\n*NEW COMMISSION BRIEF*\n";
        t += "\n*Name:* " + data.name;
        t += "\n*WhatsApp:* " + data.phone;
        if (data.email) t += "\n*Email:* " + data.email;
        t += "\n*Garment:* " + data.garment;
        if (data.occasion) t += "\n*Occasion:* " + data.occasion;
        if (data.date) t += "\n*Needed by:* " + data.date;
        if (data.budget) t += "\n*Budget:* " + data.budget;
        if (data.city) t += "\n*City:* " + data.city;
        if (data.fitting) t += "\n*Fitting:* " + data.fitting;
        if (data.brief) t += "\n\n*Style Brief:*\n" + data.brief;
        t += measurementBlock();
        t += "\n\nSent from obaandco.ng";
        return t;
      },
    };

    return {
      open: open,
      isMobile: isMobile,
      send: function (context, node) {
        var fn = templates[context] || templates.float;
        open(fn(node));
      },
      sendOrder: function (data) {
        open(templates.order(data));
      },
    };
  })();

  /* Delegate every [data-wa] trigger in one listener. */
  on(document, "click", function (e) {
    var trigger = e.target.closest("[data-wa]");
    if (!trigger) return;
    e.preventDefault();
    var context = trigger.getAttribute("data-wa-context") || "float";
    var card = trigger.closest(".card");
    WA.send(context, card);
    Toast.show("Opening WhatsApp\u2026");
  });

  /* ------------------------------------------------------------------------
     5. LOADER
     ------------------------------------------------------------------------ */
  (function () {
    var loader = $("#loader");
    if (!loader) return;
    function done() {
      setTimeout(function () {
        loader.classList.add("is-done");
        setTimeout(function () {
          if (loader.parentNode) loader.parentNode.removeChild(loader);
        }, 700);
      }, 220);
    }
    if (document.readyState === "complete") done();
    else on(window, "load", done);
    // Safety net: never trap the user behind the loader.
    setTimeout(done, 4500);
  })();

  /* ------------------------------------------------------------------------
     6. ANNOUNCEMENT BAR
     ------------------------------------------------------------------------ */
  (function () {
    var bar = $("#announce");
    if (!bar) return;
    on(bar, "click", function (e) {
      if (!e.target.closest("[data-close-announce]")) return;
      bar.classList.add("is-hidden");
    });
  })();

  /* ------------------------------------------------------------------------
     7. HEADER: sticky state + scroll progress
     ------------------------------------------------------------------------ */
  (function () {
    var header = $("#siteHeader");
    var bar = $("#scrollProgress");
    var fill = bar ? bar.querySelector("span") : null;
    var toTop = $("#toTop");

    function update() {
      var y = window.pageYOffset;
      if (header) header.classList.toggle("is-stuck", y > 12);
      if (toTop) toTop.classList.toggle("is-shown", y > 620);
      if (fill) {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        fill.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + "%";
      }
    }

    on(window, "scroll", throttle(update, 60), { passive: true });
    on(window, "resize", debounce(update, 150));
    update();

    on(toTop, "click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  })();

  /* ------------------------------------------------------------------------
     8. MOBILE DRAWER
     ------------------------------------------------------------------------ */
  var Drawer = (function () {
    var drawer = $("#drawer");
    var overlay = $("#drawerOverlay");
    var burger = $("#burger");
    var closeBtn = $("#drawerClose");
    var isOpen = false;
    var lastFocus = null;

    function focusables() {
      return $$(
        "a[href], button:not([disabled]), input, select, textarea",
        drawer,
      ).filter(function (el) {
        return el.offsetParent !== null;
      });
    }

    function open() {
      if (isOpen || !drawer) return;
      isOpen = true;
      lastFocus = document.activeElement;
      overlay.hidden = false;
      // Force reflow so the CSS transition runs from its initial state.
      void overlay.offsetWidth;
      overlay.classList.add("is-open");
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      if (burger) burger.setAttribute("aria-expanded", "true");
      ScrollLock.lock("drawer");
      var f = focusables();
      if (f.length)
        setTimeout(function () {
          f[0].focus();
        }, 260);
    }

    function close() {
      if (!isOpen || !drawer) return;
      isOpen = false;
      overlay.classList.remove("is-open");
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      if (burger) burger.setAttribute("aria-expanded", "false");
      ScrollLock.unlock("drawer");
      setTimeout(function () {
        if (!isOpen) overlay.hidden = true;
      }, 340);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    on(burger, "click", function () {
      isOpen ? close() : open();
    });
    on(closeBtn, "click", close);
    on(overlay, "click", close);

    // Focus trap + escape
    on(document, "keydown", function (e) {
      if (!isOpen) return;
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key !== "Tab") return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0],
        last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    // Close when a nav link is chosen
    $$("[data-drawer-link]").forEach(function (link) {
      on(link, "click", function () {
        close();
      });
    });

    // Never leave the drawer open when we cross to desktop
    on(
      window,
      "resize",
      debounce(function () {
        if (window.innerWidth >= 1024 && isOpen) close();
      }, 160),
    );

    // Swipe right to dismiss
    (function () {
      if (!drawer) return;
      var x0 = null,
        y0 = null;
      on(
        drawer,
        "touchstart",
        function (e) {
          x0 = e.touches[0].clientX;
          y0 = e.touches[0].clientY;
        },
        { passive: true },
      );
      on(
        drawer,
        "touchend",
        function (e) {
          if (x0 === null) return;
          var dx = e.changedTouches[0].clientX - x0;
          var dy = e.changedTouches[0].clientY - y0;
          if (dx > 70 && Math.abs(dy) < 60) close();
          x0 = y0 = null;
        },
        { passive: true },
      );
    })();

    return {
      open: open,
      close: close,
      isOpen: function () {
        return isOpen;
      },
    };
  })();

  /* ------------------------------------------------------------------------
     9. SMOOTH SCROLL + SCROLLSPY
     ------------------------------------------------------------------------ */
  (function () {
    function headerOffset() {
      var h = $("#siteHeader");
      return (h ? h.offsetHeight : 64) + 8;
    }

    function scrollToTarget(target) {
      var top =
        target.getBoundingClientRect().top +
        window.pageYOffset -
        headerOffset();
      window.scrollTo({
        top: Math.max(0, top),
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }

    on(document, "click", function (e) {
      var link = e.target.closest('a[data-scroll], a[href^="#"]');
      if (!link) return;
      if (link.hasAttribute("data-wa") || link.hasAttribute("data-filter-jump"))
        return;

      var hash = link.getAttribute("href");
      if (!hash || hash === "#" || hash.charAt(0) !== "#") return;

      var target = document.getElementById(hash.slice(1));
      if (!target) return;

      e.preventDefault();
      if (Drawer.isOpen()) {
        Drawer.close();
        setTimeout(function () {
          scrollToTarget(target);
        }, 300);
      } else {
        scrollToTarget(target);
      }
      if (history.replaceState) history.replaceState(null, "", hash);
    });

    // Scrollspy on desktop nav
    var navLinks = $$(".nav-desktop__list a");
    var sections = navLinks
      .map(function (a) {
        return document.getElementById(a.getAttribute("href").slice(1));
      })
      .filter(Boolean);

    if (sections.length && "IntersectionObserver" in window) {
      var visible = {};
      var spy = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            visible[en.target.id] = en.isIntersecting
              ? en.intersectionRatio
              : 0;
          });
          var bestId = null,
            best = 0;
          Object.keys(visible).forEach(function (id) {
            if (visible[id] > best) {
              best = visible[id];
              bestId = id;
            }
          });
          navLinks.forEach(function (a) {
            a.classList.toggle(
              "is-current",
              bestId !== null && a.getAttribute("href") === "#" + bestId,
            );
          });
        },
        { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] },
      );
      sections.forEach(function (s) {
        spy.observe(s);
      });
    }
  })();

  /* ------------------------------------------------------------------------
     10. HERO CAROUSEL
     ------------------------------------------------------------------------ */
  (function () {
    var root = $(".hero");
    var viewport = $("#heroCarousel");
    if (!root || !viewport) return;

    var slides = $$("[data-slide]", viewport);
    if (slides.length < 2) return;

    var dotsWrap = $("#heroDots");
    var prevBtn = $("#heroPrev");
    var nextBtn = $("#heroNext");
    var index = 0;
    var timer = null;
    var paused = false;

    root.style.setProperty("--hero-delay", CONFIG.heroDelay + "ms");

    // Build dots
    var dots = slides.map(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "hero__dot" + (i === 0 ? " is-active" : "");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", "Go to slide " + (i + 1));
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      on(b, "click", function () {
        go(i, true);
      });
      if (dotsWrap) dotsWrap.appendChild(b);
      return b;
    });

    function go(next, userInitiated) {
      if (next === index) return;
      var total = slides.length;
      index = (next + total) % total;

      slides.forEach(function (s, i) {
        s.classList.toggle("is-active", i === index);
      });
      dots.forEach(function (d, i) {
        d.classList.remove("is-active");
        d.setAttribute("aria-selected", "false");
        if (i === index) {
          // Restart the dot-fill animation cleanly.
          void d.offsetWidth;
          d.classList.add("is-active");
          d.setAttribute("aria-selected", "true");
        }
      });

      if (userInitiated) restart();
    }

    function next() {
      go(index + 1);
    }
    function prev() {
      go(index - 1);
    }

    function start() {
      if (reduceMotion || paused) return;
      stop();
      timer = setInterval(next, CONFIG.heroDelay);
    }
    function stop() {
      clearInterval(timer);
      timer = null;
    }
    function restart() {
      stop();
      start();
    }

    on(nextBtn, "click", function () {
      go(index + 1, true);
    });
    on(prevBtn, "click", function () {
      go(index - 1, true);
    });

    // Pause on hover (desktop) and when the tab is hidden
    on(root, "mouseenter", function () {
      paused = true;
      root.classList.add("is-paused");
      stop();
    });
    on(root, "mouseleave", function () {
      paused = false;
      root.classList.remove("is-paused");
      start();
    });
    on(document, "visibilitychange", function () {
      document.hidden ? stop() : start();
    });

    // Keyboard
    on(document, "keydown", function (e) {
      if (
        document.querySelector(".modal.is-open") ||
        document.querySelector(".lightbox.is-open")
      )
        return;
      var r = root.getBoundingClientRect();
      if (r.bottom < 120) return; // only while the hero is on screen
      if (e.key === "ArrowRight") go(index + 1, true);
      if (e.key === "ArrowLeft") go(index - 1, true);
    });

    // Swipe
    (function () {
      var x0 = null,
        y0 = null,
        t0 = 0,
        locked = false;
      on(
        viewport,
        "touchstart",
        function (e) {
          x0 = e.touches[0].clientX;
          y0 = e.touches[0].clientY;
          t0 = Date.now();
          locked = false;
        },
        { passive: true },
      );
      on(
        viewport,
        "touchmove",
        function (e) {
          if (x0 === null || locked) return;
          var dx = Math.abs(e.touches[0].clientX - x0);
          var dy = Math.abs(e.touches[0].clientY - y0);
          if (dy > dx) locked = true; // vertical scroll wins — don't hijack
        },
        { passive: true },
      );
      on(
        viewport,
        "touchend",
        function (e) {
          if (x0 === null || locked) {
            x0 = null;
            return;
          }
          var dx = e.changedTouches[0].clientX - x0;
          var dt = Date.now() - t0;
          if (Math.abs(dx) > 45 && dt < 700) {
            dx < 0 ? go(index + 1, true) : go(index - 1, true);
          }
          x0 = y0 = null;
        },
        { passive: true },
      );
    })();

    // Preload the non-active slide images once idle so transitions never flash.
    start();
  })();

  /* ------------------------------------------------------------------------
     11. ANIMATED COUNTERS
     ------------------------------------------------------------------------ */
  (function () {
    var nums = $$("[data-count]");
    if (!nums.length) return;

    function run(el) {
      var target = parseFloat(el.getAttribute("data-count")) || 0;
      var suffix = el.getAttribute("data-suffix") || "";
      if (reduceMotion) {
        el.textContent = target.toLocaleString("en-NG") + suffix;
        return;
      }

      var dur = 1500,
        t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent =
          Math.round(target * eased).toLocaleString("en-NG") +
          (p === 1 ? suffix : "");
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    if (!("IntersectionObserver" in window)) {
      nums.forEach(run);
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            run(en.target);
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.55 },
    );
    nums.forEach(function (n) {
      io.observe(n);
    });
  })();

  /* ------------------------------------------------------------------------
     12. CATALOG FILTER
     ------------------------------------------------------------------------ */
  var Catalog = (function () {
    var grid = $("#catalog");
    if (!grid) return { apply: function () {} };

    var cards = $$(".card", grid);
    var chips = $$("[data-filter]");
    var counter = $("#filterCount");
    var empty = $("#catalogEmpty");
    var current = "all";

    function apply(filter, silent) {
      current = filter;
      var shown = 0;

      cards.forEach(function (card) {
        var cats = (card.getAttribute("data-cat") || "").split(/\s+/);
        var match = filter === "all" || cats.indexOf(filter) > -1;
        card.classList.toggle("is-hidden", !match);
        card.classList.remove("is-entering");
        if (match) {
          shown++;
          if (!reduceMotion) {
            card.style.animationDelay = shown * 45 + "ms";
            void card.offsetWidth;
            card.classList.add("is-entering");
          }
        }
      });

      chips.forEach(function (c) {
        var active = c.getAttribute("data-filter") === filter;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-selected", active ? "true" : "false");
      });

      if (counter) {
        counter.textContent =
          "Showing " + shown + " of " + cards.length + " styles";
      }
      if (empty) empty.hidden = shown !== 0;

      if (!silent && filter !== "all") {
        Toast.show(
          shown + (shown === 1 ? " style" : " styles") + " in this category",
        );
      }
    }

    chips.forEach(function (chip) {
      on(chip, "click", function () {
        apply(chip.getAttribute("data-filter"));
      });
    });

    // Deep links from the hero and the footer
    on(document, "click", function (e) {
      var jump = e.target.closest("[data-filter-jump]");
      if (!jump) return;
      e.preventDefault();
      var f = jump.getAttribute("data-filter-jump");
      apply(f, true);
      if (Drawer.isOpen()) Drawer.close();
      var section = $("#collection");
      if (section) {
        var header = $("#siteHeader");
        var top =
          section.getBoundingClientRect().top +
          window.pageYOffset -
          ((header ? header.offsetHeight : 64) + 8);
        setTimeout(
          function () {
            window.scrollTo({
              top: Math.max(0, top),
              behavior: reduceMotion ? "auto" : "smooth",
            });
          },
          Drawer.isOpen() ? 300 : 0,
        );
      }
    });

    apply("all", true);
    return { apply: apply };
  })();

  /* ------------------------------------------------------------------------
     13. QUICK VIEW MODAL
     ------------------------------------------------------------------------ */
  (function () {
    var modal = $("#quickModal");
    if (!modal) return;

    var img = $("#qvImg"),
      title = $("#qvTitle"),
      price = $("#qvPrice");
    var desc = $("#qvDesc"),
      cats = $("#qvCats"),
      orderBtn = $("#qvOrder");
    var activeCard = null;
    var lastFocus = null;

    function open(card) {
      activeCard = card;
      lastFocus = document.activeElement;

      var cardImg = $("img", card);
      if (cardImg && img) {
        img.src = cardImg.src;
        img.alt = cardImg.alt;
      }
      if (title) title.textContent = card.getAttribute("data-name") || "";
      if (price)
        price.textContent = formatNaira(card.getAttribute("data-price") || 0);
      var d = $(".card__desc", card);
      if (desc) desc.textContent = d ? d.textContent : "";
      var tags = $$(".card__tags li", card).map(function (li) {
        return li.textContent;
      });
      if (cats) cats.textContent = tags.join(" · ");

      modal.hidden = false;
      void modal.offsetWidth;
      modal.classList.add("is-open");
      ScrollLock.lock("modal");
      var close = $(".modal__close", modal);
      if (close)
        setTimeout(function () {
          close.focus();
        }, 120);
    }

    function close() {
      modal.classList.remove("is-open");
      ScrollLock.unlock("modal");
      setTimeout(function () {
        modal.hidden = true;
      }, 340);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
      activeCard = null;
    }

    on(document, "click", function (e) {
      var trigger = e.target.closest("[data-quickview]");
      if (trigger) {
        e.preventDefault();
        var card = trigger.closest(".card");
        if (card) open(card);
        return;
      }
      if (e.target.closest("[data-modal-close]")) {
        close();
      }
    });

    on(document, "keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) close();
    });

    on(orderBtn, "click", function () {
      WA.send("product", activeCard);
      Toast.show("Opening WhatsApp\u2026");
    });
  })();

  /* ------------------------------------------------------------------------
     14. MEASUREMENT PANEL
     ------------------------------------------------------------------------ */
  (function () {
    var panel = $("#viewStandard");
    if (!panel) return;

    // Inches; converted to cm on demand.
    var CHART = {
      S: {
        chest: 36,
        waist: 30,
        shoulder: 17.0,
        sleeve: 23.5,
        toplength: 28.5,
        trouser: 38,
      },
      M: {
        chest: 38,
        waist: 32,
        shoulder: 17.5,
        sleeve: 24.0,
        toplength: 29.5,
        trouser: 39,
      },
      L: {
        chest: 40,
        waist: 34,
        shoulder: 18.5,
        sleeve: 24.5,
        toplength: 30.5,
        trouser: 40,
      },
      XL: {
        chest: 44,
        waist: 38,
        shoulder: 19.5,
        sleeve: 25.0,
        toplength: 31.5,
        trouser: 41,
      },
      "2XL": {
        chest: 48,
        waist: 42,
        shoulder: 20.5,
        sleeve: 25.5,
        toplength: 32.5,
        trouser: 42,
      },
      "3XL": {
        chest: 52,
        waist: 46,
        shoulder: 21.5,
        sleeve: 26.0,
        toplength: 33.5,
        trouser: 43,
      },
    };

    var LABELS = {
      chest: "Chest",
      waist: "Waist",
      shoulder: "Shoulder",
      sleeve: "Sleeve Length",
      toplength: "Top Length",
      trouser: "Trouser Length",
    };

    var table = $("#sizeTable");
    var sizeBtns = $$(".size");
    var unitBtns = $$(".unit");
    var currentSize = "L";
    var currentUnit = "in";

    function render() {
      if (!table) return;
      var data = CHART[currentSize];
      var rows = "";
      Object.keys(LABELS).forEach(function (key) {
        var v = data[key];
        var out =
          currentUnit === "cm" ? (v * 2.54).toFixed(1) + " cm" : v + '"';
        rows += "<tr><td>" + LABELS[key] + "</td><td>" + out + "</td></tr>";
      });
      table.innerHTML = rows;
    }

    sizeBtns.forEach(function (btn) {
      on(btn, "click", function () {
        currentSize = btn.getAttribute("data-size");
        sizeBtns.forEach(function (b) {
          var a = b === btn;
          b.classList.toggle("is-active", a);
          b.setAttribute("aria-checked", a ? "true" : "false");
        });
        render();
      });
    });

    unitBtns.forEach(function (btn) {
      on(btn, "click", function () {
        currentUnit = btn.getAttribute("data-unit");
        unitBtns.forEach(function (b) {
          var a = b === btn;
          b.classList.toggle("is-active", a);
          b.setAttribute("aria-checked", a ? "true" : "false");
        });
        render();
      });
    });

    // Mode toggle
    var modes = $$(".mtoggle");
    var views = { standard: $("#viewStandard"), bespoke: $("#viewBespoke") };
    modes.forEach(function (btn) {
      on(btn, "click", function () {
        var mode = btn.getAttribute("data-mode");
        modes.forEach(function (b) {
          var a = b === btn;
          b.classList.toggle("is-active", a);
          b.setAttribute("aria-selected", a ? "true" : "false");
        });
        Object.keys(views).forEach(function (k) {
          if (views[k]) views[k].classList.toggle("is-active", k === mode);
        });
      });
    });

    // Bespoke live summary
    var summary = $("#measureSummary");
    var summaryText = summary ? $(".measure__summary-text", summary) : null;
    var inputs = $$("[data-m]");

    function updateSummary() {
      if (!summaryText) return;
      var parts = [];
      inputs.forEach(function (input) {
        var v = parseFloat(input.value);
        if (input.value !== "" && !isNaN(v)) {
          var label = input
            .closest(".field")
            .querySelector(".field__label")
            .textContent.trim();
          parts.push(label + " " + v + '"');
        }
      });
      summaryText.textContent = parts.length
        ? parts.join("  ·  ")
        : "No measurements entered yet.";
    }

    inputs.forEach(function (input) {
      on(input, "input", function () {
        // Clamp to the field's own sane bounds without fighting the user mid-type.
        var min = parseFloat(input.min),
          max = parseFloat(input.max),
          v = parseFloat(input.value);
        input.classList.toggle(
          "is-invalid",
          input.value !== "" && (isNaN(v) || v < min || v > max),
        );
        updateSummary();
      });
    });

    render();
    updateSummary();
  })();

  /* ------------------------------------------------------------------------
     15. GALLERY LIGHTBOX
     ------------------------------------------------------------------------ */
  (function () {
    var lb = $("#lightbox");
    if (!lb) return;

    var tiles = $$("[data-lightbox]");
    if (!tiles.length) return;

    var lbImg = $("#lbImg"),
      lbCap = $("#lbCap");
    var idx = 0,
      lastFocus = null;

    function show(i) {
      idx = (i + tiles.length) % tiles.length;
      var tile = tiles[idx];
      var img = $("img", tile);
      var cap = $(".gtile__cap", tile);
      if (lbImg && img) {
        lbImg.src = img.src;
        lbImg.alt = img.alt;
      }
      if (lbCap) lbCap.textContent = cap ? cap.textContent : "";
    }

    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      lb.hidden = false;
      void lb.offsetWidth;
      lb.classList.add("is-open");
      ScrollLock.lock("lightbox");
      var c = $("[data-lb-close]", lb);
      if (c)
        setTimeout(function () {
          c.focus();
        }, 120);
    }

    function close() {
      lb.classList.remove("is-open");
      ScrollLock.unlock("lightbox");
      setTimeout(function () {
        lb.hidden = true;
      }, 340);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    tiles.forEach(function (tile, i) {
      on(tile, "click", function () {
        open(i);
      });
    });

    on($("#lbNext"), "click", function () {
      show(idx + 1);
    });
    on($("#lbPrev"), "click", function () {
      show(idx - 1);
    });

    on(lb, "click", function (e) {
      if (e.target.closest("[data-lb-close]") || e.target === lb) close();
    });

    on(document, "keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") show(idx + 1);
      if (e.key === "ArrowLeft") show(idx - 1);
    });

    // Swipe between images
    (function () {
      var x0 = null;
      on(
        lb,
        "touchstart",
        function (e) {
          x0 = e.touches[0].clientX;
        },
        { passive: true },
      );
      on(
        lb,
        "touchend",
        function (e) {
          if (x0 === null) return;
          var dx = e.changedTouches[0].clientX - x0;
          if (Math.abs(dx) > 50) {
            dx < 0 ? show(idx + 1) : show(idx - 1);
          }
          x0 = null;
        },
        { passive: true },
      );
    })();
  })();

  /* ------------------------------------------------------------------------
     16. TESTIMONIAL CAROUSEL
     ------------------------------------------------------------------------ */
  (function () {
    var viewport = $("#quotesViewport");
    if (!viewport) return;

    var quotes = $$("[data-quote]", viewport);
    if (quotes.length < 2) return;

    var dotsWrap = $("#quoteDots");
    var idx = 0,
      timer = null;

    var dots = quotes.map(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "qdot" + (i === 0 ? " is-active" : "");
      b.setAttribute("aria-label", "Testimonial " + (i + 1));
      on(b, "click", function () {
        go(i);
        restart();
      });
      if (dotsWrap) dotsWrap.appendChild(b);
      return b;
    });

    function go(next) {
      idx = (next + quotes.length) % quotes.length;
      quotes.forEach(function (q, i) {
        q.classList.toggle("is-active", i === idx);
      });
      dots.forEach(function (d, i) {
        d.classList.toggle("is-active", i === idx);
      });
    }

    function start() {
      if (!reduceMotion)
        timer = setInterval(function () {
          go(idx + 1);
        }, CONFIG.quoteDelay);
    }
    function stop() {
      clearInterval(timer);
    }
    function restart() {
      stop();
      start();
    }

    on($("#quoteNext"), "click", function () {
      go(idx + 1);
      restart();
    });
    on($("#quotePrev"), "click", function () {
      go(idx - 1);
      restart();
    });
    on(viewport, "mouseenter", stop);
    on(viewport, "mouseleave", start);
    on(document, "visibilitychange", function () {
      document.hidden ? stop() : start();
    });

    // Swipe
    (function () {
      var x0 = null,
        y0 = null;
      on(
        viewport,
        "touchstart",
        function (e) {
          x0 = e.touches[0].clientX;
          y0 = e.touches[0].clientY;
        },
        { passive: true },
      );
      on(
        viewport,
        "touchend",
        function (e) {
          if (x0 === null) return;
          var dx = e.changedTouches[0].clientX - x0;
          var dy = e.changedTouches[0].clientY - y0;
          if (Math.abs(dx) > 48 && Math.abs(dy) < 60) {
            dx < 0 ? go(idx + 1) : go(idx - 1);
            restart();
          }
          x0 = y0 = null;
        },
        { passive: true },
      );
    })();

    start();
  })();

  /* ------------------------------------------------------------------------
     17. ORDER FORM — validation + WhatsApp submit
     ------------------------------------------------------------------------ */
  (function () {
    var form = $("#orderForm");
    if (!form) return;

    var submitBtn = $("#orderSubmit");

    var RULES = {
      fName: {
        required: true,
        test: function (v) {
          return v.trim().length >= 2;
        },
        msg: "Please enter your full name.",
      },
      fPhone: {
        required: true,
        test: function (v) {
          var digits = v.replace(/[^\d]/g, "");
          return digits.length >= 10 && digits.length <= 15;
        },
        msg: "Enter a valid WhatsApp number (10–15 digits).",
      },
      fEmail: {
        required: false,
        test: function (v) {
          return v === "" || /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim());
        },
        msg: "That email address does not look right.",
      },
      fGarment: {
        required: true,
        test: function (v) {
          return v !== "";
        },
        msg: "Please choose a garment.",
      },
      fDate: {
        required: false,
        test: function (v) {
          if (!v) return true;
          var picked = new Date(v + "T00:00:00");
          var today = new Date();
          today.setHours(0, 0, 0, 0);
          return picked >= today;
        },
        msg: "Please choose a date in the future.",
      },
      fConsent: {
        required: true,
        test: function (v, el) {
          return el.checked;
        },
        msg: "Please tick this box so we can reply to you.",
      },
    };

    function errorNode(id) {
      return $('[data-error-for="' + id + '"]');
    }

    function setError(el, msg) {
      var node = errorNode(el.id);
      el.classList.add("is-invalid");
      el.setAttribute("aria-invalid", "true");
      if (node) {
        node.textContent = msg;
        node.classList.add("is-shown");
      }
    }

    function clearError(el) {
      var node = errorNode(el.id);
      el.classList.remove("is-invalid");
      el.removeAttribute("aria-invalid");
      if (node) {
        node.textContent = "";
        node.classList.remove("is-shown");
      }
    }

    function validateField(id) {
      var el = document.getElementById(id);
      var rule = RULES[id];
      if (!el || !rule) return true;
      var value = el.type === "checkbox" ? String(el.checked) : el.value;
      var ok = rule.test(value, el);
      if (!ok) {
        setError(el, rule.msg);
        return false;
      }
      clearError(el);
      return true;
    }

    // Validate on blur, clear as the user corrects
    Object.keys(RULES).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      on(el, "blur", function () {
        validateField(id);
      });
      on(
        el,
        el.tagName === "SELECT" || el.type === "checkbox" || el.type === "date"
          ? "change"
          : "input",
        function () {
          if (el.classList.contains("is-invalid")) validateField(id);
        },
      );
    });

    // Character counter
    var brief = $("#fBrief");
    var count = $("#briefCount");
    if (brief && count) {
      on(brief, "input", function () {
        if (brief.value.length > 500) brief.value = brief.value.slice(0, 500);
        count.textContent = brief.value.length;
      });
    }

    // Phone: keep it tidy without fighting the user
    var phone = $("#fPhone");
    if (phone) {
      on(phone, "input", function () {
        phone.value = phone.value.replace(/[^\d+\s()-]/g, "");
      });
    }

    // Date floor = today
    var dateEl = $("#fDate");
    if (dateEl) {
      var t = new Date();
      dateEl.min =
        t.getFullYear() +
        "-" +
        String(t.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(t.getDate()).padStart(2, "0");
    }

    on(form, "submit", function (e) {
      e.preventDefault();

      var firstBad = null;
      Object.keys(RULES).forEach(function (id) {
        var ok = validateField(id);
        if (!ok && !firstBad) firstBad = document.getElementById(id);
      });

      if (firstBad) {
        Toast.show("Please check the highlighted fields.");
        var header = $("#siteHeader");
        var top =
          firstBad.getBoundingClientRect().top +
          window.pageYOffset -
          ((header ? header.offsetHeight : 64) + 24);
        window.scrollTo({
          top: Math.max(0, top),
          behavior: reduceMotion ? "auto" : "smooth",
        });
        setTimeout(
          function () {
            firstBad.focus({ preventScroll: true });
          },
          reduceMotion ? 0 : 420,
        );
        return;
      }

      var fitting = form.querySelector('input[name="fitting"]:checked');
      var data = {
        name: $("#fName").value.trim(),
        phone: $("#fPhone").value.trim(),
        email: $("#fEmail").value.trim(),
        garment: $("#fGarment").value,
        occasion: $("#fOccasion").value,
        date: $("#fDate").value,
        budget: $("#fBudget").value,
        city: $("#fCity").value.trim(),
        fitting: fitting ? fitting.value : "",
        brief: $("#fBrief").value.trim(),
      };

      if (submitBtn) {
        submitBtn.classList.add("is-busy");
        setTimeout(function () {
          submitBtn.classList.remove("is-busy");
        }, 1600);
      }

      WA.sendOrder(data);
      Toast.show("Opening WhatsApp with your brief\u2026", 4000);
    });
  })();

  /* ------------------------------------------------------------------------
     18. SCROLL REVEAL
     ------------------------------------------------------------------------ */
  (function () {
    var items = $$("[data-anim]").filter(function (el) {
      return !el.closest(".hero__slide");
    });
    if (!items.length) return;

    // Index siblings so grids stagger.
    [".catalog .card", ".steps .step", ".stats .stat"].forEach(function (sel) {
      $$(sel).forEach(function (el, i) {
        el.style.setProperty("--i", i % 8);
      });
    });

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-visible");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    items.forEach(function (el) {
      io.observe(el);
    });
  })();

  /* ------------------------------------------------------------------------
     19. CATALOG CARD REVEAL HOOK
     ------------------------------------------------------------------------ */
  $$(".catalog .card, .steps .step, .stats .stat").forEach(function (el) {
    if (!el.hasAttribute("data-anim")) el.setAttribute("data-anim", "");
  });

  /* ------------------------------------------------------------------------
     20. MISC
     ------------------------------------------------------------------------ */
  (function () {
    var y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  })();

  /* Guard against any element ever forcing horizontal scroll. */
  (function () {
    var check = debounce(function () {
      var docW = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > docW + 1) {
        // Log the offender in dev; the CSS clip already prevents the scrollbar.
        if (window.console && console.warn) {
          $$("body *").some(function (el) {
            var r = el.getBoundingClientRect();
            if (r.right > docW + 1 || r.left < -1) {
              console.warn("[layout] element exceeds viewport:", el);
              return true;
            }
            return false;
          });
        }
      }
    }, 400);
    on(window, "resize", check);
    on(window, "load", check);
  })();
})();
