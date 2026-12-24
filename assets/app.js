/* Wedding hall public site - reads data/snapshot.json (published by the local app). */
(function () {
  "use strict";
  var T = window.I18N ? window.I18N.t : function (value) { return value; };

  var MONTHS = [T(T("يناير")),T(T("فبراير")),T(T("مارس")),T(T("أبريل")),T(T("مايو")),T(T("يونيو")),T(T("يوليو")),T(T("أغسطس")),T(T("سبتمبر")),T(T("أكتوبر")),T(T("نوفمبر")),T(T("ديسمبر"))];
  var WEEK = [T("السبت"),T("الأحد"),T("الاثنين"),T("الثلاثاء"),T("الأربعاء"),T("الخميس"),T("الجمعة")];
  /* short weekday labels for the seven narrow calendar columns */
  var WEEK_SHORT = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  function weekLabel(index) {
    return (window.I18N && window.I18N.lang === "en") ? WEEK_SHORT[index] : WEEK[index];
  }
  var root = document.getElementById("site");
  var state = { snapshot: null, hall: null, cursor: null };

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function money(value, currency) {
    var n = Number(value || 0);
    var text = n % 1 === 0 ? n.toLocaleString("en-US") : n.toLocaleString("en-US", { minimumFractionDigits: 2 });
    return text + " " + (currency || "EGP");
  }

  function waLink(number, message) {
    var digits = String(number || "").replace(/\D/g, "");
    if (!digits) return "";
    return "https://wa.me/" + digits + "?text=" + encodeURIComponent(message || "");
  }

  function iso(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function today() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function load() {
    fetch("data/snapshot.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : { halls: [] }; })
      .then(function (data) {
        state.snapshot = data || { halls: [] };
        if (!state.snapshot.halls || !state.snapshot.halls.length) return renderEmpty();
        var wanted = new URLSearchParams(location.search).get("h") || location.hash.replace("#", "");
        var hall = state.snapshot.halls.filter(function (h) { return h.slug === wanted; })[0] || state.snapshot.halls[0];
        state.hall = hall;
        var now = today();
        state.cursor = new Date(now.getFullYear(), now.getMonth(), 1);
        render();
      })
      .catch(function () { renderEmpty(); });
  }

  function renderEmpty() {
    root.innerHTML =
      T(T('<div class="boot"><div class="boot-mark">✦</div><p>لم تُنشر بيانات القاعة بعد.</p>')) +
      T(T('<p style="font-size:13px">تُحدَّث هذه الصفحة تلقائيًا من تطبيق القاعة على جهاز القاعة.</p></div>'));
  }

  function applyTheme(hall) {
    document.documentElement.style.setProperty("--accent", hall.accent || "#b3874b");
    document.documentElement.style.setProperty("--accent-dark", hall.accent_dark || "#7d5a2c");
    document.documentElement.style.setProperty("--accent-soft", hall.accent_soft || "#f4ebdc");
    document.title = hall.name + T(T(" | قاعة أفراح"));
  }

  function renderTopbar(hall) {
    var options = "";
    if (state.snapshot.halls.length > 1) {
      options = '<select class="hall-select" id="hallSelect">' +
        state.snapshot.halls.map(function (h) {
          return '<option value="' + esc(h.slug) + '"' + (h.slug === hall.slug ? " selected" : "") + ">" + esc(h.name) + "</option>";
        }).join("") + "</select>";
    }
    return '<header class="topbar">' +
      '<div class="brand">' +
        (hall.logo ? '<img class="brand-logo" src="' + esc(hall.logo) + '" alt="' + esc(hall.name) + '">' : '<span class="brand-mark">' + esc(hall.name.slice(0, 1)) + "</span>") +
        '<div><div class="brand-name">' + esc(hall.name) + T(T('</div><div class="brand-sub">قاعة أفراح</div></div>')) +
      "</div>" + options +
      '<nav class="topnav">' +
        T(T('<a href="#offers">العروض</a><a href="#days">الأيام المتاحة</a><a href="#contact">تواصل معنا</a>')) +
      "</nav></header>";
  }

  function renderHero(hall) {
    var chips = (hall.features || []).slice(0, 8).map(function (f) { return '<span class="chip">' + esc(f) + "</span>"; }).join("");
    var wa = waLink(hall.whatsapp, T(T("مرحبًا، أرغب في الاستفسار عن حجز ")) + hall.name);
    return '<section class="hero"><div class="hero-inner">' +
      "<div>" +
        T(T('<div class="hero-eyebrow">قاعة أفراح')) + (hall.location ? " • " + esc(hall.location) : "") + "</div>" +
        "<h1>" + esc(hall.name) + "</h1>" +
        (hall.about ? '<p class="hero-about">' + esc(hall.about) + "</p>" : "") +
        '<div class="chips">' + chips + "</div>" +
        '<div class="hero-actions">' +
          (wa ? '<a class="btn btn-wa" href="' + esc(wa) + T(T('" target="_blank" rel="noopener">واتساب الحجز</a>')) : "") +
          T(T('<a class="btn btn-ghost" href="#days">شاهد الأيام المتاحة</a>')) +
        "</div>" +
      "</div>" +
      (hall.logo
        ? '<img class="hero-logo" src="' + esc(hall.logo) + '" alt="' + esc(hall.name) + '">'
        : '<div class="hero-logo hero-logo--text">' + esc(hall.name.slice(0, 1)) + "</div>") +
      "</div></section>";
  }

  function icon(body) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"' +
      ' stroke-linecap="round" stroke-linejoin="round" width="18" height="18">' + body + "</svg>";
  }

  function renderStrip(hall) {
    var items = [];
    if (hall.location) items.push([icon('<path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>'), T(T('الموقع')), esc(hall.location)]);
    if (hall.hours) items.push([icon('<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.1 2"/>'), T(T('المواعيد')), esc(hall.hours)]);
    if (Number(hall.day_price)) items.push([icon('<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M3 10h18"/>'), T(T('سعر اليوم')), esc(money(hall.day_price, hall.currency))]);
    if (hall.whatsapp) items.push([icon('<path d="M20 11.6a7.6 7.6 0 0 1-11.2 6.7L4.6 20l1.3-3.7A7.6 7.6 0 1 1 20 11.6z"/>'), T(T('الحجز والاستفسار')), T(T("واتساب ")) + esc(hall.whatsapp)]);
    if (!items.length) return "";
    return '<div class="strip">' + items.map(function (item) {
      return '<div class="strip-item"><div class="strip-icon">' + item[0] + '</div><div>' +
        '<div class="strip-label">' + item[1] + '</div><div class="strip-value">' + item[2] + "</div></div></div>";
    }).join("") + "</div>";
  }

  function renderGallery(hall) {
    if (!hall.gallery || !hall.gallery.length) return "";
    return T(T('<section class="section" id="gallery"><div class="section-head"><div><h2>صور القاعة</h2>')) +
      T(T('<p>لقطات من القاعة والتصميم</p><div class="rule"></div></div></div>')) +
      '<div class="shots">' + hall.gallery.map(function (src) {
        return '<figure class="shot"><img src="' + esc(src) + '" alt="' + esc(hall.name) + '" loading="lazy"></figure>';
      }).join("") + "</div></section>";
  }

  function payNote(hall) {
    var pay = hall.instapay || {};
    if (!pay.enabled || !pay.number) return "";
    return T(T('<div class="pay-note">الدفع المقدم بإنستاباي: <b>')) + esc(pay.number) + "</b>" +
      (pay.name ? " — " + esc(pay.name) : "") + "</div>";
  }

  function renderOffers(hall) {
    var offers = hall.offers || [];
    var body = offers.length
      ? offers.map(function (offer) {
          var chips = (offer.features || []).slice(0, 6).map(function (f) { return '<span class="mini">' + esc(f) + "</span>"; }).join("");
          var media = offer.image
            ? '<div class="offer-media"><img src="' + esc(offer.image) + '" alt="' + esc(offer.title) + '" loading="lazy"></div>'
            : '<div class="offer-media offer-media--empty"><span>' + esc((offer.title || "?").slice(0, 1)) + "</span></div>";
          var wa = waLink(hall.whatsapp, T(T("مرحبًا، أرغب في الاستفسار عن عرض: ")) + offer.title + " - " + hall.name);
          return '<article class="offer-card">' + media + '<div class="offer-body">' +
            "<h3>" + esc(offer.title) + "</h3>" +
            (offer.description ? "<p>" + esc(offer.description) + "</p>" : "") +
            '<div class="offer-features">' + chips + "</div>" +
            '<div class="offer-foot"><div class="price"><strong>' + esc(money(offer.price, hall.currency)) + "</strong>" +
            "<span>" + esc(offer.unit || "") + "</span></div>" +
            (wa ? '<a class="link-btn" href="' + esc(wa) + T(T('" target="_blank" rel="noopener">استفسار</a>')) : "") +
            "</div>" + payNote(hall) + "</div></article>";
        }).join("")
      : T(T('<p class="empty">لم تُضف عروض بعد.</p>'));
    return T(T('<section class="section" id="offers"><div class="section-head"><div><h2>العروض والأسعار</h2>')) +
      T(T('<p>كل ما تقدّمه القاعة، والأسعار واضحة</p><div class="rule"></div></div></div>')) +
      '<div class="offers">' + body + "</div></section>";
  }

  function renderCalendar(hall) {
    var booked = {}; (hall.booked || []).forEach(function (d) { booked[d] = "taken"; });
    (hall.blocked || []).forEach(function (d) { booked[d] = "blocked"; });
    var cursor = state.cursor;
    var year = cursor.getFullYear(), month = cursor.getMonth();
    var first = new Date(year, month, 1);
    var last = new Date(year, month + 1, 0);
    var offset = (first.getDay() + 1) % 7; /* Saturday first */
    var now = today();
    var cells = "";
    for (var i = 0; i < offset; i++) cells += '<div class="cal-cell empty"></div>';
    var availableCount = 0;
    for (var day = 1; day <= last.getDate(); day++) {
      var d = new Date(year, month, day);
      var key = iso(d);
      var cls = "available", label = T(T("متاح"));
      if (booked[key] === "taken") { cls = "taken"; label = T(T("محجوز")); }
      else if (booked[key] === "blocked") { cls = "blocked"; label = T(T("مغلق")); }
      else if (d < now) { cls = "past"; label = ""; }
      else availableCount++;
      cells += '<div class="cal-cell ' + cls + '">' + day + (label ? "<small>" + label + "</small>" : "") + "</div>";
    }
    var prevDisabled = (year === now.getFullYear() && month === now.getMonth()) ? " disabled" : "";
    return T(T('<section class="section" id="days"><div class="section-head"><div><h2>الأيام المتاحة</h2>')) +
      T(T('<p>يتم تحديثها تلقائيًا من تطبيق القاعة. الحجز عبر واتساب.</p><div class="rule"></div></div>')) +
      T(T('<div class="legend"><span><i class="dot dot-a"></i> متاح (')) + availableCount + ')</span>' +
      T(T('<span><i class="dot dot-t"></i> محجوز</span><span><i class="dot dot-p"></i> غير متاح</span></div></div>')) +
      '<div class="cal-wrap"><div class="cal-head"><div class="cal-title">' + MONTHS[month] + " " + year + "</div>" +
      '<div class="cal-nav"><button type="button" id="calPrev"' + prevDisabled + ">&#8250;</button>" +
      '<button type="button" id="calNext">&#8249;</button></div></div>' +
      '<div class="cal-grid">' + WEEK.map(function (w, index) { return '<div class="cal-dow">' + weekLabel(index) + "</div>"; }).join("") + cells + "</div></div></section>";
  }

  function renderContact(hall) {
    var wa = waLink(hall.whatsapp, T(T("مرحبًا، أرغب في الاستفسار عن حجز ")) + hall.name);
    var map = hall.map_url || (hall.location ? "https://maps.google.com/?q=" + encodeURIComponent(hall.location) : "");
    return '<section class="contact" id="contact"><div class="contact-card">' +
      T(T("<div><h2>احجز يومك في ")) + esc(hall.name) + "</h2>" +
      T(T("<p>للحجز والاستفسار تواصل معنا على واتساب، أو زر القاعة في المواعيد المذكورة.</p>")) +
      (hall.instapay && hall.instapay.enabled && hall.instapay.number
        ? T(T('<p style="margin-top:8px">الدفع المقدم متاح بإنستاباي على الرقم ')) + esc(hall.instapay.number) + "</p>" : "") +
      "</div>" +
      '<div class="contact-actions">' +
        (wa ? '<a class="btn btn-wa" href="' + esc(wa) + T(T('" target="_blank" rel="noopener">واتساب ')) + esc(hall.whatsapp) + "</a>" : "") +
        (map ? '<a class="btn btn-ghost" href="' + esc(map) + T(T('" target="_blank" rel="noopener">الموقع على الخريطة</a>')) : "") +
      "</div></div></section>";
  }


  /* ---------------------------------------------------------------------
     Booking form: day, name, phone, package and how they will pay. It opens
     WhatsApp to the hall with everything in the message. When the page is
     served by the hall app itself, the same request is also saved in the app
     as a pending request the admin confirms in الحجوزات.
     --------------------------------------------------------------------- */
  function bookingSection(hall) {
    var offers = (hall.offers || []).map(function (offer, index) {
      return '<option value="' + index + '">' + esc(offer.title) + " - " + esc(offer.price) + " " + esc(hall.currency) + "</option>";
    }).join("");
    var instapay = hall.instapay && hall.instapay.enabled;
    return T(T('<section class="section" id="book"><div class="section-head"><div><h2>احجز يومك</h2>')) +
      T(T("<p>اكتب البيانات، والرسالة تجهز لوحدها وتتبعت للقاعة على واتساب.</p><div class=\"rule\"></div></div></div>")) +
      '<form class="book-form" id="bookForm" novalidate>' +
      '<div class="book-grid">' +
        T(T('<div class="field"><label>التاريخ</label><input class="input" type="date" name="date" required></div>')) +
        T(T('<div class="field"><label>الاسم</label><input class="input" name="name" placeholder="اسمك" required></div>')) +
        T(T('<div class="field"><label>رقم الموبايل</label><input class="input" name="phone" inputmode="tel" placeholder="201001234567" required></div>')) +
        '<div class="field"><label>' + T("العرض") + '</label><select class="input" name="offer">' +
          (offers || T(T('<option value="">بدون عرض</option>'))) + "</select></div>" +
      "</div>" +
      '<div class="field"><label>' + T("طريقة الدفع") + "</label>" +
        '<label class="check"><input type="radio" name="payment" value="hall" checked> ' + T("الدفع في القاعة") + "</label>" +
        '<label class="check"><input type="radio" name="payment" value="instapay"' + (instapay ? "" : " disabled") + "> " +
          T("الدفع المقدم بإنستاباي") + (instapay ? "" : " (" + T("غير متاح") + ")") + "</label>" +
      "</div>" +
      '<div class="book-preview" id="bookPreview"></div>' +
      '<button class="btn btn-wa" type="submit" id="bookSend">' + T("إرسال الطلب على واتساب") + "</button>" +
      '<p class="small muted" id="bookNote"></p>' +
      "</form></section>";
  }

  function bindBooking(hall) {
    var form = document.getElementById("bookForm");
    if (!form) return;
    var preview = document.getElementById("bookPreview");
    var note = document.getElementById("bookNote");
    var dateInput = form.date;
    if (!dateInput.min) dateInput.min = new Date().toISOString().slice(0, 10);
    var DRAFT = "hall_book_draft";

    /* switching language reloads the page: the draft is kept in sessionStorage
       and put back, so nothing has to be typed twice */
    function saveDraft() {
      try {
        var draft = {
          date: form.date.value, name: form.name.value, phone: form.phone.value,
          offer: form.offer.value, payment: form.payment.value
        };
        sessionStorage.setItem(DRAFT, JSON.stringify(draft));
      } catch (e) {}
    }
    function restoreDraft() {
      try {
        var raw = sessionStorage.getItem(DRAFT);
        if (!raw) return;
        var draft = JSON.parse(raw);
        if (draft.date) form.date.value = draft.date;
        if (draft.name) form.name.value = draft.name;
        if (draft.phone) form.phone.value = draft.phone;
        if (draft.offer !== undefined && draft.offer !== null) form.offer.value = draft.offer;
        if (draft.payment === "instapay" && !form.payment[1].disabled) form.payment[1].checked = true;
      } catch (e) {}
    }
    restoreDraft();

    function chosen() {
      var offerIndex = form.offer.value;
      var offer = offerIndex === "" ? null : (hall.offers || [])[Number(offerIndex)];
      return {
        date: form.date.value,
        name: form.name.value.trim(),
        phone: form.phone.value.trim(),
        offer: offer,
        payment: form.payment.value
      };
    }
    function message(data) {
      /* the WhatsApp message stays short on purpose: the hall sees the name,
         and the full request (day, package, phone, payment) waits in الحجوزات */
      return "تم حجز جديد باسم " + (data.name || "-");
    }
    function update() {
      preview.textContent = message(chosen());
    }
    Array.prototype.forEach.call(form.querySelectorAll("input,select"), function (el) {
      el.addEventListener("input", function () { saveDraft(); update(); });
      el.addEventListener("change", function () { saveDraft(); update(); });
    });
    update();

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = chosen();
      if (!data.date || !data.name || !data.phone) {
        note.textContent = T("اكمل اليوم والاسم ورقم الموبايل.");
        return;
      }
      var text = message(data);
      preview.textContent = text;
      /* the hall app saves it as a pending request when this page is served by it */
      var body = {
        hall: hall.slug, date: data.date, name: data.name, phone: data.phone,
        payment: data.payment,
        offer_id: null
      };
      fetch("/api/site/request", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }).then(function (res) { return res.json().then(function (out) { return { ok: res.ok, out: out }; }); })
        .then(function (result) {
          if (result.ok) {
            note.textContent = T("تم تسجيل الطلب في القاعة كطلب جديد. أرسل الرسالة على واتساب كمان للتأكيد.");
          } else {
            note.textContent = result.out.error || "";
          }
        })
        .catch(function () { note.textContent = ""; });

      var link = waLink(hall.whatsapp, text);
      if (link) window.open(link, "_blank");
    });
  }

  function renderFooter(hall) {
    var stamp = state.snapshot.generated_at ? String(state.snapshot.generated_at).replace("T", " ").slice(0, 16) : "";
    return '<footer class="footer"><span>© ' + new Date().getFullYear() + " " + esc(hall.name) + "</span>" +
      "<span>" + (stamp ? T(T("آخر تحديث للبيانات: ")) + esc(stamp) : "") + "</span></footer>";
  }

  function render() {
    var hall = state.hall;
    applyTheme(hall);
    root.innerHTML = renderTopbar(hall) + renderHero(hall) + renderStrip(hall) +
      renderGallery(hall) + renderOffers(hall) + renderCalendar(hall) + bookingSection(hall) +
      renderContact(hall) + renderFooter(hall);
    bindBooking(hall);
    var select = document.getElementById("hallSelect");
    if (select) {
      select.addEventListener("change", function () {
        var hall = state.snapshot.halls.filter(function (h) { return h.slug === select.value; })[0];
        if (hall) {
          state.hall = hall;
          history.replaceState(null, "", "?h=" + hall.slug);
          render();
        }
      });
    }
    document.getElementById("calPrev").addEventListener("click", function () {
      state.cursor = new Date(state.cursor.getFullYear(), state.cursor.getMonth() - 1, 1);
      refreshCalendar();
    });
    document.getElementById("calNext").addEventListener("click", function () {
      state.cursor = new Date(state.cursor.getFullYear(), state.cursor.getMonth() + 1, 1);
      refreshCalendar();
    });
  }

  function refreshCalendar() {
    var section = document.getElementById("days");
    var wrapper = document.createElement("div");
    wrapper.innerHTML = renderCalendar(state.hall);
    section.replaceWith(wrapper.firstElementChild);
    document.getElementById("calPrev").addEventListener("click", function () {
      state.cursor = new Date(state.cursor.getFullYear(), state.cursor.getMonth() - 1, 1);
      refreshCalendar();
    });
    document.getElementById("calNext").addEventListener("click", function () {
      state.cursor = new Date(state.cursor.getFullYear(), state.cursor.getMonth() + 1, 1);
      refreshCalendar();
    });
  }

  load();
})();
