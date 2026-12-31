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

### Welcome page

The first time you open Aawas you see one page that says what it is: homes you can walk through in
3D before you visit them. Press **Browse homes** to go straight in, or **Create an account**.

> 📷 `01-onboarding.png`: the welcome page

You can look at homes, search and open 3D tours **without an account**. You need one to save
homes, book, write to sellers or list a property.

### Create an account

1. Press **Sign up** (top right, or in the ☰ menu on a phone).
2. Under **What would you like to do?** choose **Find a home** (to buy, rent or stay) or **List a
   property** (to sell it or rent it out). This decides what you can do later.
3. Fill in your name, email, phone (optional, e.g. `98XXXXXXXX`) and a password of at least
   8 characters. The bar under the password shows how strong it is.
4. Press **Create account**. We email you a **6-digit code**.

> 📷 `02-signup.png`: the sign-up form with "Find a home" chosen

### Verify your email

1. Type the 6-digit code from the email, or paste it: all six boxes fill at once.
2. The code works for a few minutes. Didn't get it? Check your spam folder, then press
   **Resend** (available after 60 seconds). Only the newest code works.
3. After **5 wrong tries** the code stops working, for your safety: press **Resend** for a new one.

When the code is right you are logged in.

> 📷 `03-otp.png`: the six code boxes and the Resend timer

### Log in and out

Press **Log in**, enter your email and password. If you signed up but never entered the code,
Aawas takes you back to the code page. **Forgot your password?** sends you a code to choose a new one.

To log out, open the account menu (your name, top right; or ☰ on a phone) and press **Log out**.

### Finding your way around

The black bar at the top stays with you on every page.

| On a laptop | On a phone | What's there |
|---|---|---|
| Top bar | ☰ menu | **Explore**, **Compare**, **Messages**, and **List your property** for sellers and visitors |
| Moon or sun | the same button | Dark or light colours for the whole website. Your choice stays in this browser |
| The bell | The bell | News about your bookings, listings and saved searches |
| Your name | ☰ menu | **Saved homes**, **My bookings**, **Account settings**, and for sellers **My listings** and **Requests**; the admin has **Dashboard** in the top bar |

The logo takes you to the home page. A small number beside **Compare** shows how many homes you
picked, one beside **Messages** how many messages you have not read.

### Help, contact and privacy
At the foot of every page are **About**, **Help** with short answers, **Contact** and **Privacy**. **Contact** sends a
message to the Aawas team, also without an account. The answer comes by email.

If the connection stops for a moment, the page tries again by itself and loads as soon as it can.

### Install Aawas like an app

Press **Get app** at the bottom of a page (on a phone also in the ☰ menu). Aawas then gets its own icon
and opens in its own window. On an iPhone the button shows the three steps in Safari. Without the internet the app says
so and lets you try again; homes, prices and messages always need a connection. No button? Then the app
is installed already, or this browser cannot do it.

---

## 2. Finding a home

### Home page

The first picture shows our house at the time of day it is in Nepal right now. Move the **sun**
on its line to see the same house in the morning, by day, in the evening and at night.

In the search below it type what you are looking for and press **Search**. You can write as you speak:
*Lalitpur*, *3 bhk house in Kirtipur*, *house under 2 crore*, also in Nepali (*काठमाडौं*). While you type, a
list shows matching districts, areas and homes: press one, or use the arrow keys and **Enter**. **Buy**,
**Rent** and **Stay** limit the search to one type. **District**, **Bedrooms** and **Price** open a list of
choices. On a phone, the button with the filter sign opens them.

Right below are the **popular homes**, and if you have been here before, the homes you **recently viewed**. That
list stays in your browser only: **Clear list** or logging out forgets it. After them you stand in the living room of the house. Drag to look
around; the day passes by itself, from morning to night. The round button stops it, and you can move the sun yourself.
**Walk through the whole house** opens the 3D tour.

Further down are the house taken apart floor by floor, the homes by district and how to list a property.

Each card shows the price, the title, the district, the bedrooms and the size, in sq ft and in the
local unit ("1,250 sq ft · 3.7 aana"; bigha or kattha for Chitwan). **3D** in that line means that
you can walk through it online. One line above the homes says which of them have a 3D tour.

Every card shows up to five photos: **swipe** them with your finger, or press the arrows that appear under the
mouse. (In the rows of the home page a finger moves the row instead.) Press a photo to open the home.

Some homes have a **360°** button on the photo. Rest the mouse on such a card and you look around a room of the home
without opening it: the room turns with the mouse. On a phone, press **360°** and turn the room with your finger;
press the button again to see the photo.

> 📷 `04-home.png`: the home page with the house in the evening

### Explore (search)

Open **Explore** to see every home. The bar above the results has the filters people use most: the type,
the location, the district, the bedrooms and the highest price. **All filters** opens the rest:

- the lowest and the highest **price** in rupees
- the **smallest area**: in **sq ft** or in **aana** (4 aana is about 1,369 sq ft). Homes that don't
  list their area are hidden while this is set.
