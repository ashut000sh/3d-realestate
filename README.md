<div align="center">

<img src="client/public/favicon.svg" alt="" width="72" height="72">

# Aawas

**Step inside before you visit.**<br>
A property marketplace for Nepal where every home can be explored in 3D.

[![CI](https://github.com/ashut000sh/3d-realestate/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/ashut000sh/3d-realestate/actions/workflows/ci.yml)
![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-3c873a)
![React 19](https://img.shields.io/badge/React-19-087ea4)
![Three.js](https://img.shields.io/badge/Three.js-3D%20tours-08110f)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-336791)

[Features](#features) · [Getting started](#getting-started) · [Architecture](#architecture) · [Documentation](#documentation) · [Team](#team)

<img src="docs/screenshots/readme/home.webp" alt="The home page of Aawas: a brick house at night with the words Step inside before you visit" width="100%">

</div>

## About

Photos rarely show how a home really feels, and every visit costs time. Aawas lets buyers, renters and guests
walk through a home in the browser first, at any time of day, and visit only the homes that suit them.

Sellers list a property and request a scan. The team records the home, uploads the 3D model, and the listing goes
live with its tour.

Aawas is the final year project of a team of five at Presidential Graduate School.

## Features

**For buyers, renters and guests**

- **3D tours:** walk through a home, follow a guided walk-through, look around in 360° pictures, separate the floors and measure distances
- **Time of day:** see the same room in the morning, by day, in the evening and at night
- **Search that understands words:** filters for price, area, road width, water supply, facing and parking, with results as a list or on a 3D map
- **Local units:** areas in sq ft, m², ropani and aana or bigha and kattha, depending on the district
- **Every home in detail:** floor plans, property facts, nearby places with walking routes, and a home loan calculator
- **From interest to visit:** saved homes and searches, comparison of up to three homes, bookings for viewings and short stays, and live chat with the seller

**For sellers**

- Listings in three steps: details with a point on the map, photos, scan visit
- Booking requests, messages and statistics for every listing
- Regular availability checks, so that buyers only see homes they can really visit

**For the Aawas team**

- A dashboard for scan requests, from the first call to the published tour
- Seller verification, reported listings, contact messages and an overview with charts

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/readme/tour-day.webp" alt="Guided walk-through of a home by day"></td>
    <td width="50%"><img src="docs/screenshots/readme/tour-night.webp" alt="The same room at night with its lamps on"></td>
  </tr>
  <tr>
    <td align="center">Guided walk-through by day</td>
    <td align="center">The same room at night</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/readme/search-map.webp" alt="Search results beside a map of Nepal with prices"></td>
    <td><img src="docs/screenshots/readme/listing.webp" alt="The page of a home with photos, price and the button for the 3D tour"></td>
  </tr>
  <tr>
    <td align="center">Search on the map</td>
    <td align="center">The page of a home</td>
  </tr>
</table>

<div align="center">
<img src="docs/screenshots/readme/phone.webp" alt="Aawas on a phone: home page, search and the page of a home" width="70%">

Made for phones as well, and installable like an app
</div>

## Built with

| Part | Technology |
|---|---|
| Website | React 19, Vite, Tailwind CSS 4, React Router |
| 3D tours | Three.js, glTF models with Draco and KTX2 compression |
| Maps | MapLibre GL, Leaflet, OpenStreetMap data |
| API | Node.js, Express 5, Socket.IO for live chat, JSON Web Tokens |
| Database | PostgreSQL 16, plain SQL migrations |
| Payments for short stays | Khalti and eSewa, connected to their test systems by default |
| Quality | ESLint, Prettier, the Node.js test runner, GitHub Actions |

## Architecture

```mermaid
flowchart TB
  web["client<br/>React website<br/>Three.js tours"]
  api["server<br/>Express API<br/>Socket.IO chat"]
  shared["shared<br/>constants, endpoints,<br/>common rules"]
  db[("PostgreSQL")]
  files["Photos and<br/>3D models"]
  services["Khalti, eSewa, email,<br/>OpenStreetMap"]

  web <-->|"REST and live events"| api
  shared -.- web
  shared -.- api
  api --> db
  api --> files
  api --> services
```

The project is one repository with three npm workspaces:

```
3d-realestate/
├── client/          the website
│   └── src/
│       ├── pages/         one folder per screen
│       ├── components/    shared interface parts
│       ├── services/      the only place that calls the API
│       └── styles/        global styles and colours
├── server/          the API
│   ├── src/modules/       one folder per feature: routes, controller, service
│   ├── db/migrations/     the database tables as SQL
│   └── test/              API tests
├── shared/          values and rules that both sides use
├── scripts/         tools for 3D files and project setup
└── docs/            guides, API reference, user manual
```

## Getting started

**You need** Node.js 22 or newer, Git and PostgreSQL 16.

1. Get the code and install the packages

   ```bash
   git clone https://github.com/ashut000sh/3d-realestate.git
   cd 3d-realestate
   npm install
   ```

2. Create the settings files

   ```bash
   cp client/.env.example client/.env
   cp server/.env.example server/.env
   ```

   Open `server/.env` and set `DATABASE_URL` to your PostgreSQL password and `JWT_SECRET` to a long random text.

3. Prepare the database and the 3D models

   ```bash
   createdb -U postgres realestate
   npm run db:migrate -w server
   npm run db:seed        # fills the database, and empties every table first
   npm run tours:get      # downloads the 3D homes (more than 1 GB)
   ```

4. Start the website and the API

   ```bash
   npm run dev
   ```

   The website opens at <http://localhost:5173>, the API at <http://localhost:4000>.

[docs/SETUP.md](docs/SETUP.md) has the full guide with the accounts to log in and solutions to common problems.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | starts the website and the API |
| `npm run build` | builds the website for production |
| `npm run lint` | checks the code with ESLint |
| `npm run format:check` | checks the formatting (`npm run format` corrects it) |
| `npm test` | tests the shared rules |
| `npm run test:server` | tests the API on its own temporary database |
| `npm run db:migrate -w server` | brings the database up to date |

## Documentation

| Guide | Content |
|---|---|
| [User manual](docs/USER-MANUAL.md) | how to use Aawas, for buyers, sellers and the team |
| [Setup](docs/SETUP.md) | installation, step by step |
| [API](docs/API.md) | every endpoint: what you send, what you get back |
| [Database](docs/DATABASE.md) | tables and how they belong together |
| [3D pipeline](docs/3D-PIPELINE.md) | from the scan to the finished tour |
| [Conventions](docs/CONVENTIONS.md) | naming, and where code goes |
| [Git workflow](docs/GIT-WORKFLOW.md) | branches, commits and pull requests |
| [Where to look](docs/WHERE-TO-LOOK.md) | which folder belongs to which function |

## Contributing

Every change comes from its own branch and a pull request into `dev`. GitHub asks the owner of the files for a
review, and the automatic checks (ESLint, Prettier and the build) have to pass. The details are in the
[Git workflow](docs/GIT-WORKFLOW.md).

## Team

| Name | Responsibility |
|---|---|
| Ashutosh Ghimire | Team lead, 3D tours, admin screens |
| Simon Khatri | Frontend: accounts and chat, technical documentation |
| Nirmal Yadav | Frontend: marketplace, report documentation |
| Ashutosh Karki | Backend: accounts and listings, GitHub |
| Purshottam Yadav | Backend: scans, bookings, chat and admin, database |

[docs/TEAM.md](docs/TEAM.md) lists who owns which screens and modules.

## Homes and credits

The homes in this repository were modelled in Blender for this project. They are not scans of real properties.
Many of their materials, plants and objects come from [Poly Haven](https://polyhaven.com) (CC0). Maps and nearby
places use data from [OpenStreetMap](https://www.openstreetmap.org/copyright). All sources of the photos are in
[docs/PHOTO-CREDITS.md](docs/PHOTO-CREDITS.md).
