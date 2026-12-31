// "Walk together": the live connection of two people in one 3D tour (server/src/modules/together).
//   const together = useTogether({ onPose, onTime, onPoint });
//   together.start(listingId, name, time) or together.join(code, name)
//   together: { status: "off" | "connecting" | "on" | "lost", code, you, people, messages, error }
// It connects only when somebody starts or joins a walk, and comes back by itself after a lost connection.
import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { TOGETHER_EVENTS as EVENTS, TOGETHER_NAMESPACE } from "@realestate/shared";
import { API_URL } from "../../utils/apiUrl.js";

const OFF = { status: "off", code: null, you: null, people: [], messages: [], error: "" };
const ANSWER_MS = 8000;

export function useTogether({ onPose, onTime, onPoint }) {
  const [state, setState] = useState(OFF);
  const socketRef = useRef(null);
  const walk = useRef(null); // { code, name } of the walk one is in
  const handlers = useRef({});
  useEffect(() => {
    handlers.current = { onPose, onTime, onPoint };
  });

  const stop = useCallback((error = "") => {
    walk.current = null;
    socketRef.current?.disconnect();
    socketRef.current = null;
    setState({ ...OFF, error });
  }, []);
  useEffect(() => () => socketRef.current?.disconnect(), []);

  // first: the event and what goes with it; after a lost connection one joins the same walk again
  const enter = useCallback(
    (event, payload) => {
      socketRef.current?.disconnect();
      setState({ ...OFF, status: "connecting" });
      const socket = io(`${API_URL}${TOGETHER_NAMESPACE}`, {
        transports: ["websocket"],
        forceNew: true,
      });
      socketRef.current = socket;
      const mine = () => socketRef.current === socket;

      socket.on("connect", async () => {
        const again = walk.current;
        const answer = await socket
          .timeout(ANSWER_MS)
          .emitWithAck(again ? EVENTS.JOIN : event, again ?? payload)
          .catch(() => ({ error: "No answer from the server. Please try again." }));
        if (!mine()) return;
        if (answer.error) {
          stop(answer.error);
          return;
        }
        walk.current = { code: answer.code, name: payload.name };
        setState((now) => ({
          ...now,
          status: "on",
          code: answer.code,
          you: answer.you,
          people: answer.people,
          error: "",
        }));
        handlers.current.onTime?.(answer.time);
      });
      socket.on("connect_error", () => {
        if (mine() && !walk.current) stop("The connection did not work. Please try again.");
      });
      socket.on("disconnect", (reason) => {
        if (!mine()) return;
        if (reason === "io server disconnect") stop("This walk has ended.");
        else setState((now) => ({ ...now, status: "lost" }));
      });
      socket.on(EVENTS.PEOPLE, ({ people }) => setState((now) => ({ ...now, people })));
      socket.on(EVENTS.MESSAGE, (message) =>
        setState((now) => ({
          ...now,
          messages: [
            ...now.messages.slice(-49),
            { ...message, key: `${message.from}-${performance.now()}` },
          ],
        })),
      );
      socket.on(EVENTS.POSE, (pose) => handlers.current.onPose?.(pose));
      socket.on(EVENTS.TIME, ({ time }) => handlers.current.onTime?.(time));
      socket.on(EVENTS.POINT, ({ p }) => handlers.current.onPoint?.(p));
    },
    [stop],
  );

  const start = useCallback(
    (listingId, name, time) => enter(EVENTS.START, { listingId, name, time }),
    [enter],
  );
  const join = useCallback((code, name) => enter(EVENTS.JOIN, { code, name }), [enter]);
  const leave = useCallback(() => {
    socketRef.current?.emit(EVENTS.LEAVE);
    stop();
  }, [stop]);
  const sendPose = useCallback((pose) => socketRef.current?.volatile.emit(EVENTS.POSE, pose), []);
  const sendTime = useCallback((time) => socketRef.current?.emit(EVENTS.TIME, { time }), []);
  const sendPoint = useCallback((p) => socketRef.current?.emit(EVENTS.POINT, { p }), []);
  const sendMessage = useCallback((text) => socketRef.current?.emit(EVENTS.MESSAGE, { text }), []);

  return { ...state, start, join, leave, sendPose, sendTime, sendPoint, sendMessage };
}
