// Grey blocks in the shape of messages, while a conversation is loading
import { Skeleton } from "../../components/Loader.jsx";

export default function ThreadSkeleton() {
  return (
    <div role="status" className="space-y-4 py-4">
      <span className="sr-only">Loading the messages</span>
      <Skeleton className="h-16 w-2/3" />
      <Skeleton className="ml-auto h-16 w-1/2" />
      <Skeleton className="h-16 w-3/5" />
    </div>
  );
}
