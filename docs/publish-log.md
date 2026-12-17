# Publish log

## 2026-12-16 | Webflow Data Client and Cloudflare Pages | 0.1.0-review

- Publisher/account: Whats360. GitHub owner: `whats360-api`.
- Live reviewer app: https://whats360-webflow-oauth.pages.dev/ (superseded on 17 December 2026 by https://whats360-form-alerts.pages.dev/)
- Staging form: https://whats360-webflow-oauth-test.webflow.io/
- In-app documentation: `/guide` and `/guide?lang=ar` on the reviewer app.
- Repository: https://github.com/whats360-api/whats360-webflow-form-alerts
- Listing and review receipt: not submitted on this date; no listing or receipt existed.
- Verified: a single signed staging form webhook reached Whats360 and was confirmed on the receiving handset. The sole test attempt is spent. Customer settings were visually checked and saved in the reviewer app, without sending. The private replies screen is deployed; collection is disabled.
- Secret locations only: encrypted Pages environment variables contain the Webflow client secret, token encryption key and reviewer key. D1 holds encrypted installation and customer settings. Only the isolated test environment has a separate test token. No secret values or production identifiers are included here.

### Removal and retention update

- Pages release v15 detects a revoked Webflow installation on the next protected connection/settings check and removes the site's live app records. A dashboard uninstall on the isolated test site was verified against the app screen and the D1 counts. No OAuth grant or customer settings remain on the test site after that test.
- Registration is disabled unless explicitly armed. No repeat message was sent. Seven-day audit cutoff and guarded site cleanup pass automated tests. Scheduled Worker code is included separately; do not assume automatic cleanup on an unattended account until its Cloudflare trigger has been verified.

## 2026-12-17 | Webflow Marketplace submission | 0.1.0-review

- Date: 17 December 2026.
- Platform: Webflow Marketplace, Webflow Apps. App type: Data Client.
- Account: `info@whats360.live`. Publisher plugin number: 21.
- Version: `0.1.0-review`, the same build the review form was submitted with.
- Status: In Review. Submitted 17 December 2026 at 12:23 AM Cairo time. Review reference `9652cb49-4f18-4689-8f9f-839292805a84`. Window: 10 to 15 business days, with the decision and reviewer notes arriving by email on the same thread.

### Links

| What | Link |
| --- | --- |
| App (live reviewer build) | https://whats360-form-alerts.pages.dev/ |
| Repository | https://github.com/whats360-api/whats360-webflow-form-alerts |
| Manifest | https://github.com/whats360-api/whats360-webflow-form-alerts/blob/main/manifest.json |
| In-app guide, English | https://whats360-form-alerts.pages.dev/guide |
| In-app guide, Arabic | https://whats360-form-alerts.pages.dev/guide?lang=ar |
| Screen guide, English | https://github.com/whats360-api/whats360-webflow-form-alerts/tree/main/docs/screens |
| Screen guide, Arabic | https://github.com/whats360-api/whats360-webflow-form-alerts/blob/main/docs/screens/ar.md |
| User guide PDF (Arabic, 18 pages) | https://github.com/whats360-api/whats360-webflow-form-alerts/blob/main/docs/pdf/Whats360-Order-Alerts-Webflow-AR.pdf |
| PDF source | https://github.com/whats360-api/whats360-webflow-form-alerts/blob/main/docs/pdf/Whats360-Order-Alerts-Webflow-guide-source.zip |
| Listing copy | https://github.com/whats360-api/whats360-webflow-form-alerts/blob/main/docs/listing.md |
| Entity export | https://github.com/whats360-api/whats360-webflow-form-alerts/blob/main/docs/app-entity.json |
| Icon | https://github.com/whats360-api/whats360-webflow-form-alerts/blob/main/assets/marketplace-icon.png |
| Install page | https://affiegy.com/whats360-plugins/webflow-app/ |
| Documentation page | https://affiegy.com/whats360-plugins/webflow-guide/ |
| Privacy policy | https://whats360.live/privacy |
| Terms | https://affiegy.com/whats360-plugins/policies/ |
| Support | https://whats360.live/user/tickets |
| Test site | https://whats360-webflow-oauth-test.webflow.io/ |

### Secrets index (paths only, never values)

| Secret | Where it lives |
| --- | --- |
| `WEBFLOW_CLIENT_SECRET` | Cloudflare Pages project `whats360-form-alerts`, encrypted environment variable |
| `TOKEN_KEY` | Same Pages project, encrypted environment variable |
| `REVIEW_ACCESS_KEY` | Same Pages project, encrypted environment variable; the code itself is only in the Vault entry named `Whats360 Webflow reviewer test access` |
| `WHATS360_TEST_TOKEN` | Isolated test environment only, encrypted environment variable |
| Installation and customer settings (encrypted) | Cloudflare D1 database bound as `OAUTH_DB`, tables `installations` and `customer_settings` |
| D1 token encryption key | Vault entry `Whats360 Webflow D1 token encryption key` |
| Webflow app credentials | Vault entry `Webflow app — Whats360 Order Alerts` |
| Whats360 API token used in tests | Vault entry `Whats360 API token (whats360user)` |
| GitHub write access | Vault entry `GitHub whats360-api token (Contents read+write)` |

No secret value, review code, personal phone number or real installation identifier appears in this log or in any file in this repository.

### Notes

- Alerts are off in the review build. Saving settings never sends a message.
- The single live delivery was made once and confirmed on the receiving handset. The budget is spent and must not be re-armed.
- Reply collection is disabled in this build.
- Nothing in the submitted listing was changed after submission. This log records the submission, it does not modify it.
