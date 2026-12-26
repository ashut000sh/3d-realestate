# Aawas design system

The single source of truth for how Aawas looks and behaves. The values live as Tailwind tokens in
`client/src/styles/index.css`, the parts in `client/src/components/`. Change a value here and there
together. A page may have its own file in `design-system/aawas/pages/`; its rules then win for that page.

**Direction: Step inside.** The site behaves like the product: the visitor stands in front of a house, turns the
time of day, looks around in a real room and takes the floors apart, before reading a single paragraph. Near-black,
pure white and one marigold; pictures as large as the window; few words, some of them very large; things that move
with the scrolling. Modern and bold, and still precise, honest and easy to use.

It replaced "Light through the home" (warm grey, dark green, serif titles) on 25 December 2026, because the owner
wanted the site clearly more modern.

## Rules that never bend
1. One page title, one marigold button in a view: the thing most people come for.
2. White words on a photo need 4.5:1 (large ones 3:1), measured on the picture itself, on every picture and at every
   time of day. The shades for that: `.cover-shade`, `.look-shade`, `.home-shade`. Small words stand on their own ground.
3. White card for content, `bg-background` for something quiet inside a card, a black room for the one special thing
   of a page. Never a card in a card in a card.
4. Marigold is the sun, the one main button and the place where you are. It is never a colour for text on white.
   Red, amber and green only say that something failed, waits or worked.
