// Socket.IO event names for live chat. Client emits/listens with these, server too.
export const SOCKET_EVENTS = {
  JOIN_CONVERSATION: "chat:join", // client -> server  { conversationId }
  READ_CONVERSATION: "chat:read", // client -> server  { conversationId }: the user has it open
  SEND_MESSAGE: "chat:send", // client -> server  { conversationId, body }
  NEW_MESSAGE: "chat:new", // server -> client  Message
  TYPING: "chat:typing", // both ways         { conversationId, userId }
  ERROR: "chat:error", // server -> client  { error }
};

// "Walk together": two people in the same 3D tour at the same time. Its own namespace beside the chat,
// because a guest needs no account there, only the code from the link and a name.
export const TOGETHER_NAMESPACE = "/together";
export const TOGETHER_EVENTS = {
  START: "together:start", // client -> server  { listingId, name } -> { code, you, people, time }
  JOIN: "together:join", //   client -> server  { code, name } -> { listingId, you, people, time }
  PEOPLE: "together:people", // server -> client  { people: [{ id, name }] }
  POSE: "together:pose", //   both ways         { p: [x, y, z], d: [x, y, z], mode, spot }: where one stands and looks
  TIME: "together:time", //   both ways         { time }: the time of day, the same for both
  POINT: "together:point", // both ways         { p: [x, y, z] }: "look here"
  MESSAGE: "together:message", // both ways     { text } -> { from, name, text }
  LEAVE: "together:leave", // client -> server
};
export const TOGETHER_LIMITS = {
  PEOPLE: 2,
  NAME: 24, // letters
  MESSAGE: 240, // letters
  POSES_PER_SECOND: 10,
  HOURS: 2, // then the link stops working
};
export const TOGETHER_MODE = { OUTSIDE: "outside", WALK: "walk", PANO: "pano" };
