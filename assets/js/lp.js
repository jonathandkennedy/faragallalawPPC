/* Faragalla Law — PPC landing page runtime (~3KB, no dependencies)
   Handles: UTM/GCLID capture, form submit → thank-you redirect,
   dataLayer events, and focus management for CTA anchor jumps. */
(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];

  var TRACK_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid'];
  var STORE_KEY = 'fl_attribution';

  /* ---- Google Ads conversions (direct gtag, no GTM dependency) ----
     Fired only after Formspree accepts the POST. Qualified = Primary bidding
     signal; not_yet = Secondary (observation only). Labels live in Google Ads
     465-923-1250 → Goals → Conversions. */
  var AW_ID = 'AW-11003861805';
  var AW_LABELS = {
    lead_qualified:   'y59cCKiB2KIdEK22hv8o',
    lead_unqualified: '0Ut9CKuB2KIdEK22hv8o',
    /* "Lead - website form (results LP, non-detention)" — all non-detention
       pages, Primary, $100. Created Oct 19 in Ads 465-923-1250. */
    lead_generic:     'GEUYCM3K46IdEK22hv8o'
  };
  var AW_TIMEOUT_MS = 1500; // never hold the redirect longer than this if the tag is blocked

  function loadGtag() {
    if (window.gtag) return;
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', AW_ID, { send_page_view: false }); // GTM already reports page views
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + AW_ID;
    document.head.appendChild(s);
  }

  function fireAdsConversion(eventName, done) {
    var label = AW_LABELS[eventName];
    var fired = false;
    var finish = function () { if (!fired) { fired = true; if (done) done(); } };
    if (!label || typeof window.gtag !== 'function') { finish(); return; }
    window.gtag('event', 'conversion', {
      send_to: AW_ID + '/' + label,
      value: eventName === 'lead_unqualified' ? 0 : 100,
      currency: 'USD',
      event_callback: finish
    });
    setTimeout(finish, AW_TIMEOUT_MS);
  }

  function safeStorage(fn, fallback) {
    try { return fn(); } catch (e) { return fallback; }
  }

  /* ---- Attribution: capture URL params, persist first-touch + last-touch ---- */
  function getAttribution() {
    var params = new URLSearchParams(window.location.search);
    var current = {};
    TRACK_KEYS.forEach(function (k) {
      var v = params.get(k);
      if (v) current[k] = v.slice(0, 200);
    });

    var stored = safeStorage(function () {
      return JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    }, null) || { first: null, last: null };

    if (Object.keys(current).length) {
      current._ts = new Date().toISOString();
      current._lp = window.location.pathname;
      if (!stored.first) stored.first = current;
      stored.last = current;
      safeStorage(function () { localStorage.setItem(STORE_KEY, JSON.stringify(stored)); });
    }
    return stored;
  }

  var attribution = getAttribution();

  /* ---- Fill hidden fields in every form ---- */
  function fillHidden(form) {
    var last = attribution.last || {};
    var first = attribution.first || {};
    TRACK_KEYS.forEach(function (k) {
      var el = form.querySelector('[name="' + k + '"]');
      if (el && !el.value) el.value = last[k] || '';
    });
    var setVal = function (name, val) {
      var el = form.querySelector('[name="' + name + '"]');
      if (el) el.value = val || '';
    };
    setVal('landing_page', window.location.pathname);
    setVal('page_url', window.location.href.slice(0, 500));
    setVal('first_touch', first._ts ? (first.utm_source || first.gclid ? JSON.stringify(first).slice(0, 500) : '') : '');
    setVal('referrer', document.referrer.slice(0, 300));
    setVal('device', window.matchMedia('(max-width: 899px)').matches ? 'mobile' : 'desktop');
  }

  /* ---- Page name (campaign) for analytics events, read from the baked hidden field ---- */
  function pageName() {
    var el = document.querySelector('.lp-form [name="page_name"]');
    return el ? el.value : '';
  }

  /* ---- User-provided data for Google enhanced conversions.
     Stored in sessionStorage on submit; the thank-you page attaches it to the
     generate_lead push, where GTM's user-provided-data variable reads and
     Google hashes it client-side. ---- */
  function userData(form) {
    var val = function (name) {
      var el = form.querySelector('[name="' + name + '"]');
      return el ? el.value.trim() : '';
    };
    var data = {};
    if (val('email')) data.email = val('email');
    var phone = val('phone').replace(/[^\d+]/g, '');
    if (phone) {
      if (phone.charAt(0) !== '+') {
        if (phone.length === 10) phone = '+1' + phone;          // US/CA 10-digit
        else if (phone.length === 11 && phone.charAt(0) === '1') phone = '+' + phone;
        else phone = '+' + phone;
      }
      data.phone_number = phone;
    }
    var name = val('name');
    if (name) {
      var parts = name.split(/\s+/);
      data.address = {
        first_name: parts[0],
        last_name: parts.length > 1 ? parts.slice(1).join(' ') : ''
      };
    }
    return data;
  }

  /* ---- Urgent selection → surface the phone number immediately ---- */
  var URGENT_RX = /urgent|urgente|emergencia|detained|detenido|detention facility|centro de detención|acaban de llevar|picked up|fear of arrest|temor de arresto/i;

  function watchUrgency(form) {
    var note = form.getAttribute('data-urgent-note');
    var tel = form.getAttribute('data-phone-tel');
    var display = form.getAttribute('data-phone-display');
    if (!note || !tel) return;

    form.querySelectorAll('select').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var chosen = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : '';
        var existing = sel.parentNode.querySelector('.urgent-note');
        if (URGENT_RX.test(chosen)) {
          if (existing) return;
          var div = document.createElement('div');
          div.className = 'urgent-note';
          var span = document.createElement('span');
          span.textContent = note + ' ';
          var a = document.createElement('a');
          a.href = 'tel:' + tel;
          a.textContent = display || tel;
          a.setAttribute('data-call-location', 'urgent-note');
          a.addEventListener('click', function () {
            window.dataLayer.push({ event: 'phone_click', link_location: 'urgent-note', page_path: window.location.pathname, page_name: pageName() });
          });
          div.appendChild(span);
          div.appendChild(a);
          sel.parentNode.appendChild(div);
          window.dataLayer.push({ event: 'urgent_selected', form_location: form.getAttribute('data-form-location') || 'unknown', page_path: window.location.pathname, page_name: pageName() });
        } else if (existing) {
          existing.remove();
        }
      });
    });
  }

  /* ---- "I don't know where they are" → show the official-locator box under
     the field right away. Never blocks the submit. ---- */
  var LOCUNK_RX = /no sé dónde|can.t find where|don.t know where/i;

  function watchLocationUnknown(form) {
    var box = form.querySelector('.locator-box--inline');
    if (!box) return;
    var sels = form.querySelectorAll('select');
    var update = function () {
      var host = null;
      sels.forEach(function (sel) {
        var opt = sel.options[sel.selectedIndex];
        var unknown = opt && (LOCUNK_RX.test(opt.text) || (sel.name === 'detained_state' && sel.value === 'unknown'));
        if (unknown && !host) host = sel;
      });
      if (host) {
        host.parentNode.appendChild(box);
        if (box.hidden) {
          window.dataLayer.push({ event: 'location_unknown_selected', form_location: form.getAttribute('data-form-location') || 'unknown', page_path: window.location.pathname, page_name: pageName() });
        }
        box.hidden = false;
      } else {
        box.hidden = true;
      }
    };
    sels.forEach(function (sel) { sel.addEventListener('change', update); });
  }

  /* ---- Form submit: POST, then redirect to thank-you (the real conversion page) ---- */
  function handleForm(form) {
    fillHidden(form);
    watchUrgency(form);
    watchLocationUnknown(form);
    if (form.querySelector('[name="retainer_ability"]') || AW_LABELS.lead_generic) loadGtag();

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Honeypot: silently drop bot submissions
      var hp = form.querySelector('[name="company_website"]');
      if (hp && hp.value) return;

      var status = form.querySelector('.lp-form__status');
      var btn = form.querySelector('button[type="submit"]');
      var location_id = form.getAttribute('data-form-location') || 'unknown';
      var msgSending = form.getAttribute('data-msg-sending') || 'Sending your request…';
      var msgError = form.getAttribute('data-msg-error') || 'Something went wrong sending the form. Please call us instead — the number is at the top of the page.';
      var thankYou = form.getAttribute('data-thankyou') || '/thank-you.html';

      fillHidden(form); // refresh in case params arrived late

      var ud = userData(form);
      try { sessionStorage.setItem('fl_lead_user_data', JSON.stringify(ud)); } catch (err) {}

      var selVal = function (names) {
        for (var i = 0; i < names.length; i++) {
          var el = form.querySelector('[name="' + names[i] + '"]');
          if (el && el.value) return el.value;
        }
        return '';
      };

      var submitPush = {
        event: 'lead_form_submit',
        form_location: location_id,
        page_path: window.location.pathname,
        page_name: pageName(),
        user_data: ud
      };
      var citizenship = selVal(['citizenship']);   // E-2 pages: split leads by country
      if (citizenship) submitPush.citizenship = citizenship;
      window.dataLayer.push(submitPush);

      /* Lead qualification (detention pages): classify on retainer ability
         (pay_today | credit_card | not_yet). Only pay_today / credit_card
         count as a Google Ads lead — see STRATEGY.md. */
      var retainer = selVal(['retainer_ability']);
      var isNotYet = retainer === 'not_yet';
      if (retainer) {
        window.dataLayer.push({
          event: isNotYet ? 'lead_unqualified' : 'lead_qualified',
          lead_language: document.documentElement.lang || 'en',
          lead_page: window.location.pathname,
          retainer_ability: retainer,
          detained_state: selVal(['detained_state']),
          who_detained: selVal(['relationship', 'parentesco']),
          situation: selVal(['situation', 'situacion'])
        });
      }

      if (btn) { btn.disabled = true; btn.setAttribute('data-label', btn.textContent); btn.textContent = msgSending; }
      if (status) { status.className = 'lp-form__status lp-form__status--sending'; status.textContent = msgSending; }

      var endpoint = form.getAttribute('data-endpoint');
      var body = new URLSearchParams(new FormData(form)).toString();
      var target = endpoint && endpoint !== '' ? endpoint : '/';

      fetch(target, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json' /* Formspree returns JSON for AJAX posts */
        },
        body: body
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (isNotYet) {
          // Unqualified leads never reach the conversion thank-you page: they
          // go to the resources page (official locator + government guide),
          // which fires no lead event.
          var resPath = form.getAttribute('data-thankyou-notyet');
          var goRes = function () {
            if (resPath) { window.location.assign(resPath + '?from=' + encodeURIComponent(window.location.pathname)); return; }
            form.hidden = true;
          };
          fireAdsConversion('lead_unqualified', goRes);
          return;
        }
        var qs = new URLSearchParams();
        qs.set('from', window.location.pathname);
        if (retainer) qs.set('qual', '1');
        if (attribution.last && attribution.last.gclid) qs.set('gclid', attribution.last.gclid);
        var go = function () { window.location.assign(thankYou + '?' + qs.toString()); };
        fireAdsConversion(retainer ? 'lead_qualified' : 'lead_generic', go);
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = btn.getAttribute('data-label'); }
        if (status) {
          status.className = 'lp-form__status lp-form__status--error';
          status.textContent = msgError;
        }
        window.dataLayer.push({ event: 'lead_form_error', form_location: location_id });
      });
    });
  }

  /* ---- Phone click tracking ---- */
  function trackCalls() {
    document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
      a.addEventListener('click', function () {
        window.dataLayer.push({
          event: 'phone_click',
          link_location: a.getAttribute('data-call-location') || 'page',
          page_path: window.location.pathname,
          page_name: pageName()
        });
      });
    });
  }

  /* ---- CTA anchors: after scrolling to a form, move focus to its first field ---- */
  function focusOnJump() {
    document.querySelectorAll('a[data-jump-form]').forEach(function (a) {
      a.addEventListener('click', function () {
        var id = a.getAttribute('href').slice(1);
        var section = document.getElementById(id);
        if (!section) return;
        var field = section.querySelector('input:not([type="hidden"]), select');
        if (field) setTimeout(function () { field.focus({ preventScroll: true }); }, 450);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('form.lp-form').forEach(handleForm);
    trackCalls();
    focusOnJump();
  });
})();
