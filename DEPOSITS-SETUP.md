# Deposits: grooming $50, parties $100 (free to set up, about 10 minutes)

What customers see
- **Grooming:** right after booking, a "Pay $50 deposit" button opens a secure Square payment page.
- **Parties:** after you agree the quote, Staff Area > Purchases > **Send a deposit link** emails them a secure $100 link.
- **Policy shown everywhere:** refunded in full if they cancel at least 24 hours ahead. Cancellations under 24 hours and no-shows keep the deposit.
- Walks, the Play Center and the Dog Cafe have no deposit.

Nothing here costs money to set up. Square charges its usual card fee on each payment, the same as any other sale, and Square does not give that fee back when a deposit is refunded.

## Step 1: Supabase (stops deposits earning free play minutes)
1. supabase.com > your project > **SQL Editor** > **New query**.
2. Open `deposits.sql`, copy everything, paste, press **Run**. It should say "Success".

## Step 2: Update the shop script (Google)
1. Sign in to Google as pawsnplayvancouver@gmail.com and open script.google.com > your **PawsNPlay Shop** project (the one with `ShopSquare.gs`).
2. Open `ShopSquare.gs`, select all, delete, then paste the whole new `ShopSquare.gs` from the `deposits` folder. Press the disk icon to save.
3. **Deploy** > **Manage deployments** > the pencil icon > **Version: New version** > **Deploy**. The web app address stays the same, so nothing else changes.
4. (Optional) **Project Settings** (gear) > **Script properties** > add `DEPOSIT_RETURN_URL` = `https://www.pawsnplay.ca/#booking`. Customers land there after paying. If you skip it, they land on the shop page.

No new keys or passwords are needed. It uses the Square connection the shop already has.

## Using it
- **Parties:** Staff Area > Purchases > scroll to **Send a deposit link**. Choose Birthday party, type the name and email, pick the party date, press **Email the deposit link**. Leave Amount blank for $100, or type another amount ($10 to $500).
- **Seeing payments:** every deposit appears in the Purchases table as an Online sale called "Grooming deposit" or "Birthday party deposit".
- **Cancellation with 24 hours or more notice:** find the deposit in Purchases and press **Refund** (admins only).
- **Under 24 hours or no-show:** do nothing, the deposit is kept.

## To check with your accountant
- **GST on deposits:** the deposit is charged as a flat amount with no tax added. Ask your accountant how GST should be handled on deposits and on the final bill.
- **Unpaid deposits:** a grooming appointment goes on the calendar when booked, and nothing is released automatically if the deposit is never paid. Check Purchases against the calendar.

To change the amounts later, edit `DEPOSITS: { grooming: 5000, party: 10000 }` near the top of `ShopSquare.gs` (in cents) and deploy a new version.
