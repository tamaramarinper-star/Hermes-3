import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-indigo focus-visible:ring-offset-2 disabled:opacity-60 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary: "bg-brand-gradient text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 active:brightness-95",
        secondary: "border border-surface-line bg-white text-ink hover:bg-surface-soft",
        ghost: "text-ink-soft hover:bg-surface-soft",
      },
      size: {
        md: "h-11 px-4 text-[15px]",
        lg: "h-[52px] px-5 text-base w-full",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
