# Demo guide

How to reset Aawas to clean sample data and run the 5-minute demo.

## 1. Reset before every demo

```bash
npm run demo:reset
npm run dev
```

`demo:reset` runs, in order:

1. `npm run db:migrate -w server`: brings the database up to date
2. `npm run db:seed`: **empties every table** and loads the sample data
3. `npm run tours`: makes the sample 3D tour files in `client/public/tours/`

Only run it on your own test database. Then open <http://localhost:5173>.

## 2. Test accounts

Every account uses the password **`Password123!`** and is already verified.

| Role | Email | Use it for |
|---|---|---|
| Buyer | `gita.buyer@aawas.com` | Exploring, saving, booking, chatting |
| Buyer | `bikash.buyer@aawas.com`, `anita.buyer@aawas.com` | Spare buyers |
| Seller | `ram.seller@aawas.com` | Listing a property, answering bookings |
| Seller | `sita.seller@aawas.com`, `hari.seller@aawas.com` | Spare sellers |
| Admin | `admin@aawas.com` | Scan requests, tour upload, overview |

Use two browser windows (or one normal and one private window) so the buyer and the
seller can be logged in at the same time for the live chat.

## 3. The 5-minute demo

### Buyer explores (2 minutes): window 1, log in as `gita.buyer@aawas.com`

1. **Home**: choose **Morning**, **Day**, **Evening** and **Night** in the first picture, then scroll down to the
   living room: the day passes there by itself, from morning to night.
2. **Explore** (top bar): choose district **Kaski**. The results and the web address change. Press **Map**.
3. Press the **heart** on two homes. Open the menu under your name: **Saved homes** shows the count.
4. Open **Traditional courtyard farmhouse, Bharatpur**, then **Add to compare**. Open **Nepali-style brick residence, Bungamati** and add
   it too.
   Open **Compare** (top bar): the two homes side by side.
5. Open **Contemporary eco residence, Jhamsikhel** (Ram's home, so he gets the booking and the chat).
   Press **Open 3D tour**. Drag to look around, press **Measure** and click two points on the floor:
   the distance shows in metres and feet.
6. Back on the listing, **Book a viewing**: press one of the next days and send. Then open **My bookings** in
   the menu under your name: it's under Upcoming.
7. Back on the listing, press **Message the seller** and send "Is it still available?".

### Seller (1.5 minutes): window 2, log in as `ram.seller@aawas.com`

1. Open **Messages**: Gita's message is there. Reply. **In window 1 the reply appears without a refresh.**
2. The menu under your name, **My listings**: totals, filters and the actions on each home. The
   **3BHK house** shows Gita's booking to answer: confirm it under **Requests**.
3. **List your property**: fill in a title and price, click the map to set the location, **Save and continue**,
   add 2 photos, **Upload and continue**, pick a date, **Request the scan**.

### Admin (1.5 minutes): window 2, log out, then log in as `admin@aawas.com`

1. **Overview**: what is waiting for the team, the numbers, 8 weeks of activity, the homes by district and
   type, and the most wanted homes.
2. **Scan requests**: find Ram's new property under Requested, **Book a visit**, save. Open **Visit booked**,
   press **Mark as scanned**.
3. Open **Scanned** and choose `client/public/tours/house.glb` under **Upload the tour and publish**.
   The request moves to **Tour published**, the listing goes live, and the numbers change.
4. Open the listing from the request and show its new 3D tour.

## 4. If something goes wrong

| Problem | Fix |
|---|---|
| The OTP email doesn't arrive | Read the code from the API terminal: the line `[OTP] email -> 123456`. If it says `Could not send OTP email`, check the `SMTP_*` settings in `server/.env`. |
| A 3D tour cannot be opened or keeps loading | Run `npm run tours` (it makes the sample files), then reload. |
| A listing page says "This home was not found" | It's a draft or the data was reset. Use a live listing, or run `npm run demo:reset`. |
| Photos don't show | The sample photos are copied into the server when the sample data is loaded. Run `npm run demo:reset`. |
| Login fails with the right password | The data was changed. Run `npm run demo:reset`. |
| Port 4000 or 5173 is already in use | An old `npm run dev` is still running. Close that terminal (Ctrl+C) and start again. |
