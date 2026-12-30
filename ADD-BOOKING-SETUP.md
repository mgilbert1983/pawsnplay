# Add a booking by hand (Staff Area): setup, about 5 minutes, free

What you get: on the Staff Area "Today" tab, an **Add a booking** card with three steps.
1. **Who is it for?** Search an existing client (name, email, phone or dog) and pick their dog, or choose **New client** and type their name, dog, email and/or phone. A new client can be invited **by email** (their account is created and they get a set-your-password link) or **by text message** (you get a ready-to-send text with the waiver link; nothing is sent automatically, and no account is created until they fill in the waiver). Or "Not now".
2. **What is it?** The same services as the front-page booking form: Dog Cafe, Dog Play Center, Dog Walking (group or private, extra dogs), Dog Grooming (package, breed, add-ons), Teeth Cleaning and Birthday Party. Length and price notes follow the same rules as the website.
3. **When?** Date, start time and notes. Press **Add to calendar**: the booking lands on the Google Calendar and in the Staff Area lists straight away. Tick the box to email the client a confirmation. If the time overlaps another booking it warns first and only books when staff press the button a second time.
Bookings for an existing client (or a new client with an email) are matched by email, so they also appear in that person's own account.

Steps
0. Needs Accounts.gs (the account invitation setup) and GroomBooking.gs in the same project. They are already there if invitations and grooming were set up.
1. Apps Script (the BOOKING web app project, the one whose /exec address is in pnp-config.js):
   a. Add two files: **ManualBooking.gs** and **ManualTests.gs** (paste the contents).
   b. In WalkBooking.gs, inside `doPost`, add this line directly above the existing `cancel` line:
        if (String(body.action || '') === 'manual_book') return manualBook_(body);   // staff adding a booking by hand (ManualBooking.gs)
   c. Run `runManualTests` once (expect "Manual booking tests passed 20, failed 0"). It creates and sends nothing.
   d. Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy. Approve permissions if asked. The /exec address stays the same.
2. Upload the new admin.html to GitHub (already done if Claude pushed it). Hard-refresh the Staff Area (Ctrl+Shift+R).
3. Test: Staff Area > Today > Add a booking. Add a test booking for tomorrow, check it on the Google Calendar, then cancel it with the existing Cancel button.

Good to know
- Only signed-in staff and admins can use it; the script checks their login every time.
- Staff are not held to the website's opening hours, notice period or capacity; they can see the calendar. Only overlaps ask first.
- Online walk booking counts a hand-added "Dog Walking" booking, so those times are no longer offered online.
- If SUPABASE_SECRET_KEY is not set in the script, the booking still lands on the calendar and shows in the Staff Area within 5 minutes.
- The confirmation email uses the same Gmail sending limit (about 100 a day) as every other email.
- Editing an existing booking is still done in Google Calendar (the calendar is the master copy).

## Dog Daycare (added Dec 30)
The Add a booking form now has **Dog Daycare** (half day, 6 hours or full day), plus an **Add daycare** shortcut button on the Today tab. To switch it on in the calendar script, once:
1. Apps Script (the BOOKING web app project) > open **ManualBooking.gs** > replace everything with the new file from the website folder. Save.
2. Deploy > Manage deployments > edit (pencil) > Version: **New version** > Deploy. The /exec address stays the same.
Until then the form says "Daycare isn't switched on in the booking script yet".
