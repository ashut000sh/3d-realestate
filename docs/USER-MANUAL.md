# Aawas user manual

Aawas lets you walk through homes in Nepal as 3D tours before you visit. You can buy, rent or
book a short stay, and sellers can have their property scanned in 3D by our team.

This manual is for the people who **use** Aawas. To install or run it, see `docs/SETUP.md`.
To present it, see `docs/DEMO.md`.

> **Screenshots.** Each 📷 line marks where a screenshot goes. Take them after
> `npm run demo:reset`, save them in `docs/screenshots/` with the file name shown, then
> replace the 📷 line with `![caption](screenshots/<file name>)`.

## Contents

1. [Getting started](#1-getting-started)
2. [Finding a home](#2-finding-a-home)
3. [The 3D tour](#3-the-3d-tour)
4. [Saving and comparing homes](#4-saving-and-comparing-homes)
5. [Booking a viewing or a stay](#5-booking-a-viewing-or-a-stay)
6. [Messages](#6-messages)
7. [For sellers](#7-for-sellers)
8. [For the admin team](#8-for-the-admin-team)
9. [Questions and problems](#9-questions-and-problems)

---

## 1. Getting started

### Welcome screens

The first time you open Aawas you see three short slides:
**Walk through homes before you visit**, **Measure any room from your sofa** and
**Compare, chat and book in one place**. Swipe or press **Next**, or **Skip** to go straight in.

> 📷 `01-onboarding.png`: the first welcome slide

You can look at homes, search and open 3D tours **without an account**. You need one to save
homes, book, chat or list a property.

### Create an account

1. Press **Sign up** (top right, or in the ☰ menu on a phone).
2. Under **I want to**, choose **I'm looking** (to buy, rent or stay) or **I'm listing** (to sell
   or rent out a property). This decides what you can do later.
3. Fill in your name, email, phone (optional, e.g. `98XXXXXXXX`) and a password of at least
   8 characters. The bar under the password shows how strong it is, from **Weak** to **Strong**.
4. Press **Sign up**. We email you a **6-digit code**.

> 📷 `02-signup.png`: the sign-up form with "I'm looking" chosen

### Verify your email

1. Type the 6-digit code from the email, or paste it: all six boxes fill at once.
2. The code works for a few minutes. Didn't get it? Check your spam folder, then press
   **Resend** (available after 60 seconds). Only the newest code works.
3. After **5 wrong tries** the code stops working, for your safety: press **Resend** for a new one.

When the code is right you are logged in.

> 📷 `03-otp.png`: the six code boxes and the Resend timer

### Log in and out

Press **Log in**, enter your email and password. If you signed up but never entered the code,
Aawas takes you back to the code screen.

To log out, open the account menu (your name, top right; or ☰ on a phone) and press **Log out**.

### Finding your way around

| On a laptop | On a phone | What's there |
|---|---|---|
| Top menu | ☰ menu | **Home**, **Explore**, **Compare**, **Messages** |
| Account menu (your name) | ☰ menu → **Your account** | **Saved homes**, **My bookings**, and for sellers **My listings** and **List your property**; for the admin, **Admin dashboard** |

A small green number on **Compare** shows how many homes you picked. One on **Messages** shows how
many messages you have not read.

---

## 2. Finding a home

### Home page

The home page shows featured homes. Use the **Buy / Rent / Short stay** tabs, or type a place
(for example *Lalitpur* or *Lakeside*) in the search bar and press **Search**.

Each card shows the price, the district, the type and the size, in sq ft and in the local unit
("1,250 sq ft · 3.7 aana"; bigha or kattha for Chitwan). "Area not provided" means the seller
didn't give it. A **3D tour** badge means you can walk
through it online.

> 📷 `04-home.png`: the home page with listing cards

### Explore (search)

Open **Explore** to search with filters:

- **Search**: words from the title or address
- **Type**: for sale, for rent or short stay
- **District**: Kathmandu, Lalitpur, Bhaktapur, Kaski or Chitwan
- **Min / Max price** in rupees
- **Minimum area**: type it in **sq ft** or switch the little toggle to **aana** (4 aana is about
  1,369 sq ft). Homes that don't list their area are hidden while this is set.
- **Property facts**: the smallest **road width** (feet and metres), the **water supply**, the
  **facing** direction and **parking** (car, bike or both). These work as soon as you choose one.
  Homes whose seller has not given that fact are left out.

Then press **Apply**.

The results, the map and the web address all update. You can copy the address to share the
same search. The map shows every result: click a pin to see the price and open the home.
**Clear** removes all filters.

> 📷 `05-search.png`: results with the map, district "Kaski" chosen

Prices for rent are **per month** and for short stays **per night**.

### A home's page

Click any card to open the home. You see:

- **Photos**: use the arrows or the small pictures underneath
- the **price**, address, bedrooms, bathrooms, floors and description
- an **Area** card: the size in **sq ft**, the same size in local units and in **m²**, and one
  outline per floor. Kathmandu, Lalitpur, Bhaktapur and Kaski use **ropani-aana-paisa-daam**;
  Chitwan uses **bigha-kattha-dhur**. For example, 1,250 sq ft is about **3 aana 2 paisa 2 daam**.
  Homes without an area simply don't show the card.
- **Property facts**: road width and type, water supply, facing direction, year built (BS and AD),
  car and bike parking. They are **provided by the seller** and not checked by us. A fact the
  seller left out says **Not provided**. The sample homes show made-up **sample facts**.
- **Confirmed available 3 days ago**: when the seller last said that the home is still available
- **Video walkthrough** (some homes): a short film through the home. It loads when you press play
- **Interest in this home**: how many people viewed it in the last 7 days, how many saved it and
  how many visits were requested in the last 30 days. These are real numbers. Each person counts
  once, and a number under 3 is not shown. You never see who it was, only how many.
- a **map** of where it is, with **what's nearby** (schools, clinics, pharmacies, bus stops,
  temples, markets, banks) within 1 km
- **walking routes**: tap a place in the "What's nearby" list, tap its marker, or tap **any spot on
  the map**. The real walking route is drawn on the map with a card like **"8 min · 600 m, From
  this home to Kamalpokhari Bus Stop"**. Tap another place to switch, or **Clear** to remove it.
  Use the **Find a place nearby** box to search the list by name. If the route service is busy,
  the card says **approx.** and shows a straight line instead.
- who listed it
- buttons to **Open 3D tour**, **Book a viewing** (or **Book a stay**), **Chat with seller**,
  **Save** and **Add to compare**

If a home has no tour yet, the button says **Tour coming soon**.

An old link can open a home that is **Not confirmed as available**, **Paused**, **Sold** or
**Rented**. The page says so at the top, and you can't book it.

> 📷 `06-listing.png`: a home's page with the photo gallery and the buttons

---

## 3. The 3D tour

Press **Open 3D tour** on a home's page. The tour is a real 3D model of the property, made by our
team with a LiDAR scanner.

**Look around**

- **Drag** to turn around.
- **Scroll** (mouse) or **pinch** (phone) to zoom in and out.

**Measure a room**

1. Press **Measure**.
2. Click two points, for example the two ends of a wall. The distance appears in **metres** and
   in **feet and inches** (for example `3.20 m · 10′ 6″`).
3. Add as many measurements as you like. Each one is listed in **Measurements**: remove one with
   its ✕, or press **Clear all**. Clicked the first point by mistake? Press **Esc** to drop it.

**See each floor (houses with more than one storey)**

1. Press **Floors** (or the **F** key). The storeys separate: the upper floors lift up so you can
   look into every level. Each level has a label, for example **LEVEL 2 · 2 bedrooms**.
2. Use the small buttons **All · L1 · L2 …** to look at one level: the others fade out and the
   view moves to that level. **All** shows them all again.
3. Press **Floors** again (or **Esc**) to put the house back together. **Reset** also does this.

**Measure** is switched off while the floors are separated, because the lifted floors are no
longer at their real height: put the floors back together to measure. Single-storey homes don't
show the Floors button.

**Walk inside**

1. Press **Walk** (or the **P** key). You stand inside the home, like a visitor.
2. On a computer: click to look around with the mouse, walk with **W A S D** or the arrow keys and
   hold **Shift** to walk faster (**Esc** frees the mouse). On a phone: drag to look around and
   use the joystick to walk.
3. The small buttons **Outside · Ground floor · Upstairs** take you straight there.
4. Press **Walk** again (or **Reset**) to leave.

**See the light at another time of day**

1. Press **Time of day** (or the **T** key) and choose **Morning**, **Day**, **Evening** or
   **Night**. The sun, the sky and the shadows change, and in the evening and at night the lights
   of the house come on. Your view stays where it is, so you can compare.
2. It works from outside, in **Walk** and in **Floors**. **Reset** goes back to the day.
3. **Share** sends the time along: whoever opens your link sees the same light.

It is a simulation: nearby buildings and trees may change the real light. **Direction not set,
sunlight is approximate** means that the seller has not said yet which way the house stands. Some
scans have **fixed lighting**: only their colours and the sky change. 360° pictures change with the time
where the home has pictures for it, otherwise they show the day.

**360° pictures (homes that have them)**

1. Press **360°** (or the **V** key). You stand in a photo-real picture of the home, outside at first.
2. Drag to look around. On a computer, scroll to zoom. Choose a white circle on the floor to go there.
3. Choose a room in the list, or a spot on the small map, to go straight to it.
4. The ✕ (or **Esc**) takes you back to the 3D model.

**Guided walk-through (homes that have one)**

1. Press **Guided** (or the **G** key). The tour walks you through the home room by room and
   stops in each room to look around. The top of the screen shows where you are, for example
   **Living room · 3 of 10**.
2. Press the pause button (or **Space**) to stop and look around yourself, then play to carry
   on. The ✕ ends the walk-through.
3. Want to explore on your own? Just start walking (keys or joystick): you carry on from where
   you are.

When you've seen enough, press **Book a visit** to book a viewing.

> 📷 `07-tour.png`: the 3D tour with one measurement shown

If the page says **We couldn't open this tour**, check your internet connection and reload.

---

## 4. Saving and comparing homes

### Saved homes

Press the **♥** on any card, or **Save** on a home's page. The heart is filled in. Open
**Saved homes** from the account menu to see your shortlist. Press the heart again to remove a
home. You need to be logged in; if you aren't, Aawas asks you to log in and brings you back.

> 📷 `08-saved.png`: the Saved homes page

### Compare up to 3 homes

1. On a home's page press **Add to compare**.
2. Do the same for up to **3** homes.
3. Open **Compare** to see them side by side: price, type, district, rooms, area (sq ft and the
   local unit, e.g. "1,250 sq ft · 3.7 aana"), floors, property facts and 3D tour.

Press **Remove** to take one out. Your choice stays even if you close the browser.

> 📷 `09-compare.png`: three homes side by side

---

## 5. Booking a viewing or a stay

### Book

On a home's page press **Book a viewing** (homes for sale or rent) or **Book a stay**
(short stays).

- **Viewing**: pick a date.
- **Stay**: pick **check-in** and **check-out**. Aawas shows the number of nights and the total.

Add a message if you like (for example "two adults, arriving by bus") and press
**Send request**. Nothing is paid now. The seller confirms or declines.

> 📷 `10-booking.png`: booking a stay with the nights and total shown

You can't book dates in the past, or a stay on dates that are already confirmed for someone else.

### My bookings

Open **My bookings** from the account menu.

- **Upcoming**: your next viewings and stays, soonest first
- **Past & cancelled**: everything that's over, declined or cancelled

Each booking shows its status: **Waiting for the seller**, **Confirmed**, **Declined** or
**Cancelled**. Press **Cancel** to cancel one that's still waiting or confirmed.

> 📷 `11-my-bookings.png`: the Upcoming tab

---

## 6. Messages

On a home's page press **Chat with seller** to ask a question. You and the seller can then chat
in **Messages**.

- Your conversations are on the left (on a phone, tap one to open it).
- Type in the box and press **Enter** (or the send button). **Shift + Enter** starts a new line.
- New messages appear straight away, without reloading. You can see when the other person is
  typing.

> 📷 `12-chat.png`: a conversation between a buyer and a seller

---

## 7. For sellers

Sign up with **I'm listing** to use these pages.

### List a property

Open **List your property** from the account menu or the top bar.
It takes three steps:

1. **Property details**: title, type, price, district, address, rooms, area (in sq ft: the form
   shows the same size in aana or kattha underneath), number of floors, description.
   Under **Property facts** you can add the road width in feet, road type, water supply (tick all
   that apply), facing direction, year built in BS, and car and bike parking spaces. All of them
   are optional, but buyers can search by them. Enter 0 if there is no parking.
   **Click the map** where the property is. Press **Save and continue**.
2. **Photos**: up to 10 photos, `.jpg` or `.png`, up to 5 MB each. The first one is the
   cover. Press **Upload and continue** (or **Skip**).
3. **Scan visit**: pick a preferred date and add notes for our team (gate code, who opens the
   door). Press **Request a scan**.

Your listing is saved as a **draft** and only buyers can see it after the scan, when it goes live
with its 3D tour.

> 📷 `13-list-property.png`: step 1 with the map pin set

Further down the same page, **Booking requests** shows bookings on your homes: press
**Confirm** or **Decline**.

### My listings

Open **My listings** from the account menu to manage everything you've listed.

- At the top: how many listings you have, how many are **live**, how many times buyers saved
  them, and how many bookings are **waiting for your answer**.
- Filter by **All**, **Live**, **Not in the search**, **Waiting for scan** or **Drafts**.
- On each listing:
  - **Edit details**: change the title, price, rooms, area, number of floors, description, property facts and more
  - **Add photos**: up to 10 photos per listing in total
  - **Request 3D scan**: shown when a listing has no tour and no scan in progress
  - **Statistics**: page views, 3D tour opened, saves and visit requests for each of the last 30
    days, and all numbers together. Each person counts once a day. Your own visits don't count.
  - **Availability**: say that the home is still available, sold (or rented), or pause it

**Tell buyers where the sun comes from.** Open the 3D tour of your listing, press **Time of day** and
then **Set the direction**. You see your house from above with a compass around it. Turn the ring
until **N** points to north (the compass on your phone or a map shows you where that is) and press
**Save the direction**. Now the sun in the tour comes through the right windows. If our team uploads a
new tour, set it again.

> 📷 `14-my-listings.png`: the My listings page with the totals and filters

**What the statuses mean**

| Status | Meaning |
|---|---|
| Draft | Saved, not visible to buyers |
| Waiting for scan | A scan is requested or booked |
| Live | Visible to everyone, with its 3D tour |
| Not confirmed | Nobody confirmed it for 35 days, so it left the search. Press **Show it again** |
| Paused, Sold, Rented | You took it out of the search. Press **Show it in the search again** to bring it back |
| Archived | Our team hid it after a report. Contact the Aawas team |

**Is your home still available?**

Buyers should only see homes they can really visit, so we ask you about once a month:

1. **After 25 days** you get an email and a message in **My listings**. Answer **Still available**,
   **Sold** (or **Rented**) or **Pause**.
2. **After 30 days** we ask a second time.
3. **After 35 days** without an answer the home leaves the search. Nothing is deleted, and one click
   brings it back.

The buttons in the email open a page where you press **Confirm answer**. You don't have to log in.
The email works once and for 14 days.

When you open one of your own homes, you see **Manage in My listings** instead of the booking
and chat buttons.

---

## 8. For the admin team

Admins log in with an admin account and open **Admin dashboard** (account menu).

### Insights

The numbers and charts at the top show how Aawas is doing:

- **Activity**: new listings, bookings and sign-ups per week, for the last 8 weeks
- **Scan pipeline**: how many requests are at each step
- **Listings by district**, **listing mix** by type with average prices, and **bookings** by status
- **Most wanted homes**: the 5 live homes with the most saves, bookings and chats

> 📷 `15-admin-insights.png`: the Insights charts

### Scan queue: from request to live 3D tour

Requests are grouped by status: **Pending**, **Scheduled**, **Scanned**, **Published**,
**Cancelled**.

1. **Pending**: call the seller, then press **Schedule visit** and set the date and time.
2. **Scheduled**: after the visit, press **Mark scanned**. (**Reschedule** changes the date.)
3. **Scanned**: press **Upload tour & publish** and choose the finished `.glb` file
   (up to 50 MB). The listing goes **live** with its 3D tour straight away.
4. **Published**: if the light is painted into the scan, **Add a file for the time of day** takes a
   second `.glb` of the same home without that light. Then the tour can show sun and shadows.

**Cancel request** stops a request at any open step; the listing goes back to draft.

> 📷 `16-admin-queue.png`: the scan queue with a request ready to publish

### Listings, bookings and people

- **Listings**: every home with its seller and the day it was last confirmed. The first tab, **Not
  confirmed**, shows homes whose seller was asked and did not answer yet, and homes that left the
  search because of it. **Paused or closed** shows what sellers took out of the search.
- **Bookings**: every viewing and stay on Aawas, with the guest, the seller and the status.
- **People**: every account, filtered by role, showing whether the email is verified.

---

## 9. Questions and problems

| Problem | What to do |
|---|---|
| I didn't get the code email | Check spam. Wait 60 seconds and press **Resend**. Make sure the email address is right. |
| "Too many wrong codes" | Press **Resend** for a new code. |
| I can't save, book or chat | Log in first. |
| "This area isn't for your account" | That page is for another kind of account (for example sellers only). |
| A home says "Property not found" | It was removed, or it isn't live yet. |
| A photo shows a grey picture icon | The photo couldn't load. Check your internet connection. |
| The 3D tour doesn't open | Check your internet connection and reload. Large tours can take a little while. |
| "These dates are already booked" | Someone has a confirmed stay on those nights. Pick other dates. |
| "Something went wrong on this page" | Press **Reload**. If it happens again, go **Home** and tell the team. |
