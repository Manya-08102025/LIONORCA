import React from 'react'
import { motion } from 'framer-motion'

/**
 * ScrollReveal
 * High-end editorial scroll-reveal component powered by Framer Motion.
 * Standardized fluid/pop-up transition applied across all headings & animated elements.
 * Continuous scroll replay via once: false and safe viewport thresholds.
 */
export default function ScrollReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.7,
  y = 24,
  style = {},
  once = false,
  amount = 0.15,
  margin = '0px 0px -40px 0px',
  animation, // destructure to prevent unknown DOM attribute warnings
  ...props
}) {
  // Convert milliseconds if passed (e.g. 850ms -> 0.85s) to prevent frozen opacity
  const durationSec = typeof duration === 'number' ? (duration > 5 ? duration / 1000 : duration) : 0.7
  const delaySec = typeof delay === 'number' ? (delay > 5 ? delay / 1000 : delay) : 0

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount, margin }}
      transition={{
        duration: durationSec,
        delay: delaySec,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
      style={style}
      {...props}
    >
      {children}
    </motion.div>
  )
}
