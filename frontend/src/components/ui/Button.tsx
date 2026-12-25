import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "ghost" | "accent";
  size?: "default" | "sm" | "lg";
  asChild?: boolean;
}

export function Button({ className, variant = "default", size = "default", asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? (React as any).Fragment : "button";
  const variants = {
    default: "bg-accent text-white hover:bg-accent-hover transition-colors",
    destructive: "bg-red-500 text-white hover:bg-red-600 transition-colors",
    outline: "border border-border bg-transparent hover:bg-surface transition-colors",
    ghost: "hover:bg-surface transition-colors",
    accent: "bg-accent text-white hover:bg-accent-hover transition-colors",
  };
  const sizes = {
    default: "h-10 px-4 py-2",
    sm: "h-8 px-3 text-sm",
    lg: "h-12 px-6 text-lg",
  };
  return (
    <Comp
      className={cn(
        "inline-flex items-center justify-center rounded-md font-medium text-sm transition-all duration-200",
        variants[variant],
        sizes[size],
        className,
      )}
      {...(asChild ? {} : props)}
    >
      {asChild && props.children}
    </Comp>
  );
}
