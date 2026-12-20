import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold text-sm transition disabled:opacity-50 disabled:pointer-events-none hover:-translate-y-0.5",
  {
    variants: {
      variant: {
        default: "bg-[#292524] text-white hover:bg-stone-700",
        accent: "bg-[#F59E0B] text-stone-950 hover:bg-amber-400",
        outline: "border border-[#ebdcc2] bg-white hover:bg-amber-50",
        ghost: "hover:bg-amber-100",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, className }))}
      {...props}
    />
  );
}
