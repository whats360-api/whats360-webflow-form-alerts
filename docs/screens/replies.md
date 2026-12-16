# WhatsApp replies

Open **WhatsApp replies** from Delivery settings. The review environment checks the current authenticated Webflow installation and rejects requests with no matching site. No messages or test fixtures appear in the inbox when collection is off.

## What is not live yet

The provider documents an outgoing webhook for incoming messages, including contact, message ID, text and device ID. It supports custom authorization headers. It does not document a stable field that ties a reply to the specific outbound message from a Webflow site. The app must not treat a shared device's incoming chats as this site's replies. Ingestion remains disabled until that contract or a deliberate reply reference is verified. No webhook is attached to the existing production device.

Before release, the receiver needs a unique revocable secret per installation, checks for device and the verified prior alert, encrypted storage with retention, deduplication, tests against fraudulent or cross-site events, and one independently authorized live test with a dedicated sender. Do not expose all conversations to implement this feature.

Provider reference: https://github.com/whats360-api/whats360-webhooks

**العربية:** صفحة الردود خاصة بالموقع المتصل، ومش بتعرض رسائل للعامة أو محادثات أجهزة تانية. استقبال الردود لسه مقفول في نسخة الاختبار لحد ما طريقة ربط كل رد بالتنبيه الصحيح تتأكد. ظهور الصفحة لا يعني إن الرسائل بتتخزن أو بتتعرض دلوقتي.
