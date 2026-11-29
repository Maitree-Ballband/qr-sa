'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

export default function WelcomePage() {
  const reduce = useReducedMotion()
  const [showSplash, setShowSplash] = useState(true)
  const [fadeSplash, setFadeSplash] = useState(false)

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFadeSplash(true), 1800)
    const hideTimer = window.setTimeout(() => setShowSplash(false), 2700)

    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(hideTimer)
    }
  }, [])

  const handleLineLogin = () => {
    window.location.href = '/api/auth/line'
  }

  return (
    <main className="relative min-h-[100dvh] flex-1 overflow-hidden bg-[#DDF6FC]">
      <Image
        src="/qrsa/cover-background.png"
        alt=""
        fill
        priority
        sizes="(max-width: 430px) 100vw, 430px"
        className="object-cover object-center"
      />

      <motion.div initial={reduce ? false : { opacity: 0, scale: .98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduce ? 0 : .38, ease: [.22, 1, .36, 1] }} className="absolute left-1/2 top-[4.4%] w-[54%] -translate-x-1/2">
        <Image src="/qrsa/cover-logo.png" alt="QRsa คิวอาสา" width={1125} height={1398} priority className="h-auto w-full" />
      </motion.div>

      <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .42, delay: reduce ? 0 : .06, ease: [.22, 1, .36, 1] }} className="absolute left-1/2 top-[55.4%] w-[99%] -translate-x-1/2">
        <Image src="/qrsa/cover-turtle.png" alt="" width={1756} height={896} priority className="h-auto w-full" />
      </motion.div>

      <motion.button
        type="button"
        onClick={handleLineLogin}
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={reduce ? undefined : { y: -1 }}
        whileTap={reduce ? undefined : { scale: .98 }}
        transition={{ duration: reduce ? 0 : .24, delay: reduce ? 0 : .12 }}
        className="absolute bottom-[2.6%] left-1/2 flex h-[clamp(52px,16vw,68px)] w-[90%] -translate-x-1/2 items-center justify-center gap-3 rounded-[20px] bg-gradient-to-b from-[#32C84B] to-[#1DAF37] px-5 text-[clamp(17px,5vw,22px)] font-bold text-white shadow-[0_5px_13px_rgba(17,139,48,.18)]"
      >
        <span className="relative grid h-7 w-11 place-items-center rounded-full bg-white text-[10px] font-extrabold leading-none text-[#20B83B] after:absolute after:-bottom-1 after:left-2 after:h-2 after:w-2 after:rotate-45 after:bg-white">
          <span className="relative z-10">LINE</span>
        </span>
        <span>เข้าสู่ระบบด้วย LINE</span>
      </motion.button>

      {showSplash && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 z-50 overflow-hidden bg-[#eefbff] transition-opacity duration-[900ms] ease-in-out ${
            fadeSplash ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <Image
            src="/qrsa/splash-background.png"
            alt=""
            fill
            priority
            sizes="(max-width: 430px) 100vw, 430px"
            className="object-cover object-center"
          />
          <Image
            src="/qrsa/splash-artwork-v2.png"
            alt=""
            fill
            priority
            sizes="(max-width: 430px) 100vw, 430px"
            className="object-contain object-center"
          />
        </div>
      )}
    </main>
  )
}
