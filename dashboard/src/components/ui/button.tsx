import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

// shadcn/ui Radix button, styled with the studio's shared tokens.
const buttonVariants = cva("button", {
  variants: { variant: { primary: "primary", secondary: "", danger: "danger" } },
  defaultVariants: { variant: "secondary" },
});

export function Button({ asChild, className, variant, ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component data-slot="button" className={buttonVariants({ variant, className })} {...props} />;
}
