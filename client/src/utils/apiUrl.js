// The address of the API server. VITE_API_URL in client/.env; "same" means the website and the API
// have one address (the server serves the built website itself, see SITE_DIR in server/.env.example).
const configured = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const API_URL = configured === "same" ? window.location.origin : configured;
