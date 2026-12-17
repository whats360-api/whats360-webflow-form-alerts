# Delivery settings | إعدادات الإرسال

`/settings` holds everything the app needs to send one WhatsApp alert. It appears only after one Webflow site is connected; before that the page reads `Connect one Webflow site before editing settings.`

## What the screen shows

- `Delivery status` with one tag: `Sender verified and connected`, `Sender verified, device disconnected` or `Not connected`, plus the time of the last check.
- The review notice: `Live alerts are off in this review environment. Saving does not send a message.`
- `Saved preference: Enabled` or `Disabled`.
- The form `WhatsApp alert`.

## Fields and their rules

| Field | Rule | Notes |
| --- | --- | --- |
| `Whats360 API token` | 64 hexadecimal characters | Your own token from the Whats360 Developers page. It is checked with Whats360 before it is stored encrypted. A saved token is never filled back into the form; leave the field blank to keep it. |
| `Device or sender ID` | Up to 100 characters, letters, digits, `.`, `_`, `-` | Copy the device ID from your Whats360 account. A phone number is not a device ID. |
| `Destination WhatsApp number` | International format, `+` then 8 to 15 digits, for example `+12025550123` | The number that receives the alert. Spaces and dashes are rejected. |
| `Message template` | Up to 700 characters | `{{form_name}}` inserts the form name. Form answers are never included. No other placeholder is accepted. |
| `Enable alerts when a verified sender is available` | Checkbox | Off in the review environment. Saving with it off keeps the settings and sends nothing. |

## Actions

| Action | What it does | What is saved |
| --- | --- | --- |
| `Save settings` | Validates the fields, then asks Whats360 whether the token is valid and the device belongs to that account and is connected | One encrypted settings row for the connected site only, with a revision number |
| `Remove saved token` | Clears the stored Whats360 token | The settings row without a token; alerts cannot run until a new token is saved |
| Leaving the token field blank | Keeps the stored token | Nothing changes for the token |

**English:** A save that fails validation writes nothing, and the page says why. A save whose device check fails writes nothing either. The site is the only owner of these settings: a second site never sees them, and an old page cannot overwrite a newer save because the revision number must match.

**العربية:** أي حفظ بيفشل في التحقق مش بيكتب أي حاجة، والصفحة بتقول السبب. ولو فحص الجهاز فشل، مفيش حاجة بتتحفظ. الإعدادات مربوطة بالموقع ده بس: موقع تاني مش بيشوفها، وصفحة قديمة مش بتقدر تكتب فوق حفظ أحدث لأن رقم المراجعة لازم يطابق.

## If something goes wrong

| What you see | Why | What to do |
| --- | --- | --- |
| The token field is rejected | Not 64 hexadecimal characters, or a space came with the paste | Copy the token again from Whats360 with no spaces |
| The number is rejected | Not international format | Start with `+` and the country code, no spaces or dashes |
| `Settings session expired.` | The page was open too long | Open `Delivery settings` again and resubmit |
| The device check fails | The token is invalid, or the device is not in that account or not connected | Check the device on the Whats360 Devices page, then save again |