- **Verified sellers only**
- **Property facts**: the smallest **road width** (feet and metres), the **water supply**, the
  **facing** direction and **parking** (car, bike or both). Homes whose seller has not given that
  fact are left out.

Words in the search count by meaning: a district finds every home in it, *3 bedroom* finds homes with three
or more, *flat* also finds an apartment. A small typing mistake is corrected and the page says so. If
nothing fits everything, the homes that come closest are shown. If there is nothing of the chosen type,
the page offers the other types. If nothing fits at all, three homes that come closest stand below, for example
homes in the district next to yours.

Every filter counts as soon as you choose it, and the number of homes changes with it. What you chose
stands above the results: press it to take it out, or **Clear all**. The web address changes too, so you
can copy it to share the same search. **Save search** keeps it under **Saved homes** and can tell you when a
new home matches.

**Map** shows the same homes on a map with the list beside it. It opens with every home in view; the
buttons on the map (**Kathmandu valley**, **Chitwan**, **Kaski**) take you closer. Point at a home in the list and its price
lights up on the map. A dark tag such as **6 homes** opens up when you press it. On a phone, **List** and
**Map** stand at the bottom of the screen.

> 📷 `05-search.png`: results with the map, district "Kaski" chosen

Prices for rent are **per month** and for short stays **per night**.

### A home's page

Click any card to open the home. **Open 3D tour** and **Book a viewing** stand on the first photo (on a phone,
**Book a viewing** stays at the bottom of the screen). At the end of the page are **Similar homes**. Once you scroll, the bar at the top holds the parts of the page, the price
and **Book a viewing**. You see:

- **Photos**: press one to see them all in full size, with zoom
- the **price**, address, bedrooms, bathrooms, floors and description
- an **Area** card: the size in **sq ft**, the same size in local units and in **m²**, and one
  outline per floor. Kathmandu, Lalitpur, Bhaktapur and Kaski use **ropani-aana-paisa-daam**;
  Chitwan uses **bigha-kattha-dhur**. For example, 1,250 sq ft is about **3 aana 2 paisa 2 daam**.
  Homes without an area simply don't show the card.
- **Property facts**: road width and type, water supply, facing direction, year built (BS and AD),
  car and bike parking. They are **provided by the seller** and not checked by us. A fact the
  seller left out says **Not provided**.
- **Confirmed available 3 days ago**: when the seller last said that the home is still available
- **Video walkthrough** (some homes): a short film through the home. It loads when you press play
- **Interest in this home**: how many people viewed it in the last 7 days, how many saved it and
  how many visits were requested in the last 30 days. These are real numbers. Each person counts
  once, and a number under 3 is not shown. You never see who it was, only how many.
- **Floor plans** (some homes): press **Enlarge** to look at the rooms
- a **map** of where it is, with **nearby places** (schools, clinics, pharmacies, bus stops,
  temples, markets, banks) within 1 km. **Photo** shows it from the air, **Map** shows it drawn, with
  the streets easier to read. **2D** looks straight down, **3D** shows hills and houses
- **walking routes**: tap a place in the list, tap its marker, or tap **any spot on
  the map**. The real walking route is drawn on the map with a card like **"8 min · 600 m, From
  this home to Kamalpokhari Bus Stop"**. Tap another place to switch, or **Clear** to remove it.
  Use the **Find a place nearby** box to search the list by name. If the route service is busy,
  the card says **approx.** and shows a straight line instead.
  **Share location** sends the exact place as a Google Maps link.
- who listed it
- buttons to **Open 3D tour**, **Book a viewing** (or **Book a stay**), **Message the seller**,
  **Save**, **Share** and **Add to compare**
- **Home loan**: what a bank loan would cost each month (homes for sale)

A home without a tour says **A 3D tour of this home is not available yet**.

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

When you've seen enough, press **Book a viewing** at the top.

> 📷 `07-tour.png`: the 3D tour with one measurement shown

If the tour cannot be opened, check your internet connection and reload the page.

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

- **Viewing**: press one of the next seven days, or pick **Another day**. Then press **Morning** (8 to 11 am),
  **Midday** (11 am to 2 pm) or **Afternoon** (2 to 5 pm).
- **Stay**: pick **check-in** and **check-out**. Aawas shows the number of nights and the total.

Add a message if you like (for example "two adults, arriving by bus") and press
**Send request**. Nothing is paid now. The seller confirms or declines.

> 📷 `10-booking.png`: booking a stay with the nights and total shown

You can't book dates in the past, or a stay on dates that are already confirmed for someone else.

### My bookings

Open **My bookings** from the account menu.

- **Upcoming**: your next viewings and stays, soonest first
- **Past and cancelled**: everything that's over, declined or cancelled

Each booking shows its status: **Waiting for the seller**, **Confirmed**, **Declined** or
**Cancelled**. Press **Cancel booking** to cancel one that's still waiting or confirmed.

> 📷 `11-my-bookings.png`: the Upcoming tab

---

## 6. Messages

