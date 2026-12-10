import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
import { clsx } from "clsx";

const variants = cva(
  "action inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:opacity-60",
  {
    variants: { variant: { default: "primary", outline: "secondary" } },
    defaultVariants: { variant: "default" },
  },
);

export function Button({
  asChild = false,
  className,
  variant,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      className={twMerge(clsx(variants({ variant }), className))}
      {...props}
    />
  );
}
