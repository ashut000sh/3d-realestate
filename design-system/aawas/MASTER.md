# Aawas design system

The single source of truth for how Aawas looks and behaves. The values live as Tailwind tokens in
`client/src/styles/index.css`, the parts in `client/src/components/`. Change a value here and there
together. A page may have its own file in `design-system/aawas/pages/`; its rules then win for that page.

**Direction: Daylight.** The photo leads and the interface stays quiet. Formal, calm, confident, precise:
an established property company, not a template.

First draft: ui-ux-pro-max, "architecture portfolio minimal refined" (23 December 2026). Kept from it: one
large picture with one main action, the minimal Swiss style, a strict grid, quiet hover of 200 to 250 ms,
its accessibility checklist. Replaced, because the owner's brief decides: grey and orange, Archivo and Space
Grotesk, lifted cards with shadows, blurred backgrounds, 12 to 16 px corners.

## Rules that never bend

1. One serif title on a page, one main button in a view.
2. Nothing stands on a listing photo. No text over a photo unless it reads at 4.5:1 without a film or gradient.
3. Lines and space separate things. A box is for something you fill in, a table, or something that floats.
4. Colour says something: green is chosen or the main action, a tint means someone must act or it failed.
5. No gradients, glow, glass, floating shapes, emoji, stock drawings, pill buttons, or rows of three icon cards.
6. No invented reviews, partners, awards or numbers. A sample tour is always called "Sample tour".
7. No colour, size or corner outside the tokens.

## Colour

| Token | Value | Use | On ivory |
|---|---|---|---|
| `primary` | `#1d5b4c` | Main button, links, the chosen one | 7.5 |
| `primary-dark` | `#123d33` | Main button, hovered | |
| `primary-soft` | `#e9f0ec` | Chosen field, unread, current place in a side menu | |
| `ink` | `#0e2a23` | Serif titles, dark bands, pressed button | 14.5 |
| `accent` | `#c39a4b` | Gold: the logo and marks of a few pixels. Never text, never a button | 2.5 |
| `background` | `#fbf9f5` | The page: warm ivory | |
| `surface` | `#ffffff` | Fields, panels, menus, the header | |
| `subtle` | `#f3efe7` | Hover, quiet bands, behind a photo while it loads | |
| `border` | `#e4dfd5` | Hairlines | |
| `control` | `#8b867b` | Edge of a field or button | 3.5 |
| `text` | `#16201d` | Near black | 15.9 |
| `muted` | `#5b605a` | Second text | 6.1 |
| `danger` `success` `warning` `info` | `#a32a20` `#1e6b45` `#8a5300` `#245277` | Status only | 6.0 or more |
| `chart-1` `chart-2` | `#1f8466` `#b8893a` | Charts only | |

Every text colour reaches 4.5:1 on `surface`, `background` and `subtle`; every edge you can use reaches 3:1.

## Type

Fraunces (regular) for the page title and the logo. Inter for everything else. Two weights in running text:
400 and 500; 600 for headings and prices. Figures that are compared are `tabular-nums`.

| Class | Phone | Computer | Use |
|---|---|---|---|
| `font-display text-display` | 38 | 64 | Title of the home page |
| `page-title` | 36 | 56 | Title of every other page |
| `page-title-sm` | 32 | 40 | Title in a narrow box: log in, a result, the message list |
| `section-title` | 24 | 28 | Heading of a section |
| `text-xl font-semibold` | 20 | 20 | Heading of a panel or pop-up, price on a card |
| `text-lg` | 18 | 18 | Line under the page title, title of a card |
| `text-reading` | 17 | 17 | Long descriptions, at most 42rem wide |
| `text-base` | 16 | 16 | Everything normal |
| `text-sm` | 14 | 14 | Labels, notes, tables |

Sentence case. Plain, formal words, no exclamation marks. Prices "Rs. 8,50,00,000", areas in sq ft and
ropani-aana (`formatPrice`, `formatArea` in `shared/`).

## Layout

- 1280 px of content (`max-w-page`, `.wrap`, `.page`), 12 columns, gaps of 24 px on small and 32 px on large screens.
- Photos may run to the edges of the screen where they add something: home, listing, tour.
- Between two sections `mt-section`: 64 px on phones, 112 px on computers. Everything else in steps of 8 px.
- What sticks under the header: `top-under-header`. The header is 72 px high (`h-header`).
- Corners: 4 px labels, 6 px buttons, fields and photos, 8 px panels. Hairlines of 1 px.
- Shadow only for what floats: menus, pop-ups, short messages (`shadow-lift`).
- Works from 360 px without sideways scrolling. Phones get their own arrangement, not a squeezed one.

## Motion

| What | Time | Class |
|---|---|---|
| Colour, line, small controls | 200 ms | `transition-colors` (the default) |
| Pop-up, message | 250 ms | `animate-rise` |
| Drawer | 300 ms | `animate-slide-in` |
| Photo on a hovered card, 1.04 times larger | 400 ms | `duration-400 motion-safe:group-hover/card:scale-[1.04]` |

