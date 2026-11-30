# Faragalla Law — PPC Landing Page Hub

A self-contained hub of 50 campaign landing pages for faragallalaw.com paid
traffic (the `results.goldbergloren.com` pattern: one focused, noindexed page
per campaign, no site navigation, one offer per page), in three sections:

- **26 campaign pages** — 17 English plus a 9-page Spanish set (national
  anchor, arreglar papeles, ajuste de estatus, residencia por matrimonio,
  deportación, familiar detenido, ciudadanía, Houston, and E-2 para
  mexicanos), all sharing the Spanish thank-you page `/gracias.html`.
- **7 detention & removal geo landers** — Texas detention + deportation in
  English and Spanish, Louisiana, Georgia/Florida, and a Spanish
  "otros estados" transfer page, plus two national bond landers
  (/fianza-de-inmigracion/, /immigration-bond-lawyer/). All nine detention
  pages carry the $2,500-retainer qualification layer from the Oct 19
  campaign handoff (fee bar, retainer + state form fields,
  lead_qualified/lead_unqualified events) and, with the four deportation
  pages, the Nov 30 hiring-line layer (locator box under the H1,
  private-firm line, call buttons labelled as a line for hiring a lawyer).
- **10 sitelink conversion pages** — slim, form-first pages with distinct URLs
  for Google Ads sitelink assets (case review, callback, Se Habla Español,
  bond eligibility, flat fees, free consultation, work
  visas, reviews, attorney bio, contact); see the sitelink tables in
  STRATEGY.md for link texts, descriptions, and the free-consultation flag.

- **Campaign strategy, keyword data, ad structure:** [STRATEGY.md](STRATEGY.md)
- **Raw keyword research exports:** `research/keywords-us.tsv`, `research/keywords-canada.tsv`

## Build & preview

Zero dependencies — Python 3.8+ only:

```bash
python3 build.py                 # renders everything into public/
cd public && python3 -m http.server 8000   # preview at http://localhost:8000
```

`public/` is committed, so the site is deploy-ready without running anything.

## Structure

```
build.py                  generator (all shared page template logic + i18n strings)
content/site.json         firm-wide config: phone, stats, offer, disclaimers, GTM, form endpoint
content/pages/*.json      one file per campaign: all copy, FAQs, form qualifiers, meta;
                          optional "lang", "ui" (template-string overrides),
                          "site_overrides" (per-page firm copy, e.g. Spanish stats/attorney bio),
                          "section" (hub-index grouping), "template": "sitelink" (slim
                          form-first layout), "call_first" (big call button above the form),
                          "form_title_bottom" (final-CTA form heading override),
                          "hire_line": true (detention/removal layer: locator box under the H1,
                          private-firm line, call buttons labelled as a hiring line), and a
                          qualifier's "default" (preselected dropdown answer)
content/site.json → redirects   retired slug → live slug; build.py emits a redirect stub
static/                   files copied verbatim to the site root on every build
                          (Google Search Console verification file lives here — never delete)
assets/css/lp.css         design system (mobile-first, system fonts, WCAG-checked buttons)
assets/js/lp.js           ~3KB runtime: UTM/gclid capture, form submit, dataLayer events
public/                   generated output — the deployable site
  index.html              internal hub directory (never an ad destination)
  thank-you.html          conversion page (fires generate_lead)
  gracias.html            Spanish conversion page (same event)
  <campaign>/index.html   50 landing pages (34 EN + 16 ES)
  thank-you-resources/, gracias-recursos/   pages for "not yet" detention leads (fire no conversion)
  find-a-detainee/        redirect stub for the retired page (see site.json → redirects)
research/                 keyword research exports + US-vs-Canada analysis (Aug 2026)
```

To edit copy: change the JSON, run `python3 build.py`, commit both.

## Deploying

Any static host works. Netlify is the zero-config path:

1. New site from this repo, publish directory `public/`, no build command
   (or build command `python3 build.py` if you prefer building on deploy).
2. Forms work immediately — every form has `data-netlify="true"`; submissions
   appear in the Netlify Forms dashboard. Add email notifications there.
3. Point DNS: `results.faragallalaw.com` (or `go.` / `lp.`) → Netlify.

### Form backend — three options, pick one in `content/site.json`

1. **Netlify Forms** (default, zero config): deploy on Netlify and forms just
   work — submissions in the Netlify dashboard, email notifications available.
