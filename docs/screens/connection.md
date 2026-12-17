# Connection and access | الاتصال والصلاحيات

The review build opens on a single code screen, then one Webflow site can be connected. Every other page needs that connection.

## The review code screen (`/`)

**English:** One field, `Review access code`, and a `Continue` button. The code comes from the Whats360 team and is not in this repository or in the guide. A correct code sets a signed session cookie that lasts 15 minutes; after that the same screen returns. No account, no password and no personal data are collected here.

**العربية:** شاشة فيها خانة واحدة «كود المراجعة» وزر `Continue`. الكود بيجي من فريق Whats360، ومش موجود في المستودع ولا في الدليل. الكود الصح بيعمل جلسة موقّعة مدتها 15 دقيقة، وبعدها الشاشة بترجع تطلب الكود. مفيش حساب ولا باسورد ولا بيانات شخصية بتتسجل هنا.

## The home screen (`/` after sign-in)

**English:** Shows the one link that matters, `Connect Webflow`, plus `Connection status` and `Setup guide`. Nothing is saved on this screen.

**العربية:** بتعرض اللينك المهم `Connect Webflow`، ومعاه `Connection status` و`Setup guide`. الشاشة دي مش بتحفظ أي حاجة.

## Actions

| Action | What it does | What is saved |
| --- | --- | --- |
| `Connect Webflow` (`/oauth/install`) | Opens Webflow's consent screen for one site | Nothing until Webflow returns the callback |
| Approve on Webflow | Grants `forms:read`, `sites:read`, `sites:write` for that one site | The installation row and the site grant |
| Cancel on Webflow | Returns without a grant | Nothing |
| `Connection status` (`/connected`) | Shows the connected site, or that no connection is active | Nothing |
| `Disconnect test site` (`/disconnect`) | Revokes the grant and clears this site's rows | Deletes the grant, settings, webhook pointer, test budget and audit rows for that site |

**English:** The consent screen must cover exactly one site. A workspace-wide grant, or a grant for a second site, is rejected by the callback and nothing is stored. Write access to site data is what lets the app register and remove the form webhook. It is not used to change your site's design or content.

**العربية:** الموافقة لازم تكون على موقع واحد بالظبط. أي صلاحية على مساحة العمل كلها أو على موقع تاني بترفض في الـcallback ومفيش حاجة بتتخزن. صلاحية الكتابة على بيانات الموقع هي اللي بتسمح للتطبيق يسجّل ويشيل الـwebhook، ومش بتتستخدم في تغيير تصميم موقعك أو محتواه.

## If something goes wrong

| What you see | Why | What to do |
| --- | --- | --- |
| The code screen keeps coming back | The 15 minute session ended | Enter the code again |
| `Sign in to connect a site.` | The install link was opened without the review session | Open the app root, enter the code, then connect |
| `Webflow connection is temporarily unavailable.` | The callback could not complete with Webflow | Try once more, then report it to Whats360 |
| No site listed on `Connection status` | No grant is stored, or Webflow already revoked it | Connect again from the home screen |
