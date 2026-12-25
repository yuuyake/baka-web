import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-surface",
        className,
      )}
    />
  );
}

export function SkeletonCircle({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-full bg-surface",
        className,
      )}
    />
  );
}

export function SkeletonText({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-4 rounded-md bg-surface animate-pulse" style={{ width: i === count - 1 ? "60%" : "100%" }} />
      ))}
    </div>
  );
}
