import * as React from "react";
import { cn } from "@/lib/utils";
import { AvatarProps } from "@/types";

export function Avatar({ src, className, ...props }: AvatarProps) {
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
