// Screen:    Chat
// URL:       ROUTES.CHAT  ("/chat", open one with ?c=<conversationId>)
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: 10 Chat
// Job:       Conversation list + message thread. REST for history, Socket.IO for live messages.
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ROLES } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import EmptyState, { ErrorState } from "../../components/EmptyState.jsx";
import { RowsSkeleton, Skeleton } from "../../components/Loader.jsx";
import Notice from "../../components/Notice.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import {
  countUnread,
  onConversationsChecked,
  showUnreadCount,
} from "../../hooks/useUnreadCount.js";
import { getConversations, getMessages } from "../../services/chat.service.js";
import ConversationList from "./ConversationList.jsx";
import Thread from "./Thread.jsx";
import ThreadSkeleton from "./ThreadSkeleton.jsx";
import { useChatSocket } from "./useChatSocket.js";

const PAGE_SIZE = 30; // the server sends 30 messages per page
const OFFLINE_AFTER_MS = 3000; // a short break is not worth a warning

export default function Chat() {
  usePageTitle("Messages");
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = Number(searchParams.get("c")) || null;

  const {
    data: conversations, // null while loading
    error: listError,
    reload,
    setData: setConversations,
  } = useLoad(getConversations);
  // { [conversationId]: { items, hasMore, loadingOlder } or { error } }
  const [threads, setThreads] = useState({});
  const [typingIn, setTypingIn] = useState({}); // { [conversationId]: true }
  const [problem, setProblem] = useState(""); // a message that was not sent or loaded
  const selectedRef = useRef(selectedId);
  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  const typingTimers = useRef({});
  const lastTypingSent = useRef(0);

  const { connected, joinAll, markRead, send, sendTyping } = useChatSocket({
    onMessage(message) {
      const fromOther = message.senderId !== user.id;
      // Open, but in a tab behind others: nobody has seen it yet
      const isSeen = selectedRef.current === message.conversationId && !document.hidden;
      if (fromOther && isSeen) markRead(message.conversationId);
      setThreads((all) => {
        const thread = all[message.conversationId];
        if (!thread?.items || thread.items.some((m) => m.id === message.id)) return all;
        return {
          ...all,
          [message.conversationId]: { ...thread, items: [...thread.items, message] },
        };
      });
      setConversations((list) => {
        if (!list) return list;
        const found = list.find((c) => c.id === message.conversationId);
        if (!found) return list;
        const updated = {
          ...found,
          lastMessage: { body: message.body, createdAt: message.createdAt },
          unreadCount: fromOther && !isSeen ? found.unreadCount + 1 : found.unreadCount,
        };
        // Newest conversation first
        return [updated, ...list.filter((c) => c.id !== found.id)];
      });
      setTypingIn((all) => ({ ...all, [message.conversationId]: false }));
    },
    onTyping({ conversationId, userId }) {
      if (userId === user.id) return;
      setTypingIn((all) => ({ ...all, [conversationId]: true }));
      clearTimeout(typingTimers.current[conversationId]);
      typingTimers.current[conversationId] = setTimeout(
        () => setTypingIn((all) => ({ ...all, [conversationId]: false })),
        3000,
      );
    },
    onError: setProblem,
  });

  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (connected) return undefined;
    const timer = setTimeout(() => setOffline(true), OFFLINE_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setOffline(false);
    };
  }, [connected]);

  // Someone wrote for the first time: the socket only knows the conversations this page joined
  useEffect(
    () =>
      onConversationsChecked((items) =>
        setConversations((list) => {
          const added = items.filter((c) => !list?.some((known) => known.id === c.id));
          return list && added.length ? [...added, ...list] : list;
        }),
      ),
    [setConversations],
  );

  // The number in the menu is always the sum of the numbers in this list
  const unread = conversations ? countUnread(conversations) : null;
  useEffect(() => {
    if (unread !== null) showUnreadCount(unread);
  }, [unread]);

  // Join every conversation once both the list and the socket are ready
  const idsKey = conversations?.map((c) => c.id).join(",") ?? "";
  useEffect(() => {
    if (connected && idsKey) joinAll(idsKey.split(",").map(Number));
  }, [connected, idsKey, joinAll]);

  // History for the open conversation (newest page)
  const hasThread = selectedId ? Boolean(threads[selectedId]) : true;
  useEffect(() => {
    if (!selectedId || hasThread) return undefined;
    let cancelled = false;
    getMessages(selectedId)
      .then((items) => {
        if (cancelled) return;
        setThreads((all) => ({
          ...all,
          [selectedId]: { items, hasMore: items.length === PAGE_SIZE },
        }));
      })
      .catch(
        (err) =>
          !cancelled && setThreads((all) => ({ ...all, [selectedId]: { error: err.message } })),
      );
    return () => {
      cancelled = true;
    };
  }, [selectedId, hasThread]);

  // The open conversation is read as soon as it is on the screen, the others stay unread
  const isShown = Boolean(selectedId && threads[selectedId]?.items);
  const hasUnread = conversations?.some((c) => c.id === selectedId && c.unreadCount > 0);
  useEffect(() => {
    if (!isShown || !hasUnread) return undefined;
    const read = () => {
      if (document.hidden) return; // wait until this tab is in front again
      markRead(selectedId);
      setConversations((list) =>
        list.map((c) => (c.id === selectedId ? { ...c, unreadCount: 0 } : c)),
      );
    };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [selectedId, isShown, hasUnread, markRead, setConversations]);

  async function loadOlder() {
    const thread = threads[selectedId];
    if (!thread?.items.length) return;
    setThreads((all) => ({ ...all, [selectedId]: { ...thread, loadingOlder: true } }));
    try {
      const older = await getMessages(selectedId, thread.items[0].id);
      setThreads((all) => ({
        ...all,
        [selectedId]: {
          items: [...older, ...all[selectedId].items],
          hasMore: older.length === PAGE_SIZE,
          loadingOlder: false,
        },
      }));
    } catch (err) {
      setProblem(err.message);
      setThreads((all) => ({ ...all, [selectedId]: { ...all[selectedId], loadingOlder: false } }));
    }
  }

  const select = (id) => setSearchParams(id ? { c: String(id) } : {});

  function handleTyping() {
    // At most one "typing" event every 2 seconds
    if (Date.now() - lastTypingSent.current > 2000) {
      lastTypingSent.current = Date.now();
      sendTyping(selectedId);
    }
  }

  if (listError || conversations?.length === 0) {
    return (
      <main className="page">
        <PageHeader title="Messages" />
        {listError ? (
          <ErrorState title="Your messages could not be loaded" text={listError} onRetry={reload} />
        ) : (
          <EmptyState
            icon="chat"
            title="You have no messages yet"
            text={
              user.role === ROLES.SELLER
                ? "When someone writes to you about one of your homes, you answer here."
                : "Open a home and press “Message the seller” to ask a question. The answer comes here."
            }
            action={user.role !== ROLES.SELLER && <Button to={ROUTES.SEARCH}>Explore homes</Button>}
          />
        )}
      </main>
    );
  }

  const selected = conversations?.find((c) => c.id === selectedId);
  const unknown = Boolean(conversations && selectedId && !selected); // an old or wrong link
  const threadOpen = Boolean(selectedId) && !unknown; // phones show the list or one conversation

  return (
    <main className="mx-auto flex h-[calc(100dvh-var(--spacing-header))] min-h-96 w-full max-w-[96rem] flex-col px-2 pb-2 sm:px-3 sm:pb-3 lg:px-4 lg:pb-4">
      {/* Phones hide the list, and the page's title with it */}
      {threadOpen && <h1 className="sr-only md:hidden">Messages</h1>}
      {(problem || unknown) && (
        <Notice
          tone="danger"
          className="mb-3"
          action={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => (unknown ? select(null) : setProblem(""))}
            >
              Close
            </Button>
          }
        >
          {problem || "This conversation was not found."}
        </Notice>
      )}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 overflow-hidden rounded-hero bg-surface shadow-soft ring-1 ring-ink/5 md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[25rem_minmax(0,1fr)]">
        <div
          className={`min-h-0 md:border-r md:border-border ${threadOpen ? "max-md:hidden" : ""}`}
        >
          {conversations ? (
            <ConversationList
              conversations={conversations}
              selectedId={selectedId}
              onSelect={select}
            />
          ) : (
            <div role="status">
              <div className="p-4 pt-6 lg:p-6 lg:pb-3">
                <h1 className="page-title-sm">Messages</h1>
                <Skeleton className="mt-4 h-12" />
              </div>
              <span className="sr-only">Loading your messages</span>
              <RowsSkeleton plain rows={5} />
            </div>
          )}
        </div>

        <div className={`min-h-0 ${threadOpen ? "" : "max-md:hidden"}`}>
          {selected && (
            <Thread
              key={selected.id}
              conversation={selected}
              thread={threads[selected.id]}
              myId={user.id}
              typing={typingIn[selected.id]}
              connected={connected}
              offline={offline}
              onSend={(body) => send(selected.id, body)}
              onTyping={handleTyping}
              onLoadOlder={loadOlder}
              onRetry={() => setThreads((all) => ({ ...all, [selected.id]: undefined }))}
              onBack={() => select(null)}
            />
          )}
          {!selected && threadOpen && (
            <div className="px-4 sm:px-6">
              <ThreadSkeleton />
            </div>
          )}
          {conversations && !threadOpen && (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                plain
                icon="chat"
                title="Choose a conversation"
                text="Your messages with that person show here."
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
