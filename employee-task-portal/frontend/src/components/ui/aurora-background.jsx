import { cn } from "@/lib/utils";
import React from "react";

/**
 * AuroraBackground
 *
 * Full-viewport animated aurora gradient background.
 * Wrap any page content inside this component to get
 * the animated northern-lights effect behind it.
 *
 * Props:
 *   className         – extra classes on the outer div
 *   showRadialGradient – fade the aurora toward the top-right (default: true)
 *   children          – page content rendered on top of the aurora
 */
export const AuroraBackground = ({
  className,
  children,
  showRadialGradient = true,
  ...props
}) => {
  return (
    <div
      className={cn(
        "relative w-full min-h-screen bg-white dark:bg-[#05070b] text-[#09090b] dark:text-white transition-colors duration-200",
        className
      )}
      {...props}
    >
      {/* Fixed aurora layer — stays behind all content while scrolling */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div
          className={cn(
            `
            [--white-gradient:repeating-linear-gradient(100deg,var(--white)_0%,var(--white)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--white)_16%)]
            [--dark-gradient:repeating-linear-gradient(100deg,var(--black)_0%,var(--black)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--black)_16%)]
            [--aurora:repeating-linear-gradient(100deg,var(--blue-600)_10%,var(--blue-300)_15%,var(--blue-200)_20%,var(--blue-400)_25%,var(--blue-500)_30%)]
            [background-image:var(--white-gradient),var(--aurora)]
            dark:[background-image:var(--dark-gradient),var(--aurora)]
            [background-size:300%,_200%]
            [background-position:50%_50%,50%_50%]
            filter blur-[10px] invert dark:invert-0
            after:content-[''] after:absolute after:inset-0 after:[background-image:var(--white-gradient),var(--aurora)]
            after:dark:[background-image:var(--dark-gradient),var(--aurora)]
            after:[background-size:200%,_100%]
            after:animate-aurora after:[background-attachment:fixed] after:mix-blend-difference
            pointer-events-none
            absolute -inset-[10px] opacity-40 dark:opacity-35 will-change-transform`,
            showRadialGradient &&
              `[mask-image:radial-gradient(ellipse_at_100%_0%,black_10%,var(--transparent)_70%)]`
          )}
        />
      </div>

      {/* Page content sits above the aurora */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};