5. No glow, floating shapes, gradients as decoration, emoji, stock drawings, or rows of three identical icon cards.
6. No invented reviews, partners, awards or numbers. A sample tour is always called a sample: on the page of a home, in the tour and in Compare with
   "Sample tour", for a group of cards once above them (`TourNote.jsx`), never on every photo;
   as long as this is a demo the large pictures of our Blender house carry no note; it comes back before the site goes public
   (the user's decision, 25 December 2026).
7. No colour, size or corner outside the tokens.
8. Movement explains or invites, it never blocks. With "reduce motion" switched on nothing moves, and everything that
   moves with the scrolling has a still version.
9. The main action of a page is in sight without scrolling in a window of 1536 x 730 (a laptop at 125 %).

## Colour
| Token | Value | Use | Contrast |
|---|---|---|---|
| `ink`, `primary`, `void` | `#08110f` | Near-black: titles, buttons, header, side menu, footer, under pictures and tours | white on it 19 |
| `primary-dark`, `ink-soft` | `#24332e` `#1d2a26` | A black button hovered, a panel on black | white on it 13 |
| `sun`, `brass` | `#ffb01f` | Marigold: the one main button, the sun, the open page in the menus. Words on it are ink | ink on it 10 |
| `primary-soft` | `#e3eae7` | Chosen, unread, grounds for icons | ink on it 15 |
| `brick` `dusk` | `#b93a1b` `#3a4cc0` | Second colours: for rent, short stay, numbers in the header, avatars | 5.8 and 7.1 on white |
| `brass-soft` `brick-soft` `dusk-soft` | `#ffe6b3` `#fde8e0` `#e7eafc` | Grounds for icons | |
| `background`, `mist` | `#f1f4f3` | The page behind white cards; quiet areas on white | |
| `surface` | `#ffffff` | Cards, fields, menus, and the page itself where photos lead | |
| `subtle` | `#e8edeb` | Hover, behind a photo while it loads | |
| `border` | `#dce3e0` | Hairlines | |
| `control` | `#7b8783` | Edge of a field, a tick box or a tile to press | 3.7 on white |
| `track`, `chosen` | ink at 6 %, white | Choices side by side: the ground, and the one that is chosen. In a tour: white at 8 %, marigold | |
| `text` `muted` | `#08110f` `#55615d` | Text, second text | 19 and 6.4 on white |
| `danger` `success` `warning` `info` | `#a32a20` `#1e6b45` `#8a5300` `#245277` | Status only | 5.5 or more on their soft ground |
| `chart-1` `chart-2` | `#c47a00` `#3a4cc0` | Charts only (checked for colour-blind people) | 3.3 and 7.1 on white |

White pages: home, Explore, a listing, Compare, log in. All others are `background` with white cards (`MainLayout.jsx`).
On black: white, `white/75` or more for second text. `.nav-dark` and `.tour-dark` swap the tokens for everything inside.

### The dark look

The same design with the light off: green-black surfaces, soft white words, marigold only where it is in the light.
Visitors switch it in the header (`ThemeSwitch.jsx`, `utils/theme.js`); light is the start. The colours are the block
`[data-theme="dark"]` in `styles/index.css`, so a page needs nothing of its own if it follows these rules:

- Grounds are `bg-surface` or `bg-background`, never `bg-white`.
- Words on `ink`, `primary`, `brick`, `dusk`, `danger` or `success` are `text-on-ink`, never `text-white`: these colours
  turn light in the dark. Words on marigold are `text-void`.
- A panel that is dark in both looks is `bg-void` with white words. The header and the 3D tours keep their colours.
- Every new pair of colours needs 4.5 (large words and icons 3) in both looks.

## Type
Geist for everything, 400 and 500 in running text, 600 for titles, prices and buttons, with tight letter spacing from
20 px on. The big "AAWAS" behind the house has its own lettering, drawn for this site (`WordMark.jsx`): low, broad, sharp corners. White, on the home page like frosted glass (60% see-through), almost as wide as the window and behind the house: the top roof hides a little of its lower edge. Never set the big name in a font. "404" is Geist, semibold. No strong colours in it: the user wants it calm and part of the site. Figures that are compared are `tabular-nums`.

| Class | Phone | Computer | Use |
|---|---|---|---|
| `poster`, `display` | 32 | 56 | First words of a page that starts with the house |
| `headline` | 28 | 44 | The name of a home on its first photo |
| `page-title`, `poster-2` | 28 | 36 | Title of every other page, every section of the home page |
| `page-title-sm` | 24 | 28 | Sections of a listing, title in a narrow box |
| `section-title` | 24 | 28 | Heading of a section in a card |
| `text-xl font-semibold` | 20 | 20 | Heading of a panel or pop-up, price on a card |
| `text-lg` | 18 | 18 | Line under the page title |
| `text-reading` | 17 | 17 | Long descriptions, at most 42rem wide |
| `text-base` / `text-sm` | 16 / 14 | 16 / 14 | Everything normal / labels, notes, tables |

A link in a text is black with a marigold line under it (`.link`). Sentence case. Plain, formal words, no exclamation
marks. Prices "Rs. 8,50,00,000", areas in sq ft and ropani-aana (`formatPrice`, `formatArea` in `shared/`).

## Shape and depth
- Corners: 10 px (`rounded-sm`) small blocks, 14 px (`rounded-md`) buttons and fields, 18 px (`rounded-photo`) a photo or
  block inside a card, 22 px (`rounded-card`) header and controls, 32 px (`rounded-hero`) cards and pictures, 40 px
  whole sections. Round (`rounded-full`) for chips, avatars and round icon buttons, never for the main button.
- Depth: `shadow-soft` with `ring-1 ring-ink/5` for a card at rest, `shadow-raise` under the pointer, `shadow-lift` for what
  floats (menus, pop-ups, the search bar).
- `.glass`: a dark panel over a picture. Dark enough without the blur, which phones do not get.

## Layout

- Where photos lead 1760 px of content (`.wide`), else 1280 px (`.wrap`, `.page`), dashboards 1408 px. Black rooms run
  almost to the edge of the screen, 8 to 12 px short of it; the first picture of a page fills the window.
- Cards of one board stand 16 to 24 px apart, sections of a page `mt-section` (56 px on phones, 88 px on computers).
- The header is a bar of dark glass that floats over the page (`h-header`). What sticks under it: `top-under-header`.
- Works from 360 px without sideways scrolling. Phones get their own arrangement: a grid of homes becomes one
  row to swipe (`.swipe-row`), the filters a drawer, the main button of a listing a bar at the bottom.

## Motion

| What | Time | Class |
|---|---|---|
| Colour, line, small controls | 200 ms | `transition` (the default) |
| Card under the pointer: 4 px up, deeper shadow | 300 ms | `hover:shadow-raise motion-safe:hover:-translate-y-1` |
| Photo in that card, 1.06 times larger | 700 ms | `duration-700 motion-safe:group-hover/card:scale-[1.06]` |
| Menu, pop-up, drawer | 260 to 320 ms | `animate-drop`, `animate-rise`, `animate-slide-in` |
| First words and pictures of a page | 700 ms | `animate-arrive` |
| Sections and large pictures while scrolling | with the scroll | `.reveal`, `.drift` (CSS only, no script) |
| A new page fades in; the navbar and the side navigation stay still | 260 ms | CSS on `#content`, never `ViewTransition`: it would take the clicks of the whole page while it runs |
| The photo of a card grows into the page of that home | 420 ms | `ViewTransition` of React, only on that photo |
| The light of the day changes | 1000 ms, or with the sun | `HouseCover.jsx`, `LookInside.jsx` |
| The first screen leaves, the live room fills the window | with the scroll | `.cover`, `.look-frame` (CSS only) |

One soft curve everywhere: `cubic-bezier(0.22, 0.7, 0.2, 1)`.

## Icons

One line set (`Icon.jsx`), always 1.5 px thick at every size: 16 px in small text, 20 px beside text, 28 px in a
large tile. An icon that says where you are or what a tile is about stands on a soft block (36 to 64 px).
An icon never stands alone without a name for screen readers.

## Parts

| Part | File | Rules |
|---|---|---|
| Button | `Button.jsx` | 40, 48 or 56 px high, never under 44 on touch screens. Primary, secondary (outlined), danger; words only: ghost, link, quiet (grey); sun (marigold) for the one main button; light beside it on dark ground. Never a colour in `className`: take the variant. Loading keeps width and colour |
| Input, textarea, select | `Input.jsx` | 48 px, label above, hint or error directly below its own field, error with icon and words. Focus: 2 px black |
| Password | `PasswordInput.jsx` | Show or hide, strength in four steps and in words |
| Tick box, round choice, switch | `Choice.jsx` | The whole row can be pressed; large cards with an icon for a big choice. A switch takes effect at once |
| Slider | `.range`, `MortgageCalculator.jsx` | Thin rail, black up to the round handle (`--at`), 44 px high to touch. The chosen value stands beside the label |
| Segmented, tabs | `Segmented.jsx`, `Tabs.jsx` | The chosen one is a white tile on a soft ground. Segmented changes the view, tabs the content. Arrow keys move. On phones a long row scrolls |
| Search bar | `SearchDock.jsx`, `PlaceInput.jsx` | All, Buy, Rent or Stay, then the place with suggestions while typing (a combobox: arrow keys, Enter, Escape). District, bedrooms and price open their own lists (radio buttons), upwards on the home page, downwards on Explore. Below 1280 px only the place, the filter button and the arrow stand in the bar |
| Listing card | `ListingCard.jsx`, `CardPhotos.jsx`, `RoomPeek.jsx` | The photo is the card, the facts stand under it. At rest only two signs lie on the photo, the kind of offer and the heart, each on solid ground; the 360° button, the arrows and the dots come with the mouse (phones always show 360° and dots). "3D" stands in the line under the photo. "Step inside" rises under the pointer Homes with a 360° picture show the room on the photo while the mouse rests on the card, or after the 360° button (`peek` in `utils/sampleTours.js`). Up to five photos to swipe, dots at the foot, arrows only under a mouse. One row or grid has one kind of card: wide ones (16:9), two in a row, on the home page, 4:3 everywhere else |
| Install button | `InstallButton.jsx` | Only where the browser can install the site: in the footer and the phone menu. iPhones see the three steps |
| House | `HouseCover.jsx` | Our sample house with "AAWAS" behind the roofs: each picture lies there twice, the upper one cut out with `cover-mask-*.webp`. `HouseStill` for a frame of any size |
| Sun | `SunPath.jsx` | One day as a line. An ordinary slider lies over the drawing |
| Badge | `Badge.jsx` | 28 px, round, soft ground, a point and words |
| Trust badge | `TrustBadges.jsx` | Says what Aawas checked; explains it on hover, focus and tap |
| Table | `Table.jsx` | Hairlines, quiet header, figures to the right. On phones each row becomes a small block |
| Page numbers | `Pagination.jsx` | The current page is a dark block. On phones "Page 4 of 9" |
| Pop-up, question, drawer | `Dialog.jsx` | From the bottom on phones, in the middle on computers. The buttons stay in view while the rest scrolls. Escape closes, focus stays inside and goes back |
| Message in the page | `Notice.jsx` | Soft ground in the colour of its kind. On phones the button stands below the words |
| Short message | `useToast.jsx` | Dark, with a coloured sign. Only for what the page does not show itself. On phones under the header |
| Nothing here, error | `EmptyState.jsx` | White card, a sign, what it is, why, and one next step. `plain` inside a frame. While Aawas cannot be reached, `ErrorState` asks quietly every 4 seconds and loads the page by itself |
| A page to read | `InfoPage.jsx`, `AskUs.jsx` | Help and Privacy: its parts in a list beside the text (computers), lines instead of cards, questions to open. At the end the way to Contact |
| Footer | `Footer.jsx` | Low, about 300 px on computers: four short columns, no big name. Phones leave the districts out |
| Result of an action | `ResultCard.jsx` | White card in the middle: sign, title, one sentence, the next step |
| Loading | `Loader.jsx` | Grey blocks in the exact shape of what comes, so nothing jumps |
| Numbers | `Stats.jsx` | One white tile each, with an icon on a soft ground. Real data only |
| Panel | `Panel.jsx` | White card with a heading. `flush`: a table to its edges. `aside`: heading left, fields right |
| Photo | `Photo.jsx`, `RowPhoto.jsx` | Never a broken picture. `loading="lazy"` fetches it 300 px before it shows |
| Bell | `NotificationBell.jsx` | Unread: soft grey with a black sign. The number is brick |

Something unknown is said in words ("Not given", "None in this time"), never with a dash.

## Pages
- Home: the house at the real time in Nepal and the search; a room to look around in, live (`LookInside.jsx`, `roomPano.js`,
  plain WebGL): the sun follows the scrolling until the visitor takes it; the latest homes; the house that comes apart
  (`HouseApart.jsx`, 60 pictures drawn while scrolling); districts that open; a marigold sheet for owners.
- Welcome, page not found, log in: the same house, with other words.
- Explore: the search bar, then photos three in a row. On the map view the list stands beside the map, and a home and its
  price tag light up together. On phones "List / Map" floats at the bottom.
- Listing: the first photo fills the window, with title, place, price, the 3D tour and all photos on it. Below, a card with
  price and main button stays beside the text (on phones a bar at the bottom). Pictures and floor plans open in
  `PictureViewer.jsx` with zoom.
- 3D tour: everything around the picture is dark glass (`.tour-panel`), the chosen tool is marigold. While it loads, a
  picture of the home fills the screen. Inside, the bars fade after four seconds without use (`useQuiet.js`).
- Dashboards: a black menu on the left, on phones a row under the header; the open page is marigold. First what is
  waiting, then numbers, then lists. Lists of homes are cards with a photo; tables only where columns are compared.
- Forms with steps: the steps stand in a black room beside the form, on phones above it.
- Messages: one large card from the header to the lower edge, two panes; phones show the list or one conversation.
- What costs much data (photos, maps, the live room, the 60 pictures) waits until it is near the screen.

## Before a page is done

- [ ] One title, one marigold button, words on photos measured (`4.5:1`, large ones `3:1`)
- [ ] Contrast 4.5:1 for text and 3:1 for edges of fields; every control shows its focus and has a name
- [ ] A list with icons is a `ul`. A `dl` holds only `dt` and `dd`. A map has a name (`MapName.jsx`)
- [ ] 44 px to touch, labels on every field, errors beside the field
- [ ] Loading, empty, error, long text and missing photo all look designed
- [ ] 360, 390, 768, 1024, 1440 and 1920 px: nothing runs out of the screen
- [ ] Photos in the right size, WebP or AVIF, lazy below the first screen, no jumps
- [ ] The same page with "reduce motion": everything is there, nothing moves
- [ ] Clean console, lint and build
