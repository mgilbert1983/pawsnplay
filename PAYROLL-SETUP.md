# Sending payroll hours to ADP (free, one time, about 10 minutes)

The Payroll card in Staff Area works right away for **approving**, **PDF** and **CSV**. Two quick steps switch on the **Send to ADP** email.

## Step 1: Supabase (approval log)
1. Open supabase.com and sign in. Open your Paws n' Play project.
2. Left side: **SQL Editor** > **New query**.
3. Open `payroll.sql` from the website folder, copy everything, paste it in, press **Run**. It should say "Success".

## Step 2: the email sender (Google)
1. Sign in to Google as **pawsnplayvancouver@gmail.com** (the email will come from this account).
2. Go to script.google.com > **New project**. Name it `Paws payroll`.
3. Delete the sample code. Open `PayrollMail.gs`, copy everything, paste it in. Press the disk icon to save.
4. Top right: **Deploy** > **New deployment**. Click the gear next to "Select type" > **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Press **Deploy**. Google asks you to **Authorize access**: choose the account, press **Advanced** > **Go to Paws payroll (unsafe)** > **Allow**. (It is your own script. It needs permission to send email and to check who is signed in.)
6. Copy the **Web app URL** (ends in `/exec`). Open it in a browser tab. It should show `{"ok":true,"service":"pnp-payroll"}`.
7. Send me that URL, or paste it between the quotes after `PAYROLL_API:` in `pnp-config.js`.

## Using it each pay period
Staff Area > Time clock > Timesheets > **This pay period**. Check the hours, fix anything that looks wrong, press **Approve this pay period**, then **Send to ADP**. ADP gets one email addressed to Will Wagner with the PDF and CSV attached, and a copy lands in pawsnplayvancouver@gmail.com.

Notes
- The ADP address is fixed inside the script, so it cannot be changed from the website.
- Free Gmail allows about 100 emails a day. You will use one every two weeks.
- If you change a shift after approving, the page asks you to approve again before it will send.
