# Publish log

## 2026-12-16 | Webflow Data Client and Cloudflare Pages | 0.1.0-review

- Publisher/account: Whats360. GitHub owner: `whats360-api`.
- Live reviewer app: https://whats360-webflow-oauth.pages.dev/
- Staging form: https://whats360-webflow-oauth-test.webflow.io/
- In-app documentation: https://whats360-webflow-oauth.pages.dev/guide and https://whats360-webflow-oauth.pages.dev/guide?lang=ar
- Private repository: https://github.com/whats360-api/whats360-webflow-form-alerts
- Listing and review receipt: not submitted; no listing or receipt exists.
- Verified: a single signed staging form webhook reached Whats360 and was confirmed on the receiving handset. The sole test attempt is spent. Customer settings were visually checked and saved in the reviewer app, without sending. The private replies screen is deployed; collection is disabled.
- Secret locations only: encrypted Pages environment variables contain the Webflow client secret, token encryption key and reviewer key. D1 holds encrypted installation and customer settings. Only the isolated test environment has a separate test token. No secret values or production identifiers are included here.
