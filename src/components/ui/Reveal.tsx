"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Scroll ilə açılan bölmə/element.
 *
 * `prefers-reduced-motion` aktiv olduqda animasiya müddəti sıfırlanır. Element
 * ağacı serverdə və klientdə eyni qalır — əks halda hydration zamanı serverin
 * `opacity: 0` stili silinmir və məzmun görünməz qalır.
 */

const EASE_LUX = [0.22, 1, 0.36, 1] as const;

export function Reveal({
  children,
  className,
  delay = 0,
  y = 28,
  once = true,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  once?: boolean;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "-40px" }}
      transition={reduced ? { duration: 0 } : { duration: 0.8, delay, ease: EASE_LUX }}
    >
      {children}
    </motion.div>
  );
}

const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const instantParent: Variants = { hidden: {}, show: {} };

const staggerChild: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_LUX } },
};

const instantChild: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0 } },
};

/** Siyahı üçün pilləli açılış. Uşaq elementlər <RevealItem> ilə sarınır. */
export function RevealGroup({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      variants={reduced ? instantParent : staggerParent}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();

  return (
    <motion.div className={className} variants={reduced ? instantChild : staggerChild}>
      {children}
    </motion.div>
  );
}

/** Maskadan yuxarı qalxan başlıq sətri (səhifə açılışında) */
export function RevealLine({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <span className="reveal-mask">
      <motion.span
        className={cn("block", className)}
        initial={{ y: "110%", opacity: 0 }}
        animate={{ y: "0%", opacity: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.9, delay, ease: EASE_LUX }}
      >
        {children}
      </motion.span>
    </span>
  );
}
