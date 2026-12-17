# WhatsApp replies | ردود واتساب

`/replies` is the page that will show replies to alerts from this site. In the review build it shows the connection state and an empty list, and it collects nothing.

## What the screen shows

- `Reply connection` with the tag `Not connected`.
- `Reply collection is off in this review environment. Messages for other sites and ordinary WhatsApp chats will never appear here.`
- `Recent replies` with `No replies to show.`
- It appears only after one site is connected; before that the page reads `Connect one Webflow site before opening replies.`

## Why collection is off

**English:** Whats360 documents an outgoing webhook for incoming messages, including the contact, message ID, text and device ID, and it supports custom authorization headers. It does not document a stable field that ties a reply to the specific alert this site sent. A device can carry chats that have nothing to do with a Webflow form, so reading a device inbox would show other conversations. Collection stays off until the reply can be matched to the alert that caused it, or a deliberate reply reference is verified with Whats360.

**العربية:** Whats360 بتوثّق webhook للرسائل الواردة فيه جهة الاتصال ومعرّف الرسالة والنص ومعرّف الجهاز، وبتدعم هيدر تفويض مخصص. بس مفيش حقل موثّق بيربط الرد بالتنبيه اللي الموقع بعته. الجهاز الواحد ممكن يكون فيه محادثات ملهاش علاقة بأي نموذج، فقراءة إنبوكس الجهاز معناها كشف محادثات تانية. الاستقبال بيفضل مقفول لحد ما نقدر نربط الرد بالتنبيه اللي سببه، أو لحد ما نتحقق من طريقة ربط صريحة مع Whats360.

## What the released page must do before it is turned on

1. One revocable secret per installation, checked on every inbound call.
2. Match the device, the verified prior alert and the form it came from.
3. Encrypted storage with a retention limit, and deduplication on the provider message ID.
4. Tests against forged, cross-site and replayed events.
5. One live test with a dedicated sender, authorized separately.

**العربية:** قبل التشغيل: سيكرت قابل للإلغاء لكل تركيب، ومطابقة الجهاز والتنبيه السابق والنموذج، وتخزين مشفّر بحد للاحتفاظ، ومنع التكرار بمعرّف رسالة المزوّد، واختبارات للأحداث المزوّرة والخاصة بموقع تاني والمكررة، واختبار حي واحد بمرسل مخصص بتفويض منفصل.

## Provider reference

https://github.com/whats360-api/whats360-webhooks
