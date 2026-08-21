"use client";

import { motion } from "motion/react";
import { EASE } from "@/lib/motion";

/**
 * Page transition.
 *
 * `template.tsx` remounts on every navigation, which is exactly the hook a
 * route transition needs. The entrance is deliberately understated — a short
 * rise and fade — because a heavy transition between a catalogue and a product
 * page becomes tiresome by the fifth click.
 *
 * Only the enter half is animated. Exit animations in the App Router mean
 * holding the outgoing tree while the next route streams, which delays the new
 * page's first paint; a fast, clean entrance reads better than a symmetrical
 * transition that makes every navigation feel slower than it is.
 *
 * The transform resolves to `none` once settled, so it never becomes a
 * containing block for `position: fixed` descendants. Reduced motion is handled
 * globally in CSS.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.52, ease: EASE.outQuint }}
    >
      {children}
    </motion.div>
  );
}
