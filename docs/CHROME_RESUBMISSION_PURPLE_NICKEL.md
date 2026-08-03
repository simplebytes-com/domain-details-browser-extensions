# Chrome Web Store privacy resubmission

Prepared August 3, 2026 for Chrome item `ceoknmdcolcpjnadklohkhjgoghnafmm`.

Rejection reference: `Purple Nickel`

Routing ID: `FZSL`

## Decision

Rectify and resubmit rather than appeal. The live privacy policy already mentioned extension collection and processing, but it did not put collection, handling, storage, and sharing into complete, explicit sections. It also said that analytics were never shared with third parties even though PostHog is a contracted processor, and it did not disclose that marketplace service analytics store requested domains and result summaries.

No runtime or permission change is required for this rejection because the correction documents existing behavior. Submit a new Chrome 2.0.2 package so the rejected 2.0.1 revision is replaced by a distinct store revision. The updated public policy must be deployed before the new package is submitted.

## Pre-resubmission verification

1. Deploy the Core privacy-policy commit through the normal reviewed production release process.
2. Open `https://domaindetails.com/legal/privacy` in a signed-out browser.
3. Confirm the page shows `Last Updated: August 3, 2026`.
4. Confirm Section 8 is titled `Browser Extension: Collection, Handling, Storage, and Sharing`.
5. Confirm the section displays Chrome item ID `ceoknmdcolcpjnadklohkhjgoghnafmm`.
6. Confirm subsections 8.1 through 8.7 cover permissions, collection, handling/use, storage/retention, sharing, exclusions, and user controls.
7. In the Chrome Web Store Developer Dashboard, confirm the Privacy policy field is exactly `https://domaindetails.com/legal/privacy` and that the privacy questionnaire matches `PRIVACY.md`.
8. Upload the Chrome 2.0.2 package and submit it as a new revision. Do not use the Appeal button unless the dashboard requires an appeal; the substantive response is the corrected live policy.

## Reviewer note

Use this text in the reviewer notes or appeal form:

> We updated the public privacy policy at https://domaindetails.com/legal/privacy on August 3, 2026. Section 8 now identifies Chrome item ceoknmdcolcpjnadklohkhjgoghnafmm and explicitly explains the extension's user-initiated data collection, handling and purpose, local and server storage/retention, data recipients and processors, data exclusions, and user controls.
>
> The policy now discloses the complete flows for registration lookups through Cloudflare and public RDAP/WHOIS services, marketplace searches and their server-side service analytics records, and optional pseudonymous PostHog usage analytics. It also states that extension data is not sold or used for targeted advertising. No extension permissions or runtime behavior changed; this revision corrects and completes the privacy disclosure requested under violation reference Purple Nickel.

## Dashboard disclosure summary

- **Search terms / domains:** collected only after a user requests a registration or marketplace lookup; sent to first-party endpoints and the RDAP/WHOIS or marketplace providers needed to answer the request.
- **Website content:** limited marketplace metadata may be read locally after the user opens the popup; raw metadata, complete page URLs, titles, and contents are not transmitted.
- **User activity / technical analytics:** optional pseudonymous events are presented before collection, enabled by default on supported stores, and can be disabled before continuing or later.
- **Local storage:** up to 20 changed lookup summaries per domain, preferences, pseudonymous identifiers, a short-lived access token, and temporary context-menu state.
- **Server storage:** the registration Worker does not store lookup results; marketplace service analytics store the requested domain and result summary; PostHog stores the allowlisted usage events.
- **Sharing:** Cloudflare, public RDAP/WHOIS operators, supported marketplace providers, and PostHog receive only the data needed for their described role.
- **Not collected or used:** no complete browsing history, authentication information, financial information, personal communications, precise location, targeted advertising, sale of data, or credit use.