2. **Formspree**: create a form at formspree.io, copy the ID from the endpoint
   URL (`formspree.io/f/THIS-PART`), set `form.formspree_id`, rebuild. You get
   per-page email subjects ("New lead — E-2 Treaty Investor Visa…"), the
   `_gotcha` server-side honeypot, reply-to set from the lead's email, and a
   no-JS fallback straight to Formspree. Free tier is 50 submissions/month —
   fine for testing, upgrade before sending traffic. JS still redirects to the
   local thank-you page, so conversion tracking is unaffected.
3. **CRM/webhook** (Zapier, HighLevel, Lawmatics): set `form.endpoint` to the
   POST URL, rebuild. URL-encoded form data is posted there; thank-you
   redirect on any 2xx. `endpoint` takes precedence over `formspree_id`.

All three receive every hidden attribution field (utm_*, gclid, first-touch,
campaign_page, form_location).

## 🚨 Launch checklist — do not send paid traffic until every box is checked

**Blockers (legal/trust):**
- [x] ~~Testimonials~~ — **SET (2026-10-07): two verbatim 5-star Google
  reviews (Gursharan Clare — E-2 from Canada; Randa Nassar —
  citizenship/green card) in `site.json → testimonials`, rendered on all 30
  full-template pages and `/reviews/`.** Transcribed exactly, including the
  reviewers' own spelling. Family/citizenship pages lead with the relevant
  review via `testimonial_ids`. Remaining: confirm with the firm that
  reproducing these public reviews is OK (the on-page line says "with
  permission"), and add a detention/bond review for the detention pages
  when one exists — add to the `testimonials` array and reference by id.
- [x] ~~Attorney photo~~ — **SET (2026-09-03): client-supplied headshot,
  background removed, at `assets/img/sam-faragalla.webp`** (37KB WebP with
  alpha, localized alt text, lazy-loaded). Rendered on all 28 full-template
  pages (the 6 slim sitelink pages skip the attorney section) on a
  brand-navy panel. Remaining sanity check: confirm with the firm this is
  Sam Faragalla's actual likeness (no AI/stock imagery on a law firm page).
- [ ] **Consultation offer** (`site.json → consultation.line`): state plainly
  whether the consultation is free or paid, its length, and what it includes.
  **Now urgent:** the client-supplied `/free-consultation/` sitelink page
  advertises a free consultation while every other page says "flat-rate…
  any consultation fee confirmed." Do not send traffic to both messages —
  resolve free-vs-paid, then either update `consultation.line` site-wide
  (free) or retire `/free-consultation/` (paid). See the sitelink notes in
  STRATEGY.md.
- [ ] **Verify all claims** with the firm: 27+ years / 2,000+ cases / 4.8
  rating (`site.json → stats`), Baker McKenzie background, NY bar admission,
  "respond within one business day", flat-fee statements on every page, office
  line. Remove anything the firm can't substantiate.
- [ ] **Office addresses**: several state bars require a physical address on
  attorney advertising. Add street addresses to the footer
  (`site.json → offices_line`).
- [ ] **Privacy policy URL** (`site.json → privacy_url`) resolves. Required for
  Google Ads lead gen.
- [ ] **Attorney-ad review**: have the firm's ethics/advertising counsel review
  the pages (headlines and FAQ answers are written to avoid outcome promises —
  keep it that way).
- [x] ~~Google reviews link~~ — **SET (2026-09-03):
  `https://share.google/xm8QIinurlCWwjkgy`** (client-supplied share link),
  rendered as the starred-rating link in every hero and the "Google Business
  Profile" source link under the testimonials. Sanity check after deploy:
  click it once and confirm it opens the firm's profile with reviews.

**From the Oct 19, 2026 detention handoff — [CONFIRM WITH CLIENT] before these lines can be added:**
- [ ] Payment plans on the balance (option + copy omitted until confirmed)
- [ ] Zelle / bank transfer as accepted payment methods (pages say cards only)
- [ ] Family members splitting the payment (line omitted)
- [ ] Retainer scope: $2,500 covers locate + G-28 + bond request — confirm
  that's right for detention/bond matters specifically
- [ ] Still open: free vs. flat-rate consultation (contradicts
  /free-consultation/ sitelink)

**From the Nov 30, 2026 landing page handoff — open items:**
- [ ] **Consultation fee amount** from the client: every page still says the
  firm will confirm "any consultation fee" and gives no number. Once known
  it goes next to the $2,500 line, in the costs section and in the form
  disclosure (`site.json → consultation.line`).
- [ ] **Japan and Singapore**: consular post and visa validity period from
  the attorney. The three new E-2 pages name no post and state no validity
  figure until then.
- [ ] Ads side: remove the "Find a Detainee" sitelink; set the call
  conversion to 90 seconds or longer; add the "we are not ICE" greeting on
  the tracking number; split the E-2 campaign by country onto the new pages.
- [ ] If the old "Lead Form (Ads)" GTM trigger matches on a URL containing
  "thank-you" or "gracias", it will also fire on the new resources pages
  (see STRATEGY.md, hiring-line section).

**From the Oct 7, 2026 Google Ads audit (fix list PDF):**
- [ ] **REDEPLOY — the live site is stale.** The audit saw placeholder
  reviews on /deportation-defense-lawyer/ and /e2-visa-canadian-citizens/;
  the repo replaced every placeholder with verbatim reviews on 2026-10-07
  and `build.py` now *fails the build* if a placeholder would render.
  Deploying current `main` closes audit item P0-1.
- [ ] **Call tracking (P0-2) — decided: CallRail (Oct 8).** Snippet already
  on every page. Remaining work is dashboard-side: CallRail number pool
  swapping (866) 655-3729 with Google Ads source, CallRail→Google Ads
  integration at 60s minimum, the CallRail action set Primary (CTM and
  Google website-call actions stay secondary), then a test call after
  deploy. Step-by-step in STRATEGY.md "Call tracking — DECIDED".
- [ ] **Enhanced conversions (P0-3)**: site side done (user_data on the
  thank-you `generate_lead` push); finish the GTM variable + tag toggle per
  STRATEGY.md step 4b.
- [ ] **Urgency ops (P1-5)**: pages now surface "call now" the moment an
  urgent option is selected, but the firm must confirm after-hours call
  answering (Texas campaigns run 24/7) and set up a Formspree auto-reply
  (dashboard feature) so urgent submitters get an instant acknowledgment.
- [ ] Dallas + San Antonio Spanish landers built (P1-6) — set them as
  keyword-level final URLs for [abogado de inmigracion dallas] / [... san
  antonio] in the account.

**Plumbing:**
- [x] ~~`site.json → gtm_id`~~ — **SET (2026-08-21): `GTM-T88G9RDN`
  (GTM account 6249382821), rendered on every page (head snippet + noscript
  iframe).** Remaining GTM work happens inside the container: add GA4 + Ads
  conversion triggers on `generate_lead` (thank-you view) and `phone_click`,
  scope hub triggers by hostname if the container also serves the main site,
  and verify with GTM preview mode.
- [x] ~~Form backend chosen~~ — **SET (2026-08-21): Formspree form
  `mzepqygr`** (`https://formspree.io/f/mzepqygr`). Every submission names its
  source page three ways: email subject ("New lead — <campaign> — /<slug>/"),
  the build-baked `page_name` field, and `campaign_page`/`landing_page`/
  `page_url`. Note: free tier = 50 submissions/mo — upgrade before real spend.
- [ ] **Test lead end-to-end** (do this from a browser once deployed — this
  couldn't be sent from the build environment): submit a form → confirm the
  thank-you redirect → confirm the Formspree notification email arrives with
  the page name in the subject and the gclid/utm fields in the body.
- [x] ~~Phone number~~ — **SET (2026-08-21): (866) 655-3729 on every page**
  (header, hero, final CTA, sticky bar, footer, thank-you pages, and
  LegalService schema).
- [x] ~~Call tracking~~ — **SET (2026-09-03): CallRail swap.js (company
  854671427) on every page before `</body>`** (`site.json →
  callrail_swap_url`). Verify in CallRail: the swap target matches
  (866) 655-3729, the pool is sized for the traffic, and Google Ads
  integration is on for keyword-level call attribution. Test after deploy:
  visit a page with `?gclid=test` and confirm the displayed number swaps.
- [ ] Custom domain + HTTPS live; `curl -I` each page returns 200.
- [ ] Real-device pass: iPhone Safari + Android Chrome — sticky bar doesn't
  cover the form's submit button, tel: links dial, forms submit.

**Spanish pages (all 16) extra blockers:**
- [x] ~~Confirm Spanish-speaking intake~~ — **CONFIRMED (2026-08-21): intake
  operates in both English and Spanish.** Pages and footers now state it
  (`site.json → languages_line`).
- [ ] Native-speaker review of the page copy (written in professional formal
  Spanish; a quick read by a native speaker is cheap insurance).
- [ ] Spanish testimonials: paste verbatim Spanish-language Google reviews.

**Nice-to-have before scale:**
- [ ] Favicon/logo files replacing the inline SVG "F".
- [ ] Speed sanity check (PageSpeed Insights) — pages are ~35KB with system
  fonts and no libraries, so scores should be green out of the box.
- [ ] If the firm has a real NYC or Miami office, clone the Houston page for
  those metros (verify the office claim first — location pages without a real
  presence are a bar-rules and Google Ads policy risk).

## Review fixes implemented

The rebuild bakes in every P0/P1 from the mobile audit of the old E-2 page:

| Audit issue | Where fixed |
|---|---|
| Blank mobile header, no brand | `.lp-header` — wordmark + tagline + tap-to-call always visible |
| `top: 200px` form gap bug | Form card is `position: static`, in normal flow after hero copy |
| Form below the fold, weak first screen | Eyebrow → H1 → 3 bullets → CTA → trust strip → form (the audit's exact prescription); desktop shows the full form above the fold |
| Misleading "Request Consultation" CTA | All CTAs anchor to the actual form and say what you get (e.g. "Request My E-2 Eligibility Review"); sticky-bar/anchor CTAs move focus into the first field |
| Undefined consultation offer | Offer named per page; response time + fee line + next steps in form microcopy and thank-you page (fee line is a launch-checklist item) |
| Generic "Path to Success" headline / guarantee-adjacent copy | Intent-matched H1s; zero outcome-promise language anywhere; "We Handle the Rest" replaced with specific process steps |
| Inconsistent CTA labels everywhere | One offer name + one CTA verb per page, reused in header, hero, sticky bar, form button |
| No pricing expectations | A "What does it cost?" section on every page (structure honesty without publishing fees) |
| No qualification | "Fit / not a fit" section + 2 qualifying dropdowns in every form |
| Generic/duplicated testimonials, fake-looking badge | Two clearly-marked verbatim-review slots + link to the Google profile; no imitation badges |
| ChatGPT-named attorney image | Explicit real-photo placeholder + launch blocker |
| Two different forms | One `render_form()` used in both locations — identical fields |
| `type="text"` phone input | `type="tel"` + `inputmode` + autocomplete everywhere; 16px inputs (no iOS zoom) |
| No phone-privacy microcopy | "Used only to follow up about your inquiry — no marketing calls." |
| No thank-you state | Dedicated `/thank-you.html` with next steps + doc checklist; fires `generate_lead` |
| No privacy/no-attorney-client language | Microcopy under every submit button + full footer disclaimer |
| "Submit" button | Benefit-labeled buttons per campaign |
| Cyan/white contrast failure (2.1:1) | Cyan buttons carry navy-950 text — 7.7:1 (AAA); white text only on navy |
| Text over busy video/imagery | Controlled gradient hero, fully opaque type |
| Sticky CTA: z-index 2147483647, no safe-area, links to /contact-us/ | Bottom bar: z-index 90, `env(safe-area-inset-bottom)`, body padding reserve, links to on-page form + tel:, visible immediately |
| Exit-point navigation | No nav; footer has only privacy + main site |
| No UTM/GCLID capture | 15 hidden tracking fields, localStorage first-touch, auto-filled |
| No conversion architecture | dataLayer events: `lead_form_submit`, `phone_click`, `generate_lead`, `lead_form_error` (see STRATEGY.md) |
| 23 CSS + 29 JS files, GSAP/Lenis | One CSS file + one 3KB JS file; native `<details>` FAQ; CSS-only smooth scroll with `scroll-margin-top` |
| Broken Khyay font 404s | System font stack only — nothing to 404, no layout shift |
| Copied Dallas metadata, trailing-pipe title | Unique per-campaign title/description/OG/canonical |
| Article/BlogPosting schema, wordCount 7 | `LegalService` + `FAQPage` JSON-LD |
| Competing scroll systems | One native mechanism + a focus handler |
| Paid traffic leaking to generic pages | Every CTA resolves on-page (form or tel:); hub index is internal-only |
