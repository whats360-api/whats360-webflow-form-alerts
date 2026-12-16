# Test delivery and disconnect | اختبار الإرسال وفصل الاتصال

**English:** Only the authorized single-use staging form triggered a real test. The callback verifies the Webflow signature, site, form, and test marker. Sending is guarded by an atomic one-attempt budget. The test result distinguishes provider acceptance from a handset receipt. Never resubmit to resolve uncertain delivery. To end the test, remove its webhook and then revoke the site OAuth grant if it is no longer needed.

**العربية:** نموذج تجريبي واحد هو اللي شغّل إرسال حقيقي بعد الموافقة. الـwebhook بيتحقق من التوقيع والموقع والنموذج وعلامة الاختبار. الاختبار له محاولة واحدة بس. قبول مزود الإرسال مش دليل إن الرسالة وصلت للهاتف. لو النتيجة مش مؤكدة، ما تعيدش الإرسال. لو هتنهي الاختبار، امسح الـwebhook وبعدها الغِ ربط الموقع لو مش محتاجه.
