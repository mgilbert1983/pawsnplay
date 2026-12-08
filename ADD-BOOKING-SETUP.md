# Add a booking by hand (Staff Area): setup, about 5 minutes, free

What you get: on the Staff Area "Today" tab, an **Add a booking** card. Staff fill in the service, customer, dog, date, time and length, press **Add to calendar**, and the booking appears on the Google Calendar and in the Staff Area lists straight away. They can also tick a box to email the customer a confirmation. If the time overlaps another booking, it warns first and only books when staff press the button a second time.

Steps
1. Apps Script (the BOOKING web app project, the one whose /exec address is in pnp-config.js):
   a. Add two files: **ManualBooking.gs** and **ManualTests.gs** (paste the contents).
   b. In WalkBooking.gs, inside `doPost`, add this line directly above the existing `cancel` line:
        if (String(body.action || '') === 'manual_book') return manualBook_(body);   // staff adding a booking by hand (ManualBooking.gs)
   c. Run `runManualTests` once (expect "Manual booking tests passed 14, failed 0"). It creates and sends nothing.
   d. Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy. Approve permissions if asked. The /exec address stays the same.
2. Upload the new admin.html to GitHub (already done if Claude pushed it). Hard-refresh the Staff Area (Ctrl+Shift+R).
3. Test: Staff Area > Today > Add a booking. Add a test booking for tomorrow, check it on the Google Calendar, then cancel it with the existing Cancel button.

Good to know
- Only signed-in staff and admins can use it; the script checks their login every time.
- Online walk booking counts a hand-added "Dog Walking" booking, so those times are no longer offered online.
- Walks added by hand count as private unless you pick Group Walk.
- If SUPABASE_SECRET_KEY is not set in the script, the booking still lands on the calendar and shows in the Staff Area within 5 minutes.
- The confirmation email uses the same Gmail sending limit (about 100 a day) as every other email.
- Editing an existing booking is still done in Google Calendar (the calendar is the master copy).
