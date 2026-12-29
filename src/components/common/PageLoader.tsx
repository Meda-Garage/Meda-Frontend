export default function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen flex items-center justify-center bg-background"
    >
      <p className="text-muted-foreground text-sm">Loading...</p>
    </div>
  );
}
