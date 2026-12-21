# Requests go to Tony (setup, about 10 minutes, free)

Every worker request (sick, days off, part of a day, change a shift, extra shift, fix a clock time, forgot to clock, something else) is emailed to Tony with a **Yes** and a **No** button. His answer shows in the worker's "My requests" box on the Schedule tab, and the worker also gets an email. Managers can answer inside the Schedule tab too; whoever answers first decides.

## 1. Database (once)
Supabase > SQL Editor > paste `approvals.sql` > Run. (Needs `time-off.sql`, `schedule.sql`, `clock-corrections.sql` run before.)
Supabase may say "Potential issue detected". That is only because the script replaces its own old rules. Press Run query.

## 2. Tony's email
Schedule tab (as a manager) > bottom box "Where do requests go?" > type Tony's email > Save.

## 3. The email sender (once)
1. Sign in to https://script.google.com as pawsnplayvancouver@gmail.com.
2. New project. Paste in `NotifyMail.gs`. Replace `PUT-THE-SECRET-HERE` with a long made-up password.
3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy and allow it when Google asks.
4. Copy the Web app URL.
5. In Supabase SQL Editor run (with your own URL and the same password):

```sql
update public.notify_config set notify_url = 'THE-WEB-APP-URL', notify_secret = 'THE-SAME-PASSWORD' where id = 1;
```
Free. Google lets a normal Gmail account send about 100 emails a day, far more than needed.

## How decisions work
- The email button opens `decide.html` with a secret link that only works once. Nothing changes until Tony presses the big button on that page.
- Approving does the real change: a missed clock-in is added to the timesheet, a clock fix is applied (and written to the change log), an extra shift is added to the schedule, a shift change moves the shift, time off or sick shows as approved.
- If the email is not set up yet, everything still works inside the Schedule tab.

## Order and waiver alerts (order-alerts.sql)
Run `order-alerts.sql` once in Supabase. After that, every ONLINE order (cakes are labelled "CAKE ORDER" with the pickup date) and every
waiver that reaches the database emails pawsnplayvancouver@gmail.com (and online orders also go to Tony). The emails use the same
Google Apps Script as the approval emails, so nothing new is deployed. The address is `notify_config.staff_email`.
The same file creates the email-list table; staff download it from Customers & dogs > Download email lists.
