/* ============================================================
   Blendy — shared behaviour
   Crops, scroll reveals, bag, newsletter, reviews.
   ============================================================ */
(function () {
  "use strict";

  var BASE = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";
  var SIZE = "w=1600&q=85";
  function proxy(file) {
    return "https://images.higgs.ai/?default=1&output=webp&" + SIZE +
      "&url=" + encodeURIComponent(BASE + file);
  }

  var FLAVOURS = {
    berry: {
      name: "Berry", price: 6.5, tone: "#C2B0DC", deep: "#5E3F7E",
      file: "berry.html",
      sheet: proxy("hf_20261117_053958_8803e421-29b1-4c24-8efd-54cae3f479b4.png"),
      boxes: [[233,60,598,917],[1209,272,569,573],[265,1230,579,572],[1192,1192,626,641]]
    },
    kiwi: {
      name: "Kiwi", price: 6.5, tone: "#B4D58A", deep: "#3F642C",
      file: "kiwi.html",
      sheet: proxy("hf_20261117_053958_b5695e60-72da-4b5b-bfb7-a091d528af75.png"),
      boxes: [[217,90,610,874],[1204,257,619,601],[250,1197,619,522],[1200,1186,633,650]]
    },
    banana: {
      name: "Banana", price: 6.5, tone: "#F3DA8A", deep: "#866010",
      file: "banana.html",
      sheet: proxy("hf_20261117_053958_6cf14029-4bce-4c9a-b9fc-1c5b185082e3.png"),
      boxes: [[194,76,579,873],[1205,228,596,597],[230,1181,624,648],[1193,1182,646,659]]
    },
    strawberry: {
      name: "Strawberry", price: 6.5, tone: "#F2AFC0", deep: "#A22844",
      file: "strawberry.html",
      sheet: proxy("hf_20261117_055135_cbfb5a8d-c52b-4358-a6ee-d941c6c42285.png"),
      boxes: [[226,88,594,887],[1190,216,561,653],[257,1168,604,662],[1240,1169,632,686]]
    }
  };

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- crops ---------------- */
  function fitCrop(el) {
    var key = el.getAttribute("data-flavour");
    var boxIndex = parseInt(el.getAttribute("data-box") || "0", 10);
    var f = FLAVOURS[key];
    if (!f) return;
    var box = f.boxes[boxIndex] || f.boxes[0];
    el._box = box;
    if (!el.style.backgroundImage) el.style.backgroundImage = 'url("' + f.sheet + '")';
    var w = el.clientWidth;
    if (!w) return;
    var s = w / box[2];
    el.style.height = (box[3] * s) + "px";
    el.style.backgroundSize = (2048 * s) + "px " + (2048 * s) + "px";
    el.style.backgroundPosition = (-box[0] * s) + "px " + (-box[1] * s) + "px";
  }

  var crops = [];
  function mountCrops(root) {
    var list = (root || document).querySelectorAll("[data-flavour][data-box]");
    Array.prototype.forEach.call(list, function (el) {
      if (crops.indexOf(el) === -1) crops.push(el);
      fitCrop(el);
    });
  }
  function refitCrops() { crops.forEach(fitCrop); }

  /* ---------------- money ---------------- */
  function money(n) { return "$" + n.toFixed(2); }

  /* ---------------- bag ---------------- */
  var BAG_KEY = "blendy-bag-v1";
  var bag = [];
  try {
    var saved = JSON.parse(localStorage.getItem(BAG_KEY) || "[]");
    if (Array.isArray(saved)) {
      bag = saved.filter(function (x) {
        return x && FLAVOURS[x.id] && x.qty > 0;
      }).map(function (x) {
        return { id: x.id, qty: Math.min(9, Math.max(1, parseInt(x.qty, 10) || 1)) };
      });
    }
  } catch (e) { bag = []; }

  function bagCount() {
    return bag.reduce(function (n, x) { return n + x.qty; }, 0);
  }
  function bagTotal() {
    return bag.reduce(function (n, x) { return n + FLAVOURS[x.id].price * x.qty; }, 0);
  }
  function persist() {
    try { localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch (e) {}
  }
  function syncCounts() {
    var n = bagCount();
    Array.prototype.forEach.call(document.querySelectorAll("[data-cart-count]"), function (el) {
      el.textContent = n;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-cart-label]"), function (el) {
      el.textContent = n === 1 ? "1 item" : n + " items";
    });
  }

  function addToBag(id, qty) {
    if (!FLAVOURS[id]) return;
    qty = Math.max(1, parseInt(qty, 10) || 1);
    var line = bag.filter(function (x) { return x.id === id; })[0];
    if (line) line.qty = Math.min(9, line.qty + qty);
    else bag.push({ id: id, qty: Math.min(9, qty) });
    persist();
    syncCounts();
    renderBag();
    toast(FLAVOURS[id].name + " added to your bag");
    bump();
  }
  function setQty(id, delta) {
    var line = bag.filter(function (x) { return x.id === id; })[0];
    if (!line) return;
    line.qty = Math.min(9, Math.max(0, line.qty + delta));
    if (line.qty === 0) bag = bag.filter(function (x) { return x.id !== id; });
    persist();
    syncCounts();
    renderBag();
  }
  function removeLine(id) {
    bag = bag.filter(function (x) { return x.id !== id; });
    persist();
    syncCounts();
    renderBag();
  }
  function bump() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-cart-count]"), function (el) {
      el.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.45)" }, { transform: "scale(1)" }],
        { duration: 420, easing: "cubic-bezier(.22,.8,.3,1)" }
      );
    });
  }

  /* ---------------- drawer ---------------- */
  var drawer, bagBody, subtotalEl, lastFocus;
  function ensureDrawer() {
    if (drawer) return;
    drawer = document.createElement("div");
    drawer.className = "drawer";
    drawer.id = "bag";
    drawer.hidden = true;
    drawer.innerHTML =
      '<div class="drawer-scrim" data-close-bag></div>' +
      '<aside class="drawer-panel" role="dialog" aria-modal="true" aria-label="Your bag" tabindex="-1">' +
        '<div class="drawer-head"><h2>Your bag <span class="tiny" data-cart-label></span></h2>' +
          '<button type="button" class="drawer-close" data-close-bag aria-label="Close bag">' +
            '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M1 1l12 12M13 1L1 13"/></svg>' +
          '</button></div>' +
        '<div class="drawer-body" data-bag-body></div>' +
        '<div class="drawer-foot">' +
          '<div class="crow"><span>Subtotal</span><strong data-bag-total>$0.00</strong></div>' +
          '<p class="cart-note">Chilled delivery. Free over $30.</p>' +
          '<button type="button" class="btn" data-checkout>Checkout</button>' +
          '<p class="tiny">Demo checkout — no payment will be taken.</p>' +
        '</div>' +
      '</aside>';
    document.body.appendChild(drawer);
    bagBody = drawer.querySelector("[data-bag-body]");
    subtotalEl = drawer.querySelector("[data-bag-total]");
    drawer.addEventListener("click", function (e) {
      if (e.target.closest("[data-close-bag]")) closeBag();
      if (e.target.closest("[data-checkout]")) {
        addToBagSafe();
      }
    });
    bagBody.addEventListener("click", function (e) {
      var more = e.target.closest("[data-more]");
      var less = e.target.closest("[data-less]");
      var rem = e.target.closest("[data-remove]");
      if (more) setQty(more.getAttribute("data-more"), 1);
      if (less) setQty(less.getAttribute("data-less"), -1);
      if (rem) removeLine(rem.getAttribute("data-remove"));
    });
    renderBag();
  }
  function addToBagSafe() {
    if (!bag.length) { toast("Add a flavour first"); return; }
    toast("Demo checkout — your fruit is safe");
  }
  function renderBag() {
    if (!bagBody) return;
    if (!bag.length) {
      bagBody.innerHTML =
        '<div class="cart-empty">' +
          '<div class="stars" style="font-size:22px;letter-spacing:.2em;color:#B9851B">✦</div>' +
          '<p>Your bag is empty.<br>The fridge shouldn\'t be.</p>' +
          '<a class="textlink" style="margin-top:18px" href="index.html#lineup">Find a flavour</a>' +
        '</div>';
    } else {
      bagBody.innerHTML = bag.map(function (line) {
        var f = FLAVOURS[line.id];
        return '<div class="citem">' +
          '<span class="citem-thumb" style="--tone:' + f.tone + '">' +
            '<span class="crop" data-flavour="' + line.id + '" data-box="0" style="width:38px"></span>' +
          '</span>' +
          '<div><h4>' + f.name + '</h4><div class="cprice">' + money(f.price) + ' · 250 ml</div>' +
            '<div class="cqty"><button type="button" data-less="' + line.id + '" aria-label="One less ' + f.name + '">−</button>' +
              '<span>' + line.qty + '</span>' +
              '<button type="button" data-more="' + line.id + '" aria-label="One more ' + f.name + '">+</button>' +
            '</div></div>' +
          '<button type="button" class="cremove" data-remove="' + line.id + '">Remove</button>' +
        '</div>';
      }).join("");
      mountCrops(bagBody);
    }
    if (subtotalEl) subtotalEl.textContent = money(bagTotal());
    syncCounts();
  }
  function openBag() {
    ensureDrawer();
    lastFocus = document.activeElement;
    drawer.hidden = false;
    mountCrops(drawer);
    requestAnimationFrame(function () { drawer.classList.add("open"); });
    document.documentElement.style.overflow = "hidden";
    var panel = drawer.querySelector(".drawer-panel");
    if (panel) panel.focus({ preventScroll: true });
  }
  function closeBag() {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove("open");
    document.documentElement.style.overflow = "";
    setTimeout(function () { if (!drawer.classList.contains("open")) drawer.hidden = true; }, 520);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeBag();
  });

  /* ---------------- toast ---------------- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove("show"); }, 2400);
  }

  /* ---------------- events ---------------- */
  document.addEventListener("click", function (e) {
    var open = e.target.closest("[data-open-bag]");
    if (open) { e.preventDefault(); openBag(); return; }

    var add = e.target.closest("[data-add]");
    if (add) {
      e.preventDefault();
      addToBag(add.getAttribute("data-add"), add.getAttribute("data-qty") || 1);
      if (add.hasAttribute("data-buy")) {
        var original = add.getAttribute("data-label") || add.textContent;
        add.setAttribute("data-label", original);
        add.classList.add("added");
        add.textContent = "Added to bag ✓";
        setTimeout(function () {
          add.classList.remove("added");
          add.textContent = original;
        }, 1700);
      }
    }
  });

  /* ---------------- quantity stepper ---------------- */
  function initQty() {
    var qty = document.querySelector("[data-qty-box]");
    if (!qty) return;
    var out = qty.querySelector("output");
    var buy = document.querySelector("[data-buy]");
    var price = parseFloat(qty.getAttribute("data-price") || "0");
    var n = 1;
    function paint() {
      out.textContent = n;
      if (buy) {
        buy.setAttribute("data-qty", n);
        buy.textContent = "Add to bag — " + money(price * n);
        buy.setAttribute("data-label", buy.textContent);
      }
    }
    qty.addEventListener("click", function (e) {
      if (e.target.closest("[data-plus]")) n = Math.min(9, n + 1);
      if (e.target.closest("[data-minus]")) n = Math.max(1, n - 1);
      paint();
    });
    paint();
  }

  /* ---------------- reveal ---------------- */
  function initReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;
    if (reduced || !("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(items, function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  }

  /* ---------------- topbar on the home page ---------------- */
  function initTopbar() {
    var bar = document.querySelector(".topbar[data-auto]");
    if (!bar) return;
    var hero = document.querySelector(".hero");
    var update = function () {
      var threshold = hero ? hero.offsetHeight * 0.55 : 400;
      var show = window.scrollY > threshold;
      bar.classList.toggle("show", show);
      bar.setAttribute("aria-hidden", show ? "false" : "true");
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ---------------- newsletter ---------------- */
  function initJoin() {
    var form = document.querySelector("[data-join]");
    if (!form) return;
    var msg = form.parentNode.querySelector(".cta-msg");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = form.querySelector("input[type=email]");
      var v = (input.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        msg.textContent = "That email doesn't look right — try again.";
        input.focus();
        return;
      }
      msg.textContent = "You're in. Your 15% code is on its way.";
      form.reset();
      toast("Welcome to the fruit list");
    });
  }

  /* ---------------- reviews ---------------- */
  function initReviews() {
    var openBtn = document.querySelector("[data-write-review]");
    var form = document.querySelector("[data-review-form]");
    var grid = document.querySelector("[data-review-grid]");
    if (!openBtn || !form || !grid) return;
    openBtn.addEventListener("click", function () {
      form.hidden = !form.hidden;
      if (!form.hidden) form.querySelector("input").focus();
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (form.querySelector("[name=name]").value || "Anonymous").trim();
      var rating = parseInt(form.querySelector("[name=rating]").value, 10) || 5;
      var title = (form.querySelector("[name=title]").value || "Loved it").trim();
      var body = (form.querySelector("[name=body]").value || "").trim();
      if (body.length < 8) {
        form.querySelector("[name=body]").focus();
        return;
      }
      var card = document.createElement("article");
      card.className = "rev-card";
      card.setAttribute("data-reveal", "");
      card.classList.add("in");
      card.innerHTML =
        '<div class="stars" aria-label="' + rating + ' out of 5">' + "★★★★★".slice(0, rating) + "☆☆☆☆☆".slice(0, 5 - rating) + "</div>" +
        "<h4></h4><p></p>" +
        '<div class="rev-meta"><span>You · just now</span><span class="verified">✓ Verified</span></div>';
      card.querySelector("h4").textContent = title;
      card.querySelector("p").textContent = body;
      grid.insertBefore(card, grid.firstChild);
      form.reset();
      form.hidden = true;
      toast("Thanks — your review is live");
    });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    mountCrops(document);
    ensureDrawer();
    syncCounts();
    initQty();
    initReveal();
    initTopbar();
    initJoin();
    initReviews();

    var resizeT;
    window.addEventListener("resize", function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(refitCrops, 120);
    });
    if (document.fonts && document.fonts.addEventListener) {
      document.fonts.addEventListener("loadingdone", refitCrops);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
