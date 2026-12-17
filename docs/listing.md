# Marketplace listing copy

Prepared for the Webflow Marketplace listing of **Whats360 Order Alerts**. The app was submitted on 17 December 2026 and is in review (reference `9652cb49-4f18-4689-8f9f-839292805a84`), so none of this has been applied to the live listing. Applying it means publishing a new bundle for review, which the owner has not authorized while the current submission is open.

Publisher account: `info@whats360.live`. Publisher plugin number: 21.

## Short description

> Send a WhatsApp alert to your team when a Webflow form is submitted.

## Long description

> Whats360 Order Alerts connects one Webflow site to your own Whats360 account. When a form on that site is submitted, the app sends a WhatsApp message to the number you choose, from the Whats360 device you choose, using your own API token.
>
> Setup takes three steps. Connect the site and approve three permissions: read forms, read the site, and edit site settings so the app can register the form webhook. Open Delivery settings and save your Whats360 API token, your device ID, the destination number and a short message template. Turn alerts on when the sender is verified.
>
> The app does not use a shared sender and has no token fallback. Your token is checked with Whats360 before it is stored encrypted, and it is never shown again. The message template can include the form name; form answers are not sent. You can turn alerts off, remove the saved token, or disconnect the site at any time. When a site is disconnected or uninstalled in Webflow, the app deletes that site's settings, webhook pointer and audit rows.
>
> The app speaks English and Arabic, and the setup guide is available inside the app in both languages.

## Features

- One Webflow site per installation. No workspace-wide access.
- Your own Whats360 API token and device. No shared sender, no fallback credential.
- Sender check before saving: the device must belong to your account and be connected.
- Token stored encrypted and never filled back into the form.
- Message template with `{{form_name}}`. Form answers stay out of the message.
- Alerts can be turned off without deleting your settings.
- Removing the saved token or disconnecting the site stops delivery immediately.
- Data cleanup on disconnect and uninstall, with a seven-day audit window.
- Setup guide inside the app, in English and Arabic.

## Categories

Marketing, Forms and Surveys.

## Images

| Slot | File in this repository | Raw URL | Notes |
| --- | --- | --- | --- |
| Listing image | `assets/listing-settings.png` | https://raw.githubusercontent.com/whats360-api/whats360-webflow-form-alerts/main/assets/listing-settings.png | Real screenshot of the Delivery settings screen, 896 x 1015, empty fields, no data. Alt text: "Whats360 Order Alerts delivery settings: API token, device ID, destination number and message template." |
| Listing image 2 | `assets/listing-guide.png` | https://raw.githubusercontent.com/whats360-api/whats360-webflow-form-alerts/main/assets/listing-guide.png | Real screenshot of the in-app setup guide, 896 x 893. Alt text: "The in-app setup guide in Whats360 Order Alerts." |
| Icon | `assets/marketplace-icon.png` | https://raw.githubusercontent.com/whats360-api/whats360-webflow-form-alerts/main/assets/marketplace-icon.png | 900 x 900 PNG, taken from this repository, not from the website. Source vector: `assets/marketplace-icon.svg`. |

The two screenshots are captured from the running app and committed here so the listing does not depend on a copy hosted somewhere else. Both are portrait or square; if the marketplace requires a fixed landscape size, export the final card from these files rather than from a new screenshot, so the listing keeps showing the real UI.

## Links for the listing form

| Field | Value |
| --- | --- |
| Install page | https://affiegy.com/whats360-plugins/webflow-app/ |
| Documentation | https://affiegy.com/whats360-plugins/webflow-guide/ |
| Privacy policy | https://whats360.live/privacy |
| Terms | https://affiegy.com/whats360-plugins/policies/ |
| Support | https://whats360.live/user/tickets |
| Test site | https://whats360-webflow-oauth-test.webflow.io/ |

## Reviewer notes

- The app is a review build: every page opens with the review access code that was supplied with the submission.
- Alerts are off. Saving settings never sends a message.
- The single live delivery was made once and confirmed on the receiving handset. The budget is spent, so the test cannot be repeated.
- Reply collection is disabled in this build.

## Current limits, stated plainly

- One site per installation.
- The message carries the form name, not the form answers.
- Replies are not collected yet.