On a home's page press **Message the seller** to ask a question. You and the seller can then write to
each other in **Messages**.

- Your conversations are on the left (on a phone, tap one to open it).
- Type in the box and press **Enter** (or the send button). **Shift + Enter** starts a new line.
- New messages appear straight away, without reloading. You can see when the other person is
  typing.
- A conversation with new messages keeps its number until you open it.

> 📷 `12-chat.png`: a conversation between a buyer and a seller

---

## 7. For sellers

Create your account with **List a property** to use these pages.

### List a property

Open **List your property** in the top bar. It takes three steps:

1. **Property details**: title, type, price, district, address, rooms, area (in sq ft: the form
   shows the same size in aana or kattha underneath), number of floors, description.
   Under **Property facts** you can add the road width in feet, road type, water supply (tick all
   that apply), facing direction, year built in BS, and car and bike parking spaces. All of them
   are optional, but buyers can search by them. Enter 0 if there is no parking.
   **Click the map** where the property is. Press **Save and continue**.
2. **Photos**: up to 10 photos, `.jpg` or `.png`, up to 5 MB each. The first one is the
   cover. Press **Upload and continue** (or **Skip this step**).
3. **Scan visit**: pick a preferred date and add notes for our team (gate code, who opens the
   door). Press **Request the scan**.

Your listing is saved as a **draft** and only buyers can see it after the scan, when it goes live
with its 3D tour.

> 📷 `13-list-property.png`: step 1 with the map pin set

**Requests**, in the menu beside your pages, shows the bookings on your homes: press **Confirm** or
**Decline**. Your scan visits are there as well.

### My listings

Open **My listings** from the menu under your name to manage everything you've listed.

- At the top: how many listings you have, how many are **live**, how many times buyers saved
  them, and how many bookings are **waiting for your answer**.
- Filter by **All**, **Live**, **Not in the search**, **Waiting for scan** or **Drafts**.
- On each listing:
  - **Edit details**: change the title, price, rooms, area, number of floors, description, property facts and more
  - **Add photos**: up to 10 photos per listing in total
  - **Request a 3D scan**: shown when a listing has no tour and no scan in progress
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
| Paused, Sold, Rented | You took it out of the search. Press **Show in search again** to bring it back |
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

Admins log in with an admin account and press **Dashboard** in the top bar.

### Overview

The dark box at the top says what is **waiting for the team**: press a line to go there. Below it are the
numbers of Aawas and the charts:

- **Activity per week**: new listings, bookings and new accounts, for the last 8 weeks
- **Scan requests**: how many requests are at each step
- **Listings by district** and **Listings by type** with average prices, and **bookings** by status
- **Most popular homes**: the 5 live homes with the most saves, bookings and conversations

Every chart can be shown as a table.

> 📷 `15-admin-insights.png`: the overview with its charts

### Scan requests: from request to live 3D tour

Requests are grouped by status: **Requested**, **Visit booked**, **Scanned**, **Tour published**,
**Cancelled**.

1. **Requested**: call the seller, then press **Book a visit** and set the date and time.
2. **Visit booked**: after the visit, press **Mark as scanned**. (**Change the visit** changes the date.)
3. **Scanned**: choose the finished `.glb` file under **Upload the tour and publish**
   (up to 50 MB). The listing goes **live** with its 3D tour straight away.
4. **Tour published**: if the light is painted into the scan, **Add a file for the time of day** takes a
   second `.glb` of the same home without that light. Then the tour can show sun and shadows.

**Cancel request** stops a request at any open step; the listing goes back to draft.

> 📷 `16-admin-queue.png`: the scan requests with one ready to publish

### Listings, reports, bookings and people

- **Listings**: every home with its seller and the day it was last confirmed. The first tab, **Not
  confirmed**, shows homes whose seller was asked and did not answer yet, and homes that left the
  search because of it. **Paused or closed** shows what sellers took out of the search.
- **Reports**: listings that people reported. Keep the listing, or hide it.
- **Contact messages**: what people wrote to the team on the **Contact** page. **Answer by email** opens your own
  email program; press **Mark as answered** afterwards.
- **All bookings**: every viewing and stay on Aawas, with the guest, the seller and the status.
- **Users**: every account, by type. **Verify seller** gives a seller the badge after you have checked their
  documents in person.

---

## 9. Questions and problems

| Problem | What to do |
|---|---|
| I didn't get the code email | Check spam. Wait 60 seconds and press **Resend**. Make sure the email address is right. |
| "Too many wrong codes" | Press **Resend** for a new code. |
| I can't save, book or write a message | Log in first. |
| "This page is for sellers" | That page is for another kind of account. |
| "This home was not found" | It was removed, or it isn't live yet. |
| A photo shows a grey picture icon | The photo couldn't load. Check your internet connection. |
| The 3D tour doesn't open | Check your internet connection and reload. Large tours can take a little while. |
| "These dates are already booked" | Someone has a confirmed stay on those nights. Pick other dates. |
| "This page could not be shown" | Press **Try again**. If it happens again, go to the home page and tell the team. |
