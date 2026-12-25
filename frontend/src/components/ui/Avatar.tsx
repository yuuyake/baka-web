import { cn } from "@/lib/utils";

export function Avatar({ src, className, ...props }: { src?: string; className?: string; [key: string]: any }) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 overflow-hidden rounded-full",
        className,
      )}
      {...props}
    >
      {src ? <img src={src} alt="avatar" className="aspect-square h-full w-full object-cover" /> : null}
    </div>
  );
}
