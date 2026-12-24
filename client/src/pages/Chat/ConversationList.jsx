// Left side of the messages: every conversation, the newest first, and a box to find one
import { useState } from "react";
import Avatar from "../../components/Avatar.jsx";
import Icon from "../../components/Icon.jsx";
import Input from "../../components/Input.jsx";
import NavCount from "../../components/NavCount.jsx";
import { shortWhen } from "./chatDates.js";

export default function ConversationList({ conversations, selectedId, onSelect }) {
  const [filter, setFilter] = useState("");
  const words = filter.trim().toLowerCase();
  const shown = conversations.filter(
    ({ otherUser, listing }) =>
      otherUser.fullName.toLowerCase().includes(words) ||
      listing.title.toLowerCase().includes(words),
  );

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-4 pt-6 lg:p-6 lg:pt-8">
        <h1 className="page-title-sm">Messages</h1>
        <Input
          type="search"
          name="find-conversation"
          icon="search"
          aria-label="Search people or homes"
          placeholder="Search people or homes"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="mt-5"
        />
      </div>
      {shown.length === 0 && (
        <p role="status" className="px-4 py-8 text-center text-muted">
          No conversation matches “{filter.trim()}”.
        </p>
      )}
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {shown.map(({ id, otherUser, listing, lastMessage, unreadCount }) => (
          <li key={id} className="border-b border-border">
            <button
              type="button"
              onClick={() => onSelect(id)}
              aria-current={id === selectedId || undefined}
              className={`flex w-full gap-4 p-4 text-left lg:px-6 lg:py-5 transition-colors -outline-offset-2 ${
                id === selectedId ? "bg-primary-soft" : "hover:bg-subtle"
              }`}
            >
              <Avatar
                name={otherUser.fullName}
                className={id === selectedId ? "bg-surface!" : ""}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{otherUser.fullName}</span>
                  {otherUser.sellerVerified && (
                    <span className="text-success">
                      <Icon name="shieldCheck" className="h-4 w-4" />
                      <span className="sr-only">Verified seller</span>
                    </span>
                  )}
                  <span className="ml-auto shrink-0 text-xs text-muted">
                    {shortWhen(lastMessage?.createdAt)}
                  </span>
                </span>
                <span className="block truncate text-sm text-muted">{listing.title}</span>
                <span className="mt-1 flex items-center justify-between gap-2">
                  <span className={`truncate text-sm ${unreadCount > 0 ? "font-semibold" : ""}`}>
                    {lastMessage?.body ?? "No messages yet"}
                  </span>
                  <NavCount kind="unread" counts={{ unread: unreadCount }} />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
