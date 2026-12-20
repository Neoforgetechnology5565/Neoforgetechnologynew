# Google Ads setup, A to Z (neoforgetechnologies.com)

Do the steps in order. The campaign content (keywords, headlines, descriptions, sitelinks, negatives) is in `README.md` in this folder; this guide says **when and where** to enter it. Nothing here has been entered into your account by anyone: it needs your Google login, billing and approval. Google changes its menus often, so names may differ slightly. No results, leads or costs are promised.

## Part A. Before you open Google Ads (website side)
1. In Admin → Maintenance, run **"Run migrations now"** (publishes the extra FAQs).
2. Send one test enquiry through `/contact` and one through `/free-sample`. Confirm the email reaches you and the auto-reply goes out.
3. Open `/computer-vision-development`, `/cad-bim-development`, `/ai-development` on your phone. The two buttons ("Discuss Your Project", "Get a Free Sample Review") should be visible without scrolling.
4. Confirm the privacy policy and cookie notice are live (they are).
5. Optional but useful: set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in Vercel and verify the site in Google Search Console, then submit `https://www.neoforgetechnologies.com/sitemap.xml`.

## Part B. Create the account
1. Go to ads.google.com and sign in with the Google account you want to own the ads (use a business account, not a personal one you may lose).
2. When asked about a goal, choose to **skip the guided setup** ("Switch to Expert Mode" / "Create an account without a campaign"). Do not use "Smart campaign".
3. Set the country (billing), time zone and **currency**. These **cannot be changed later**. Choose USD if you will budget in dollars.
4. Add billing (card or bank). Nothing runs until payment is set up. Set a payments profile name that matches your business name.
5. Complete advertiser verification if Google asks (identity/business details). Do it early: it can delay ads.

## Part C. Conversion tracking (do this BEFORE the campaign)
1. Google Ads → **Goals → Conversions → New conversion action → Website**. Enter your site address and scan, then choose **Add a conversion action manually**.
2. Goal category **Submit lead form**; name "Website enquiry"; value: *don't use a value*; count: **One**; attribution: data-driven (or last click if offered only).
3. Choose **Use Google tag / install the tag yourself** and open **Tag details**. Copy:
   - Conversion ID `AW-XXXXXXXXXX`
   - Conversion label (letters and digits)
4. In Vercel → your project → Settings → Environment Variables add `NEXT_PUBLIC_GADS_ID` and `NEXT_PUBLIC_GADS_LEAD_LABEL` (optionally `NEXT_PUBLIC_GA_ID` for GA4). Redeploy.
5. Test on the live site: accept the statistics notice, submit a test enquiry. In Google Ads the status moves from "Unverified/No recent conversions" to "Recording conversions" (can take up to about a day). Use the Google **Tag Assistant** extension to see it immediately.
6. In Goals → Summary make sure only **Website enquiry** is a *primary* conversion. WhatsApp/email/phone clicks (if you add them later) should be secondary.
7. Remember: visitors who decline the cookie notice are not counted. Your admin inbox is the true count.

## Part D. Link analytics (optional, recommended)
Create a GA4 property, put its `G-…` ID in `NEXT_PUBLIC_GA_ID`, then in Google Ads → Admin → Linked accounts link GA4. Link Search Console the same way. This shows which search terms and pages lead to enquiries.

## Part E. Research the real cost (30 minutes)
Tools → **Keyword Planner → Get search volume and forecasts**. Paste the phrase-match keywords for each campaign, set US + UK, and read the suggested bids. This decides which campaign goes first. If bids are around $8–15, a $10/day budget buys roughly one click a day; that is normal for this market and is why `README.md` recommends starting with **one** campaign.

