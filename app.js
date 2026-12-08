(function () {
  "use strict";
  const CONFIG = window.SURENEST_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = n => "₹" + Math.round(n).toLocaleString("en-IN");
  const round50k = n => Math.round(n / 50000) * 50000;

  /* ---------- Router ---------- */
  const views = $$("[data-view]");
  function route() {
    const name = location.hash.slice(1) || "home";
    const target = $(`[data-view="${name}"]`) ? name : "home";
    views.forEach(v => (v.hidden = v.dataset.view !== target));
    $$("nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + target));
    $("#nav").classList.remove("open");
    $(".menu-btn").setAttribute("aria-expanded", "false");
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  $(".menu-btn").addEventListener("click", e => {
    const open = $("#nav").classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", String(open));
  });

  /* ---------- Config placeholders ---------- */
  $$("[data-config]").forEach(el => (el.textContent = CONFIG[el.dataset.config] || ""));

  /* ---------- Reusable enquiry form ---------- */
  const INTERESTS = ["General enquiry", "Health Insurance", "Term Life Insurance", "Claim Assistance", "Policy Review"];
  function enquiryHTML(interest) {
    const opts = INTERESTS.map(o => `<option${o === interest ? " selected" : ""}>${o}</option>`).join("");
    return `<form class="card form" data-enquiry novalidate>
      <h3>Talk to a SureNest advisor</h3>
      <p class="small muted">Optional. You can view all calculator results without sharing any details.</p>
      <label>Full name<input name="name" autocomplete="name" required></label>
      <label>Mobile number<input name="mobile" inputmode="numeric" maxlength="10" required></label>
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label>Insurance interest<select name="interest">${opts}</select></label>
      <label>Preferred contact method<select name="pref"><option>Phone call</option><option>WhatsApp</option><option>Email</option></select></label>
      <label class="check"><input type="checkbox" name="consent" required> I consent to SureNest contacting me about this enquiry. See the privacy notice in the footer.</label>
      <div class="error" role="alert"></div>
      <button class="btn gold" type="submit">Send enquiry</button>
    </form>`;
  }
  $$("[data-enquiry-slot]").forEach(el => (el.innerHTML = enquiryHTML(el.dataset.enquirySlot)));

  function validateEnquiry(f) {
    const errs = [];
    if (!f.name.value.trim()) errs.push("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(f.mobile.value.trim())) errs.push("Enter a valid 10-digit Indian mobile number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) errs.push("Enter a valid email address.");
    if (!f.consent.checked) errs.push("Consent is required to send an enquiry.");
    return errs;
  }

  /* ---------- Calculators ---------- */
  const readForm = f => Object.fromEntries(new FormData(f));
  const num = v => (v === "" || v == null ? 0 : Number(v));
  const fail = (f, errs) => {
    f.querySelector(".error").textContent = errs.join(" ");
    f.parentElement.querySelector(".results").innerHTML = "";
    return false;
  };
  const clearErr = f => (f.querySelector(".error").textContent = "");

  const CALCS = {};

  /* Tool 1: Health coverage (illustrative) */
  CALCS.health = f => {
    const v = readForm(f);
    const age = num(v.age), adults = num(v.adults), kids = num(v.children);
    const existing = num(v.existing), pref = num(v.preferred);
    const errs = [];
    if (!(age >= 18 && age <= 100)) errs.push("Enter the primary insured's age between 18 and 100.");
    if (!(adults >= 1 && adults <= 6)) errs.push("Adults must be between 1 and 6.");
    if (!(kids >= 0 && kids <= 6)) errs.push("Children must be between 0 and 6.");
    if (existing < 0 || pref < 0) errs.push("Amounts cannot be negative.");
    if (errs.length) return fail(f, errs);
    clearErr(f);

    // Transparent illustrative model
    const base = v.city === "metro" ? 1000000 : 500000;      // assumed baseline per adult
    const household = base * adults + base * 0.5 * kids;      // children at 50% of adult baseline
    const ageFactor = age >= 60 ? 1.5 : age >= 45 ? 1.25 : 1; // age uplift assumption
    const low = round50k(household * ageFactor);
    const high = round50k(low * 1.5);                         // range width assumption
    const gapLow = Math.max(0, low - existing), gapHigh = Math.max(0, high - existing);

    f.parentElement.querySelector(".results").innerHTML = `
      <div class="card"><h3>Family profile</h3>
        <p>${adults} adult(s) and ${kids} child(ren). Primary insured aged ${age}. ${v.city === "metro" ? "Metro" : "Non-metro"} city tier.</p></div>
      <div class="card"><h3>Illustrative suggested cover range</h3>
        <div class="range">${money(low)} – ${money(high)}</div>
        <p class="small muted">This is an illustrative range for the household, not a recommendation.</p></div>
      <div class="card"><h3>Existing cover</h3><p>${money(existing)}</p>
        ${pref ? `<p class="small">You mentioned a preferred cover of ${money(pref)}.</p>` : ""}</div>
      <div class="card"><h3>Potential coverage gap to review</h3>
        <div class="range">${gapLow === 0 && gapHigh === 0 ? "None indicated" : money(gapLow) + " – " + money(gapHigh)}</div>
        <p class="small muted">Gap = suggested range minus existing cover, floored at zero.</p></div>
      <div class="card"><h3>Factors affecting the estimate</h3><ul>
        <li>Number of insured individuals.</li><li>City tier (metro assumed higher baseline).</li>
        <li>Age of primary insured (uplift above 45 and 60).</li><li>Existing cover, which reduces the gap.</li></ul></div>
      <div class="card"><h3>Assumptions</h3><ul>
        <li>Baseline ₹${base / 100000} lakh per adult, children at 50%.</li>
        <li>Age uplift: ×1.25 from 45, ×1.5 from 60.</li>
        <li>Range upper bound is 1.5× the lower bound.</li>
        <li>Medical history and actual premiums are not considered.</li></ul></div>
      <div class="disclaimer">These results are illustrative estimates for educational purposes only. Actual insurance requirements depend on individual circumstances, policy conditions and medical needs. This calculator does not provide a guaranteed insurance recommendation or quotation.</div>
      <div data-enquiry-slot="Health Insurance">${enquiryHTML("Health Insurance")}</div>`;
    bindSlots(f.parentElement);
  };

  /* Tool 2: Term life (discounted cash-flow) */
  CALCS.term = f => {
    const v = readForm(f);
    const age = num(v.age), retAge = num(v.retAge), monthly = num(v.monthly), income = num(v.income);
    const loans = num(v.loans), liab = num(v.liab), existing = num(v.existing), assets = num(v.assets);
    const errs = [];
    if (!(age >= 18 && age <= 75)) errs.push("Enter a current age between 18 and 75.");
    if (!(retAge > age && retAge <= 80)) errs.push("Retirement age must be greater than your current age and at most 80.");
    if (monthly < 0 || income < 0 || loans < 0 || liab < 0 || existing < 0 || assets < 0) errs.push("Amounts cannot be negative.");
    if (errs.length) return fail(f, errs);
    clearErr(f);

    const r = 0.07, g = 0.05;               // discount rate and expense growth (assumptions)
    const n = retAge - age;                 // years of family support needed
    const annual = monthly * 12;
    const q = (1 + g) / (1 + r);
    const pv = annual * (1 - Math.pow(q, n)) / (r - g); // growing annuity PV
    const gross = loans + liab + pv;
    const required = Math.max(0, gross - existing - assets);
    const additional = Math.max(0, required);
    const ratio = income ? Math.round((annual / income) * 100) : 0;
    const pct = x => (gross ? Math.max(0, (x / gross) * 100) : 0).toFixed(1);

    const bar = (label, amt, neg = false) => `
      <div class="bar-row"><span>${label}</span><span class="num">${neg ? "−" : ""}${money(amt)}</span>
      <div class="bar ${neg ? "neg" : ""}"><span style="width:${neg ? pct(amt) : pct(amt)}%"></span></div></div>`;

    f.parentElement.querySelector(".results").innerHTML = `
      <div class="card"><h3>Estimated life cover requirement</h3><div class="range">${money(required)}</div>
        <p class="small muted">Illustrative only. Calculated as shown below.</p></div>
      <div class="card"><h3>Existing life cover</h3><p>${money(existing)}</p></div>
      <div class="card"><h3>Illustrative additional protection requirement</h3><div class="range">${money(additional)}</div></div>
      <div class="card"><h3>Calculation breakdown</h3><div class="bars">
        ${bar("Outstanding home loan", loans)}
        ${bar("Other liabilities", liab)}
        ${bar("Present value of family expense support", pv)}
        ${bar("Less existing life cover", Math.min(existing, gross), true)}
        ${bar("Less other financial assets", Math.min(assets, Math.max(0, gross - existing)), true)}
      </div></div>
      <div class="card"><h3>Assumptions</h3><ul>
        <li>Support period: ${n} years (until retirement age ${retAge}).</li>
        <li>Year-1 family expenses = monthly expenses × 12 (${money(annual)}).</li>
        <li>Expenses grow at 5% a year; future amounts discounted at 7% a year.</li>
        <li>Annual income of ${money(income)} implies expenses are about ${ratio}% of income.</li>
        <li>Dependants (${num(v.dependants)}) are not separately modelled.</li></ul></div>
      <div class="disclaimer">This calculation is an educational estimate based on the information and assumptions entered. It is not a guaranteed insurance recommendation, underwriting decision or premium quotation.</div>
      <div data-enquiry-slot="Term Life Insurance">${enquiryHTML("Term Life Insurance")}</div>`;
    bindSlots(f.parentElement);
  };

  /* Tool 3: Family floater vs individual (conceptual, no premiums) */
  CALCS.floater = f => {
    const v = readForm(f);
    const members = num(v.members), cover = num(v.cover);
    const errs = [];
    if (!(members >= 1 && members <= 8)) errs.push("Members must be between 1 and 8.");
    if (cover < 0) errs.push("Cover cannot be negative.");
    if (errs.length) return fail(f, errs);
    clearErr(f);

    const perPerson = members ? cover / members : 0;
    f.parentElement.querySelector(".results").innerHTML = `
      <div class="card"><h3>Side-by-side comparison</h3>
      <table><thead><tr><th>Feature</th><th>Individual cover</th><th>Family floater</th></tr></thead><tbody>
        <tr><td>Coverage allocation</td><td>Separate</td><td>Shared</td></tr>
        <tr><td>Premium</td><td>Depends on each policy</td><td>Depends on family composition</td></tr>
        <tr><td>Claim impact</td><td>Individual sum insured</td><td>Shared sum insured can reduce</td></tr>
        <tr><td>Suitability</td><td>Depends on individual needs</td><td>Depends on family needs</td></tr>
      </tbody></table>
      <p class="small muted mt">Premiums are unavailable in this educational comparison because no insurer quotations are integrated.</p></div>
      <div class="card"><h3>For your household</h3>
        <p>With ${members} member(s) and ${money(cover)} desired cover, a floater would share ${money(cover)} across everyone. Individual policies would give each person a separate amount, about ${money(perPerson)} each if split evenly, which is for illustration only.</p></div>
      <div class="card"><h3>Advantages and limitations</h3>
        <p><strong>Individual:</strong> separate sums insured; one person's claims do not reduce another's cover. Often more administration and possibly higher total premiums.</p>
        <p><strong>Floater:</strong> one policy and simpler administration. A large claim by one member can reduce cover for others during the policy year.</p></div>
      <div class="card"><h3>Questions to discuss before choosing</h3><ul>
        <li>Which members are eligible under the policy terms?</li>
        <li>How are age and pre-existing conditions treated for each member?</li>
        <li>Is restoration of the sum insured available?</li>
        <li>How are premiums calculated as members age?</li></ul></div>
      <div data-enquiry-slot="Health Insurance">${enquiryHTML("Health Insurance")}</div>`;
    bindSlots(f.parentElement);
  };

  /* Tool 5: Policy review checklist */
  const CHECKS = {
    health: [
      "Is the sum insured understood?", "Are room-rent limits applicable?", "Are co-payment clauses applicable?",
      "Are disease-specific sub-limits applicable?", "What are the waiting periods?",
      "Are pre-existing conditions covered, subject to policy terms?", "Are important exclusions understood?",
      "Is the hospital network information current?", "Are restoration benefits applicable?", "Are renewal conditions understood?"
    ],
    term: [
      "Is the life cover amount understood?", "Is the policy term adequate for current responsibilities?",
      "Are nominees correctly recorded?", "Are premium payment terms understood?",
      "Are policy exclusions understood?", "Are disclosures accurate and complete?",
      "Is the policy active?", "Are contact details updated?"
    ]
  };
  const STATUS = ["Not Sure", "Reviewed", "Needs Attention"];
  const TAG = { "Reviewed": "reviewed", "Needs Attention": "attn", "Not Sure": "unsure" };

  function renderChecklist(form) {
    const type = form.querySelector('[name="type"]').value;
    form.querySelector(".checklist-items").innerHTML = CHECKS[type].map((q, i) => `
      <div class="item"><span>${q}</span>
        <select name="s${i}" aria-label="Status: ${q}">${STATUS.map(s => `<option>${s}</option>`).join("")}</select>
      </div>`).join("");
  }
  const policyForm = $('[data-calc="policy"]');
  policyForm.querySelector('[name="type"]').addEventListener("change", () => renderChecklist(policyForm));
  policyForm.addEventListener("reset", () => setTimeout(() => renderChecklist(policyForm), 0));
  renderChecklist(policyForm);

  CALCS.policy = f => {
    clearErr(f);
    const type = f.querySelector('[name="type"]').value;
    const groups = { "Reviewed": [], "Needs Attention": [], "Not Sure": [] };
    CHECKS[type].forEach((q, i) => groups[f.querySelector(`[name="s${i}"]`).value].push(q));
    const list = arr => arr.length ? `<ul>${arr.map(x => `<li>${x}</li>`).join("")}</ul>` : `<p class="muted small">None.</p>`;
    const insurer = f.querySelector('[name="insurer"]').value.trim();
    f.parentElement.querySelector(".results").innerHTML = `
      <div class="card"><h3>Review summary${insurer ? " – " + insurer : ""}</h3>
        <p><span class="tag reviewed">Reviewed</span></p>${list(groups["Reviewed"])}
        <p><span class="tag attn">Needs Attention</span></p>${list(groups["Needs Attention"])}
        <p><span class="tag unsure">Not Sure</span></p>${list(groups["Not Sure"])}</div>
      <div class="card"><h3>Documents to check</h3><p>Your policy schedule, policy wording, latest premium receipt and any nominee or disclosure records.</p></div>
      <div class="card"><h3>Suggested next steps</h3><p>Raise the "Needs Attention" and "Not Sure" items with your insurer or advisor. This summary does not judge whether your policy is adequate, and does not recommend replacement.</p></div>
      <div data-enquiry-slot="Policy Review">${enquiryHTML("Policy Review")}</div>`;
    bindSlots(f.parentElement);
  };

  function bindSlots(root) {
    $$("[data-enquiry-slot]", root).forEach(el => (el.innerHTML = enquiryHTML(el.dataset.enquirySlot)));
  }

  /* ---------- Shared form handling ---------- */
  document.addEventListener("submit", e => {
    const f = e.target;
    if (f.matches("[data-calc]")) {
      e.preventDefault();
      CALCS[f.dataset.calc](f);
      return;
    }
    if (f.matches("[data-enquiry]")) {
      e.preventDefault();
      const errs = validateEnquiry(f);
      const box = f.querySelector(".error");
      if (errs.length) { box.textContent = errs.join(" "); return; }
      // No backend is configured in this build. Do not pretend the enquiry was sent.
      f.outerHTML = `<div class="notice">Thank you. Enquiry submission is not yet connected to a backend in this build, so nothing has been sent. Please contact us at ${CONFIG.email || "the business email once configured"}.</div>`;
    }
  });

  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-reset]");
    if (!btn) return;
    const form = btn.closest("form");
    setTimeout(() => {
      form.parentElement.querySelector(".results").innerHTML = "";
      clearErr(form);
    }, 0);
  });

  route();
})();
