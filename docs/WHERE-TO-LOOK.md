# Where to look

Something is broken, or you want to change it? This page shows where each function lives.
Frontend paths start in `client/src/`, backend paths in `server/src/`.

| Function | Frontend | Backend |
|---|---|---|
| Sign up, log in, email code | `pages/Signup/` · `pages/Login/` · `pages/Otp/` · `services/auth.service.js` | `modules/auth/` |
| Loading screen | `pages/Splash/` · `components/Loader.jsx` | none |
| Search and listings | `pages/Search/` · `pages/Listing/` · `services/listings.service.js` | `modules/listings/` |
| 3D tour | `pages/Tour/` | `modules/scans/` (upload) |
| Scan requests | `pages/ScanRequest/` · `services/scans.service.js` | `modules/scans/` |
| Bookings | `pages/Booking/` · `services/bookings.service.js` | `modules/bookings/` |
| Payments for short stays | `pages/PaymentReturn/` · `services/payments.service.js` | `modules/payments/` |
| Chat | `pages/Chat/` · `services/chat.service.js` | `modules/chat/` |
| Admin | `pages/AdminDashboard/` · `services/admin.service.js` | `modules/admin/` |
| Styling on every page | `styles/index.css` | none |
| Styling on one page | the folder of that page | none |
| Every API call fails | `services/api.js` · `client/.env` | `app.js` · `server/.env` |
| The wrong screen or "not found" opens | `constants/routes.js` · `App.jsx` | none |

The first lines of each file say what it does. [TEAM.md](TEAM.md) shows who owns which area: ask that person first.
