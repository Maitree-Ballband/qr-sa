"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import type { ComponentProps, ReactNode } from "react"

const ease = [0.22, 1, 0.36, 1] as const

type ButtonProps = ComponentProps<typeof motion.button> & { busy?: boolean }

export function QrsaButton({
  busy = false, disabled, children, type = "button", ...props
}: ButtonProps) {
  const reduce = useReducedMotion()
  return (
    <motion.button
      {...props}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy}
      whileHover={reduce || disabled || busy ? undefined : { y: -1 }}
      whileTap={reduce || disabled || busy ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.14, ease }}
    >
      {children}
    </motion.button>
  )
}

export function QrsaPanel({ children, interactive = false, className }: { children: ReactNode; interactive?: boolean; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduce || !interactive ? undefined : { y: -2 }}
      transition={{ duration: reduce ? 0 : 0.22, ease }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function QrsaPage({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.24, ease }}
    >
      {children}
    </motion.div>
  )
}

export function QrsaStagger({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="shown"
      variants={{
        hidden: {},
        shown: { transition: { staggerChildren: reduce ? 0 : 0.035, delayChildren: reduce ? 0 : 0.03 } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function QrsaStaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      variants={{
        hidden: reduce ? { opacity: 1 } : { opacity: 0, y: 7 },
        shown: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.2, ease } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function QrsaCollapse({ show, children, className }: { show: boolean; children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          className={className}
          initial={reduce ? { opacity: 1 } : { height: 0, opacity: 0, y: -4 }}
          animate={{ height: "auto", opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0, y: -4 }}
          transition={{ duration: reduce ? 0 : 0.2, ease }}
          style={{ overflow: "hidden" }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function QrsaSwap({ stateKey, children, className }: { stateKey: string; children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={stateKey}
        className={className}
        initial={reduce ? { opacity: 1 } : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -3 }}
        transition={{ duration: reduce ? 0 : 0.16, ease }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

const images = {
  welcome: "welcome", home: "peek", success: "success",
  link: "link", help: "help", offline: "offline",
  empty: "empty", expired: "expired", duplicate: "duplicate",
} as const

export function Khram({
  state, className,
}: { state: keyof typeof images; className?: string }) {
  const reduce = useReducedMotion()
  const celebrate = state === "success" && !reduce
  return (
    <motion.img
      key={state}
      src={`/qrsa/khram-${images[state]}.png`}
      alt=""
      draggable={false}
      className={className}
      initial={celebrate ? { opacity: 0, scale: 0.88, y: 10 } : false}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: celebrate ? 0.35 : 0, ease }}
    />
  )
}

export function QrsaStatus({
  children, busy = false,
}: { children: ReactNode; busy?: boolean }) {
  const reduce = useReducedMotion()
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-2">
      {busy && (
        <motion.span
          aria-hidden="true"
          className="size-4 rounded-full border-2 border-current border-r-transparent"
          animate={reduce ? undefined : { rotate: 360 }}
          transition={reduce ? undefined : { duration: 0.8, ease: "linear", repeat: Infinity }}
        />
      )}
      {children}
    </div>
  )
}

export function QrsaSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-xl bg-[#DDEEF0] motion-safe:animate-pulse ${className ?? ""}`}
    />
  )
}

export function BackToTopFAB({ bottomOffset = 90 }: { bottomOffset?: number }) {
  const reduce = useReducedMotion()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const check = () => setVisible(window.scrollY > 320)
    window.addEventListener("scroll", check, { passive: true })
    return () => window.removeEventListener("scroll", check)
  }, [])

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={reduce ? false : { opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.7 }}
          transition={{ duration: reduce ? 0 : 0.18, ease }}
          whileTap={reduce ? undefined : { scale: 0.88 }}
          onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" })}
          aria-label="กลับด้านบน"
          className="fixed z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[#0D5964]/90 text-white shadow-[0_4px_16px_rgba(13,89,100,.3)] backdrop-blur-sm"
          style={{ bottom: bottomOffset + 8, right: 16 }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
