# Test delivery and disconnect | اختبار الإرسال وفصل الاتصال

`/form-delivery` is the reviewer screen for the one live delivery that proves the pipeline. It is not the screen a customer uses to send alerts.

## What the screen shows

- `Webflow form delivery test` with the state of the test webhook and the remaining attempt budget.
- The instructions for the staging form: use the given test name and `webflow-test@example.com`.
- The result of the last attempt, if there was one.

## Actions

| Action | What it does | What is saved |
| --- | --- | --- |
| `Register form and arm one approved send` | Confirms the site has exactly one form, registers the signed webhook with the form filter, and arms a single attempt | The webhook pointer and a budget of one attempt |
| Submitting the staging form | Webflow calls the webhook, the app verifies the signature, site, form and test marker, then spends the attempt | One audit row with the provider result |
| `Disable test and remove webhook` | Removes the registered test webhook and zeroes the budget | The audit row stays until the retention cutoff |

**English:** The attempt is spent atomically before the provider call, so a timeout, a redirect or an ambiguous answer never causes a second message. The result separates two things: Whats360 accepting the request, and the message arriving on the handset. Only the second is delivery. The one live attempt was made and confirmed on the receiving handset, and the budget is now zero. Do not resubmit to find out whether an uncertain attempt landed.

**العربية:** المحاولة بتتخصم قبل نداء المزوّد، فمفيش رسالة تانية بتتبعت بسبب timeout أو تحويل أو رد غير واضح. النتيجة بتفرّق بين حاجتين: إن Whats360 قبل الطلب، وإن الرسالة وصلت على التليفون. التانية بس هي التسليم. المحاولة الحية الوحيدة اتعملت واتأكد وصولها على التليفون، والميزانية بقت صفر. لو النتيجة مش مؤكدة، ما تعيدش الإرسال عشان تعرف.

## If something goes wrong

| What you see | Why | What to do |
| --- | --- | --- |
| `The single-use test is already set up.` | The attempt was armed before | Open `View test status` instead of arming again |
| `The test site must contain exactly one form before setup.` | The staging site has zero or several forms | Fix the staging site, then reload this page |
| `No registered test webhook.` | Nothing is registered for this site | Arm the test once, if the budget allows |
| `Test sending is disabled. Could not confirm webhook removal.` | The webhook delete call did not confirm | Check the webhook list in Webflow before retrying |
