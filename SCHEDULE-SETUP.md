# Schedule tab: one-time setup (free)

The staff area has a new **Schedule** tab. It needs one database step, done once.

1. Open Supabase, then **SQL Editor**, then **New query**.
2. Open `schedule.sql` from this folder, copy everything, paste it in, and press **Run**. (Safe to run twice. `time-off.sql` must have been run before.)
3. Hard refresh the staff area (Ctrl+Shift+R). Open the **Schedule** tab.

Until step 2 is done, the tab shows a plain message saying the schedule is not switched on.

## What each person can do
**Admins**
- **+ on any day**, or the big buttons at the top: add a shift, add time off or a sick day for anyone, close or block off time.
- **Tap anything on the board** to change it or delete it. Deleting always asks "are you sure" first.
- **Repeat every week**: tick it when adding a shift, tap the days, pick how many weeks. Re-adding never doubles shifts up.
- **Delete this and all later ones** removes a repeating shift from that day onward.
- **Copy last week**: copies last week's shifts onto the week you are looking at (everyone, or one person).
- Warnings (never blocking): overlapping shifts, a shift on someone's time off or sick day, a day with bookings and nobody scheduled.
- **Hours scheduled this week** per person.

**Everyone on staff**
- See the whole week: shifts, who is off or sick, closed times, bookings.
- **My next shifts** list.
- **I am sick**: whole day or part of a day. It shows on the schedule straight away.
- **Ask for part of a day off**: a manager approves it on the Time Clock tab, like other time-off requests.

## Store hours and closed days
Admins: **Store hours** card, then **Change store hours**. Tap a day to switch it between open and CLOSED, set opening and closing time, Save. Everything updates: the quick time buttons, the shaded closed days on the board, and a warning on the staff "Add a booking" form when the date or time is outside opening hours. (The first run of `schedule.sql` sets 10am to 5pm, closed Mondays.)

## Not included yet
Changing or moving a **booking** itself (it lives on the Google Calendar) is still done on the Today tab and in Google Calendar. Moving a booking from here needs a small Apps Script update; ask Claude.
