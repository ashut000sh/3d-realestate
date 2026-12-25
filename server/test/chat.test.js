// Messages stay unread until the person opens the conversation. Run: npm run test:server
// The socket here is a stand-in: the code that answers the events is called without a network.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { ROLES, SOCKET_EVENTS } from "@realestate/shared";
import { startTestApi } from "./testApi.js";

let api, seller, buyer, stranger, conversationId, registerChatSocket;

before(async () => {
  api = await startTestApi("chat");
  ({ registerChatSocket } = await import("../src/modules/chat/chat.socket.js"));
  seller = await api.addUser(ROLES.SELLER);
  buyer = await api.addUser(ROLES.BUYER);
  stranger = await api.addUser(ROLES.BUYER);
  const { rows } = await api.db.query(
    `WITH home AS (
       INSERT INTO listings (seller_id, title, type, status, price, district)
       VALUES ($1, 'Test house', 'sale', 'live', 100, 'Lalitpur') RETURNING id)
     INSERT INTO conversations (listing_id, buyer_id, seller_id)
     SELECT id, $2, $1 FROM home RETURNING id`,
    [seller.id, buyer.id],
  );
  conversationId = rows[0].id;
  await api.db.query(
    "INSERT INTO messages (conversation_id, sender_id, body) VALUES ($1, $2, 'One'), ($1, $2, 'Two')",
    [conversationId, seller.id],
  );
});
after(() => api.stop());

// Sends one event as this user and gives back the error it was answered with, if any
async function emit(user, event) {
  const handlers = {};
  const errors = [];
  registerChatSocket({
    use() {},
    on: (_, connect) =>
      connect({
        data: { user },
        on: (name, handler) => (handlers[name] = handler),
        emit: (name, payload) => name === SOCKET_EVENTS.ERROR && errors.push(payload.error),
        join() {},
      }),
  });
  await handlers[event]({ conversationId });
  return errors[0];
}
const unread = async (user) =>
  (await api.call("GET", "/api/chat/conversations", { as: user })).body.items[0].unreadCount;

describe("unread messages", () => {
  test("listening to a conversation does not read it", async () => {
    assert.equal(await emit(buyer, SOCKET_EVENTS.JOIN_CONVERSATION), undefined);
    assert.equal(await unread(buyer), 2);
  });
  test("nobody else can mark it as read", async () => {
    assert.ok(await emit(stranger, SOCKET_EVENTS.READ_CONVERSATION));
    assert.equal(await unread(buyer), 2);
  });
  test("opening it does", async () => {
    assert.equal(await emit(buyer, SOCKET_EVENTS.READ_CONVERSATION), undefined);
    assert.equal(await unread(buyer), 0);
  });
});