## Part F. Build Campaign 1 (Computer Vision, recommended first)
1. **Campaigns → New campaign**. Objective: **Leads**. Type: **Search**. Do not select a conversion goal other than "Website enquiry".
2. Name: `NeoForge | Search | Computer Vision`.
3. Settings (see the table in `README.md` section 2):
   - Networks: **uncheck Search Partners and Display**.
   - Locations: United States and United Kingdom; target option **Presence** (people in or regularly in your locations).
   - Language: English.
   - Bidding: **Maximize clicks** with a **maximum CPC limit** (set it from Keyword Planner, e.g. a little above the typical top-of-page low range). Switch to Maximize conversions only after about 15–30 recorded enquiries.
   - Budget: about $10/day for Stage 1 (average; Google may spend up to 2x on a day but not over the month).
   - Turn **off** automatically created assets and broad-match expansion ("Keywords: Dynamic search / AI Max / broad") for now.
4. **Ad group 1** "Computer vision development": add the phrase-match keywords in quotes `"…"` and exact-match in brackets `[…]` from `README.md`. Ad group 2 "CCTV analytics and ANPR": same.
5. **Responsive Search Ad**: Final URL `https://www.neoforgetechnologies.com/computer-vision-development`. Paste all 15 headlines and 4 descriptions from `README.md`. Do not pin unless needed. Check "Ad strength" (aim for Good/Excellent; Average still works).
6. **Assets**: add the 4 sitelinks (text, two description lines, URL), the callouts and the structured snippet from `README.md`.
7. **Negative keywords**: Tools → Shared library → Negative keyword lists → create "NeoForge negatives" with every term in `README.md` and apply it to the campaign.
8. Final URL suffix / tracking: optional `utm_source=google&utm_medium=cpc&utm_campaign={campaignid}` at campaign level.
9. Review, then publish. Policy review usually takes up to one business day.

## Part G. Launch checklist
- [ ] Billing active, advertiser verification done
- [ ] Conversion "Website enquiry" status = Recording
- [ ] Search Partners and Display off; presence-only locations
- [ ] Negative list applied
- [ ] RSA approved (not "Disapproved/Limited")
- [ ] Test enquiries from the live site arrive by email
- [ ] Final URLs open fast on mobile with the buttons in view

## Part H. First 30 days routine
- **Days 1–3:** check Policy status and that ads show (Campaigns → Overview). "Low search volume" or no impressions: raise the CPC cap or loosen to the next-best phrase keyword.
- **Weekly:** Keywords → **Search terms**. Add irrelevant queries as negatives; promote good ones to exact match. Check clicks vs enquiries; compare US vs UK in Locations.
- **After 2–4 weeks:** if cost per click is sensible and enquiries exist, move $90 to Campaign 2 (CAD/BIM) as in `README.md` Stage 2. Add Campaign 3 (AI Development) only after that.
- **After 15–30 conversions:** consider Maximize conversions, then a target CPA.
- Do not change budgets or bids more than about 20% at a time, and not more often than every few days.

## Part I. What to measure
Cost per click, click-through rate, enquiries (conversions), **cost per enquiry**, and, most important, how many enquiries become paid projects (track this yourself in the admin inbox). One project from a small budget can pay for months of ads; zero enquiries in the first 4–6 weeks means fix the page, offer or keywords before adding money.

## Part J. Common problems
- **Ad disapproved:** open the policy details. Typical causes: claims the page does not support, misleading "free" wording (the free-sample offer is on the page, so keep it matching), or an unverified advertiser. Edit and resubmit.
- **No impressions:** CPC cap too low, budget too low for the keyword's price, billing not set, or keywords too narrow.
- **Clicks but no enquiries:** check the page on mobile, the form works, conversion tracking is recording, and the search terms are buyers (not students/job seekers).
- **Conversion not recording:** IDs wrong or not redeployed, cookie notice not accepted in your test, or an ad blocker in your browser.

## Part K. Rules to keep
- Never claim awards, rankings, client names or results you cannot prove. The test in `src/lib/ads-plan.test.ts` blocks "best/leading/guaranteed/certified" wording.
- Keep ads, landing page and offer consistent.
- Keep the budget you can afford to lose while learning; the first two months are for data.
