# Uninstall and audit retention | إلغاء التثبيت والاحتفاظ بالسجل

This page describes what the app deletes when a site leaves, and what it keeps and for how long.

## What deletes a site's data

| Trigger | What happens |
| --- | --- |
| Dashboard uninstall in Webflow | The next protected page checks the grant, sees Webflow's confirmed unauthorized status, and deletes the site's rows |
| `Disconnect test site` in the app | Revokes the grant, then clears the same rows |
| A revoked or expired token at Webflow | Treated the same way as an uninstall, once Webflow confirms it |

**English:** Deletion covers the installation grant, customer settings, relay settings, the webhook pointer, the test budget and the audit rows for that site. A dashboard uninstall was tested: reopening the app detected the revocation and all six counts read zero for that site. A network failure, a rate limit or an ambiguous provider answer does not trigger deletion, because the app only acts on a confirmed status.

**العربية:** الحذف بيشمل صلاحية التركيب، وإعدادات العميل، وإعدادات الإرسال، ومؤشر الـwebhook، وميزانية الاختبار، وسجل المحاولات للموقع ده. إلغاء التثبيت من لوحة Webflow اتجرب: فتح التطبيق بعدها كشف الإلغاء، والعدادات الستة كانت صفر للموقع. فشل الشبكة أو تجاوز حد الطلبات أو رد غير واضح مش بيعمل حذف، لأن التطبيق بيتصرف على حالة مؤكدة بس.

## What the audit keeps

- Event digest, status, reason, attempt count and timestamps.
- Not the recipient number, not the message text and not the form answers.
- The cutoff is seven days; older rows are pruned.
- An inbound webhook timestamp must be within five minutes of the event to be accepted.

**العربية:** السجل فيه بصمة الحدث والحالة والسبب وعدد المحاولات والتوقيت. مش فيه رقم المستلم ولا نص الرسالة ولا إجابات النموذج. المدة سبعة أيام وبعدها بيتمسح. وتوقيت الـwebhook الوارد لازم يكون خلال خمس دقايق من الحدث وإلا بيترفض.

## Known limit

**English:** The scheduled pruning runs in a separate Worker from the Pages project. It must be deployed and verified before automatic deletion can be promised for a site nobody opens. Until then, deletion happens on the next protected page visit.

**العربية:** المسح المجدول بيشتغل في Worker منفصل عن مشروع Pages. لازم يتنشر ويتأكد قبل ما نضمن الحذف التلقائي لموقع محدش بيفتحه. لحد ساعتها، الحذف بيحصل عند أول زيارة لصفحة محمية.