One soft curve everywhere: `cubic-bezier(0.25, 0.6, 0.3, 1)`. With "reduce motion" switched on nothing moves.

## Icons

One line set (`Icon.jsx`), always 1.5 px thick at every size, 20 px beside text and 16 px in small text.
An icon never stands alone without a name for screen readers.

## Parts

| Part | File | Rules |
|---|---|---|
| Button | `Button.jsx` | 40, 48 or 56 px high, never under 44 on touch screens. Primary, secondary (outlined), danger; words only: ghost, link (green), quiet (grey). Never a colour in `className`: take the variant. Loading keeps width and colour. Not usable: a hairline and grey words |
| Input, textarea, select | `Input.jsx` | 48 px, label above, hint or error directly below its own field, error with icon and words. Focus: 2 px green |
| Password | `PasswordInput.jsx` | Show or hide, strength in four steps and in words |
| Tick box, round choice, switch | `Choice.jsx` | The whole row can be pressed. A switch takes effect at once |
| Segmented | `Segmented.jsx` | Two to four short choices of the same content |
| Listing card | `ListingCard.jsx` | 4:3 photo with nothing on it, no frame. Type and district, title, price, tour, then bedrooms and area under a hairline. Price and facts are level across a row |
| Badge | `Badge.jsx` | 28 px, outlined, a coloured point and words. Filled only for "someone must act" and "failed" |
| Trust badge | `TrustBadges.jsx` | Says what Aawas checked; explains it on hover, focus and tap |
| Table | `Table.jsx` | Hairlines, quiet header, figures to the right. On phones each row becomes a small block. `open`: no side space, for a table that stands on the page without a frame |
| Tabs | `Tabs.jsx` | Chosen: green words and a 2 px green line. Arrow keys move. On phones the row runs to the edge of the screen |
| Page numbers | `Pagination.jsx` | The same green line. On phones "Page 4 of 9" |
| Pop-up, question, drawer | `Dialog.jsx` | From the bottom on phones, in the middle on computers. Escape closes, focus stays inside and goes back |
| Message in the page | `Notice.jsx` | White with a hairline; tinted only for warning and danger. On phones the button stands below the words |
| Short message | `useToast.jsx` | Only for what the page does not show itself. At most three. On phones under the header, so that it covers no button |
| Nothing here, error | `EmptyState.jsx` | What it is, why, and one next step. Open and on the left like the rest of the page; `plain` is centred, for inside a frame |
| Result of an action | `ResultCard.jsx` | One serif title, one sentence, the next step. Open, not in a box, on the same left edge as the logo |
| Loading | `Loader.jsx` | Grey blocks in the exact shape of what comes, so nothing jumps |
| Numbers | `Stats.jsx` | Between two lines, not in boxes. Real data only |
| Panel | `Panel.jsx` | A section of a dashboard: open, under a hairline. `flush`: white frame for a table. `aside`: heading on the left, fields on the right |
| Photo | `Photo.jsx` | Never a broken picture. `loading="lazy"` fetches it 300 px before it shows |
| Photo in a row | `RowPhoto.jsx` | 3:2, for lists of homes in the dashboards |
| Photo beside a form | `SidePicture.jsx` | Log in, sign up, not found. Credit below the photo, never on it |

Something unknown is said in words ("Not given", "None in this time"), never with a dash.

## Pages

- Home: photo across the screen, title in its sky, search bar on its lower edge. Then two large homes, the 3D tour, the latest homes, districts, listing a property.
- Search: large cards, filters on the left and in a drawer on phones. On the map view the list stands beside the map, and a home and its price tag light up together. Tags that would lie on each other become one dark tag ("6 homes"); pressing it moves closer.
- Listing: gallery from edge to edge (`Gallery.jsx`), one row with title, price and facts, a bar that stays with the sections, the price and the main button (`SectionBar.jsx`; on phones `BookingBar` at the bottom). Pictures and floor plans open in `PictureViewer.jsx` with zoom.
- 3D tour: loading screen with the real progress over a picture of the home. Inside, the bars fade after four seconds without use and come back with any movement (`useQuiet.js`, class `tour-ui`).
- Dashboards: menu on the left, on phones a row where the current place has a soft green block (only tabs have the line). What can be done with a home: green words, on phones in one frame, two in a row. Lists of homes are open rows with a photo; tables only where columns are compared.
- Messages: from the header to the lower edge, two panes; phones show the list or one conversation.
- What costs much data (photos, maps, a video still) waits until it is near the screen: `hooks/useNearScreen.js`.

## Before a page is done

- [ ] One serif title, one main button, nothing on the photos
- [ ] Contrast 4.5:1 for text and 3:1 for edges; every control shows its focus and has a name
- [ ] 44 px to touch, labels on every field, errors beside the field
- [ ] Loading, empty, error, long text and missing photo all look designed
- [ ] 360, 390, 768, 1024, 1440 and 1920 px: nothing runs out of the screen
- [ ] Photos in the right size, WebP or AVIF, lazy below the first screen, no jumps
- [ ] Clean console, lint and build
