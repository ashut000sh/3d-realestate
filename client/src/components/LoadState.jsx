// The four states of something loaded with hooks/useLoad.js: waiting, failed, empty, there.
// <LoadState of={bookings} errorTitle="The bookings could not be loaded"
//            waiting={<Skeleton className="h-64" />} empty={<EmptyState title="No bookings yet" />}>
//   {(items) => <Table rows={items} ... />}
// </LoadState>
// plain: inside a Panel, which has a frame already.
import { ErrorState } from "./EmptyState.jsx";

export default function LoadState({ of, errorTitle, waiting, empty, plain, children }) {
  if (of.error) {
    return <ErrorState plain={plain} title={errorTitle} text={of.error} onRetry={of.reload} />;
  }
  if (of.loading) {
    return (
      <div role="status">
        <span className="sr-only">Loading</span>
        {waiting}
      </div>
    );
  }
  return empty && of.data.length === 0 ? empty : children(of.data);
}
