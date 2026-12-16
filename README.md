# Whats360 Order Alerts

A Webflow Data Client that sends a WhatsApp alert when a configured Webflow form is submitted. Each installation uses its own Whats360 API token and linked device. This repository documents the isolated live review environment, not a Marketplace listing or a general release.

**دليل المستخدم الكامل (عربي، 18 صفحة، بسكرينات حقيقية لكل شاشة):** [Whats360-Order-Alerts-Webflow-AR.pdf](docs/pdf/Whats360-Order-Alerts-Webflow-AR.pdf) · [تحميل مباشر](https://raw.githubusercontent.com/whats360-api/whats360-webflow-form-alerts/main/docs/pdf/Whats360-Order-Alerts-Webflow-AR.pdf)

## Start here

1. [App manifest](manifest.json)
2. Screen guides: [connection](docs/screens/connection.md), [delivery settings](docs/screens/settings.md), [WhatsApp replies](docs/screens/replies.md), and [test delivery and disconnect](docs/screens/delivery-test.md), and [uninstall and retention](docs/screens/uninstall-and-retention.md). كل الشاشات بشرح عربي في [docs/screens/ar.md](docs/screens/ar.md).
3. User guide: [English](docs/in-app-guide.en.md) · [العربية](docs/in-app-guide.ar.md)
4. User guide PDF: [Arabic, 18 pages](docs/pdf/Whats360-Order-Alerts-Webflow-AR.pdf) with real screenshots of every screen, plus [its source](docs/pdf/Whats360-Order-Alerts-Webflow-guide-source.zip) (HTML and figures)
5. [Test implementation and evidence status](docs/form-delivery-status.md)
6. [Publish log](docs/publish-log.md)

## What is verified

- Webflow OAuth denial, approval for one site only, and revocation were tested. A later isolated install granted the site and form permissions needed for webhooks.
- One real staging-form submission reached the signed webhook, the dedicated Cloudflare Pages relay, and Whats360. The recipient confirmed that the message arrived on WhatsApp. The test budget is zero. No second send was made.
- The reviewer settings route saves a disabled draft and is not visible before reviewer sign-in. The provider's read-only device-list and device-status contracts were checked live. Settings encryption, site isolation, stale write protection, and input validation are covered by tests.
- Customer alerts are disabled in the review environment. Reply collection and Marketplace submission are blocked until the remaining authorization, privacy and live verification work is done.

The [English in-app guide](https://whats360-webflow-oauth.pages.dev/guide) and [Arabic in-app guide](https://whats360-webflow-oauth.pages.dev/guide?lang=ar) are linked directly from the running reviewer app.

## Deploy the review environment

Run `npm test` and `npm run build` with Node 22. Apply the numbered SQL migrations to a dedicated Cloudflare D1 database and bind it to the separate Pages project as `OAUTH_DB`. Set the placeholders in `.env.example` using encrypted environment secrets where applicable. The user-facing pages and API are served by the compiled advanced-mode Worker under `dist/`. Set the precise callback URL in the Webflow app settings. Keep customer settings and encrypted credentials scoped to one site, never to a workspace. This project neither uses nor changes the WordPress relay.

No credentials, production phone numbers, real installation IDs, or private account URLs belong in source exports. The app icon is sourced from this repository's `assets/` directory.

## الشاشات في سطور

| الشاشة | الوظيفة |
| --- | --- |
| كود المراجعة | شاشة الدخول لنسخة المراجعة. تكتب الكود اللي جالك من فريق Whats360. |
| الصفحة الرئيسية | بتوريك حالة الاتصال بموقع Webflow، وفيها زر `Connect Webflow`. |
| شاشة موافقة Webflow | Webflow بيسأل: تسيب التطبيق يقرأ النماذج والموقع، ويكتب إعدادات الموقع؟ |
| تأكيد الاتصال | بيقول إن الموقع اتوصل، وإيه اللي محتاج تعمله بعده. |
| إعدادات الإرسال | التوكن، رقم الواتساب، ورقم الجهاز، وقالب الرسالة. |
| الردود | ردود الواتساب على التنبيهات (مقفولة في نسخة المراجعة). |
| إيقاف التنبيهات وفصل الاتصال | إيقاف الإرسال، أو مسح التوكن، أو فصل الموقع من Webflow. |
| استكشاف الأخطاء | أعراض كل مشكلة والحل، وتأكيد إن الإرسال مقفول في المراجعة. |

التفاصيل الكاملة لكل شاشة بالعربي في [docs/screens/ar.md](docs/screens/ar.md)، وبالصور في دليل الـ PDF.
