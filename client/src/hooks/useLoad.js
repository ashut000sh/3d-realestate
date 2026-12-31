// Loads what a page shows and keeps track of loading, errors and "Try again".
//   const bookings = useLoad(() => getAllBookings(status), status);
//   bookings.data            null until it is there
//   bookings.loading         true while waiting for the first answer
//   bookings.error           the message, or ""
//   bookings.reload()        ask again (what is on the screen stays until the answer comes)
//   bookings.setData(change) after saving something: change(oldData) -> newData
// key: what the data depends on (a tab, an id). When it changes, the data is loaded again.
import { useCallback, useEffect, useState } from "react";

const EMPTY = { key: null, data: null, error: "" };

export function useLoad(load, key = "") {
  const [state, setState] = useState(EMPTY);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => !cancelled && setState({ key, data, error: "" }))
      .catch((err) => !cancelled && setState({ key, data: null, error: err.message }));
    return () => {
      cancelled = true;
    };
    // `load` is a new function on every render; `key` says when it asks for something else
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const reload = useCallback(() => {
    setState((s) => (s.error ? EMPTY : s)); // after an error: show "loading" again
    setVersion((v) => v + 1);
  }, []);
  const setData = useCallback((change) => setState((s) => ({ ...s, data: change(s.data) })), []);

  // The answer for another tab doesn't count
  const { data, error } = state.key === key ? state : EMPTY;
  return { data, error, loading: data === null && !error, reload, setData };
}
