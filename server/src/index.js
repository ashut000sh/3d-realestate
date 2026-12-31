// Starts the HTTP server, attaches Socket.IO (live chat, walking together) to it, starts the hourly check that asks
// sellers whether their homes are still available, and prepares the places near every home.
import { createServer } from "node:http";
import { Server } from "socket.io";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { registerChatSocket } from "./modules/chat/chat.socket.js";
import { startNearbyWarming } from "./modules/nearby/nearby.service.js";
import { startAvailabilityChecks } from "./modules/still-available/still-available.job.js";
import { registerTogetherSocket } from "./modules/together/together.socket.js";

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: env.CLIENT_URL } });
registerChatSocket(io);
registerTogetherSocket(io);

httpServer.listen(env.PORT, env.HOST || undefined, () => {
  console.log(`API running on http://localhost:${env.PORT}`);
  startAvailabilityChecks();
  startNearbyWarming();
});
