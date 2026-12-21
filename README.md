This website was designed and built by **MIKE**

[mikegilbert.net](https://mikegilbert.net)

---

# Paws n' Play - Vancouver Dog Café

A responsive website for Paws n' Play, featuring mobile-optimized design with parallax effects and interactive elements.

## Features

- **Mobile-First Responsive Design**: Optimized for all screen sizes
- **Parallax Scrolling Effects**: Engaging visual experience
- **Interactive Elements**: Hover effects, animations, and smooth transitions
- **Service Information**: Comprehensive details about all services
- **Contact Form**: Integrated with Web3Forms for easy communication

## Mobile Optimizations

The site includes specific mobile optimizations:

- Reduced header parallax height (20vh on mobile vs 50vh on desktop)
- Flush parallax sections with no gaps between pink sections and images
- Stacked layout for white sections on mobile
- Larger, more readable ticker tape text
- Touch-friendly buttons and interactive elements
- Performance optimizations for mobile devices

## File Structure


## Update, December 2026
- **Public booking calendar removed.** The home page now has two boxes, "Before You Visit": call to book (playground daycare, grooming, teeth cleaning) and café guidelines (walk in, no appointment). Both ask people to upload the waiver first; vaccine records are for daycare, grooming and teeth cleaning. Customers book by phone and staff add bookings in the staff area (Today tab, "Add a booking") or in Google Calendar. `paws-n-play-booking.js` is no longer loaded.
- **Home page banner** is now HEADER002 (five-banner carousel). The old hero is kept as HEADER001. See HEADERS.md.
- **Schedule tab** in the staff area: worker shifts, repeating weeks, copy a week, closed times, time off, sick days, store hours (currently 10am to 5pm, closed Mondays). One-time setup: SCHEDULE-SETUP.md (run `schedule.sql`). Staff guide for the Documents tab: "Schedule: the easy guide".
- **#rocking** scroll effect: ROCKING.md.

## Update: Fix my time (clock corrections)
Staff can press **Fix my time** on any of their last 14 days of shifts, enter the real in/out times and a reason. A manager sees the request in the Time clock tab and presses Approve or Say no. Approval applies the change through `admin_save_entry`, so it lands in the normal change log. Run `clock-corrections.sql` once in Supabase. Until then the button shows a plain "not switched on yet" message.

## Update: requests, approvals and the new Schedule look
- Schedule tab redesigned in white and pink with big request tiles, a "My requests" list that shows Tony's answer, and a guide button (rocking paper graphic) that opens `docs/Schedule-Easy-Guide.pdf`.
- `approvals.sql`, `NotifyMail.gs`, `decide.html`, `APPROVALS-SETUP.md`: every request is emailed to Tony with Yes / No buttons; the answer is reported back to the worker.
- Sick days now wait for the yes as well.
