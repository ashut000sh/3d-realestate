import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { safeHeaders } from "./middleware/headers.js";
import { site } from "./middleware/site.js";
import authRoutes from "./modules/auth/auth.routes.js";
import listingsRoutes from "./modules/listings/listings.routes.js";
import scansRoutes from "./modules/scans/scans.routes.js";
import bookingsRoutes from "./modules/bookings/bookings.routes.js";
import chatRoutes from "./modules/chat/chat.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import savedRoutes from "./modules/saved/saved.routes.js";
import nearbyRoutes from "./modules/nearby/nearby.routes.js";
import statsRoutes from "./modules/stats/stats.routes.js";
import shareRoutes from "./modules/share/share.routes.js";
import walkingRoutes from "./modules/walking/walking.routes.js";
import notificationsRoutes from "./modules/notifications/notifications.routes.js";
import reportsRoutes from "./modules/reports/reports.routes.js";
import paymentsRoutes from "./modules/payments/payments.routes.js";
import savedSearchesRoutes from "./modules/saved-searches/saved-searches.routes.js";
import stillAvailableRoutes from "./modules/still-available/still-available.routes.js";
import contactRoutes from "./modules/contact/contact.routes.js";

export const app = express();

app.disable("x-powered-by");
if (env.TRUST_PROXY) app.set("trust proxy", env.TRUST_PROXY);

app.use(safeHeaders);
app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json());

// Uploaded files: listing photos (/uploads/listings/...) and 3D tours (/uploads/tours/...)
app.use("/uploads", express.static(env.UPLOADS_DIR));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// One line per module. Each module lives in src/modules/<name>/.
app.use(authRoutes);
app.use(listingsRoutes);
app.use(scansRoutes);
app.use(bookingsRoutes);
app.use(chatRoutes);
app.use(adminRoutes);
app.use(savedRoutes);
app.use(nearbyRoutes);
app.use(statsRoutes);
app.use(shareRoutes); // /share/... link-preview pages (HTML)
app.use(walkingRoutes);
app.use(notificationsRoutes);
app.use(reportsRoutes);
app.use(paymentsRoutes);
app.use(savedSearchesRoutes);
app.use(stillAvailableRoutes);
app.use(contactRoutes);

if (env.SITE_DIR) app.use(site(env.SITE_DIR));

app.use((req, res) => res.status(404).json({ error: `No route: ${req.method} ${req.path}` }));
app.use(errorHandler);
