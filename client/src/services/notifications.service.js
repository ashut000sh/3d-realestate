import { API, buildPath } from "@realestate/shared";
import { request } from "./api.js";

// -> { notifications: Notification[], unread: number }
export const getNotifications = () => request("GET", API.NOTIFICATIONS.LIST);
export const markNotificationRead = (id) =>
  request("POST", buildPath(API.NOTIFICATIONS.READ_ONE, { id })).then((d) => d.notification);
export const markAllNotificationsRead = () => request("POST", API.NOTIFICATIONS.READ_ALL);
