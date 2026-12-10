export default function Loading() {
  return (
    <div className="workspace-container" role="status">
      <span className="sr-only">Loading research workspace</span>
      <div className="h-[340px] animate-pulse rounded-[24px] bg-rail" aria-hidden="true" />
    </div>
  );
}
