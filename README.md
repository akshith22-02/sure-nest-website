# SureNest – Website

Static HTML, CSS and vanilla JavaScript site for SureNest, an India-focused insurance distribution brand.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy to Vercel

1. Push this folder to a Git repository, or use `vercel` CLI from this folder.
2. Import the project in Vercel. Framework preset: **Other**. No build command, output directory `.`.
3. Add your custom domain in Vercel project settings.

## What is included

- Responsive navy-and-gold homepage, Health Insurance, Term Life, About, Contact and Learn views.
- Five tools: Health Coverage (illustrative), Term Insurance (discounted cash-flow), Family Floater vs Individual (conceptual, no premiums), Claim Assistance, Policy Review.
- Enquiry form with validation and consent checkbox.

## Placeholders to complete before launch

- `js/config.js`: business email, phone, WhatsApp, office address, hours.
- Footer legal area: privacy policy, terms, disclaimer, grievance redressal, regulatory disclosures.
- About page: founder details (only once confirmed; no biographies are invented).
- IRDAI registration details: add only after verification. Do not add a number that has not been issued.

## Important: not yet production-ready

- **Enquiry backend is not connected.** Forms validate, then show a notice that nothing was sent. Connect Supabase, an email service, a CRM or WhatsApp Business via a server-side endpoint with validation, rate limiting, spam protection and consent records before collecting real enquiries. Never store sensitive data in `localStorage`.
- Calculator models are illustrative. The health baseline, age uplifts, discount rate (7%) and expense growth (5%) are assumptions that should be reviewed with an actuary or advisor before publication.
- Legal review is required for all disclaimers, the privacy notice and the claims guidance.
- Analytics (privacy-conscious), Search Console and error monitoring are not yet added.
- The site is a single page with hash routing. For stronger SEO on each product page, split views into separate HTML files (the structure in the specification).

## Structure

```
index.html        All views (hash-routed)
css/styles.css    Brand styles and responsive layout
js/config.js      Central contact and company configuration
js/app.js         Router, calculators, checklist, enquiry validation
vercel.json       Clean URLs and security headers
```
