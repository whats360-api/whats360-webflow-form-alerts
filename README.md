# Whats360 Order Alerts

A Webflow Data Client that sends a WhatsApp alert when a configured Webflow form is submitted. Each installation uses its own Whats360 API token and linked device.

**Status:** submitted to the Webflow Marketplace on 17 December 2026 and in review. Reference `9652cb49-4f18-4689-8f9f-839292805a84`. No public listing page exists until Webflow approves the app. The live app is the review build, so its pages open with a review access code.

## Start here

1. [App manifest](manifest.json) - the entity in one file: status, review reference, routes, permissions, docs.
2. Screen guides, English: [connection and access](docs/screens/connection.md), [delivery settings](docs/screens/settings.md), [WhatsApp replies](docs/screens/replies.md), [test delivery](docs/screens/delivery-test.md), [uninstall and retention](docs/screens/uninstall-and-retention.md).
3. Screen guide, Arabic: [docs/screens/ar.md](docs/screens/ar.md) - كل الشاشات بشرح عربي.
4. In-app guide: [English](docs/in-app-guide.en.md) · [العربية](docs/in-app-guide.ar.md). The same text is what the running app serves at `/guide` and `/guide?lang=ar`.
5. User guide PDF: [Arabic, 18 pages](docs/pdf/Whats360-Order-Alerts-Webflow-AR.pdf) with real screenshots of every screen, plus [its source](docs/pdf/Whats360-Order-Alerts-Webflow-guide-source.zip).
6. [Marketplace listing copy](docs/listing.md) - description, features, image and icon, ready to paste.
7. [Entity export](docs/app-entity.json) - the app as data: screens, actions, fields, permissions, retention. No keys, tokens, phone numbers or account identifiers.
8. [Test implementation and evidence status](docs/form-delivery-status.md).
9. [Publish log](docs/publish-log.md).

Links: app https://whats360-form-alerts.pages.dev/ · install page https://affiegy.com/whats360-plugins/webflow-app/ · docs page https://affiegy.com/whats360-plugins/webflow-guide/ · privacy https://whats360.live/privacy · terms https://affiegy.com/whats360-plugins/policies/ · support https://whats360.live/user/tickets

## What is verified

- Webflow OAuth denial, approval for one site only, and revocation were tested. A later isolated install granted the site and form permissions needed for webhooks.
- One real staging-form submission reached the signed webhook, the dedicated Cloudflare Pages relay, and Whats360. The recipient confirmed that the message arrived on WhatsApp. The test budget is zero. No second send was made.
- The reviewer settings route saves a disabled draft and is not visible before reviewer sign-in. The provider's read-only device-list and device-status contracts were checked live. Settings encryption, site isolation, stale write protection, and input validation are covered by tests.
- Customer alerts are disabled in the review environment. Reply collection is disabled until a reply can be tied to the alert that caused it.

## Deploy the review environment

Run `npm test` and `npm run build` with Node 22. Apply the numbered SQL migrations to a dedicated Cloudflare D1 database and bind it to the Pages project as `OAUTH_DB`. Set the placeholders in `.env.example` using encrypted environment secrets where applicable. The user-facing pages and API are served by the compiled advanced-mode Worker under `dist/`. Set the precise callback URL in the Webflow app settings. Keep customer settings and encrypted credentials scoped to one site, never to a workspace. This project neither uses nor changes the WordPress relay.

No credentials, production phone numbers, real installation IDs, or private account URLs belong in source exports. The app icon is sourced from this repository's `assets/` directory.

## الشاشات في سطور

| الشاشة | الوظيفة |
| --- | --- |
| كود المراجعة | شاشة الدخول لنسخة المراجعة. تكتب الكود اللي جالك من فريق Whats360، والجلسة 15 دقيقة. |
| الصفحة الرئيسية | بتوريك لينك `Connect Webflow` وحالة الاتصال. |
| شاشة موافقة Webflow | Webflow بيسأل: تسيب التطبيق يقرأ النماذج والموقع، ويكتب إعدادات الموقع؟ على موقع واحد بس. |
| تأكيد الاتصال | بيقول إن الموقع اتوصل، أو إن مفيش اتصال شغّال. |
| إعدادات الإرسال | التوكن، معرّف الجهاز، رقم المستلم، وقالب الرسالة. |
| الردود | ردود الواتساب على التنبيهات (مقفولة في نسخة المراجعة). |
| اختبار الإرسال | تسجيل الـwebhook التجريبي، ومحاولة إرسال واحدة، وشيل الـwebhook بعدها. |
| إيقاف التنبيهات وفصل الاتصال | إيقاف الإرسال، أو مسح التوكن، أو فصل الموقع من Webflow. |

التفاصيل الكاملة لكل شاشة بالعربي في [docs/screens/ar.md](docs/screens/ar.md)، وبالصور في دليل الـ PDF.
