"use client"

import "@/app/_internal/styles/fold.css"

import Link from "next/link"

import {
  motion,
} from "motion/react"

const MotionLink = motion.create(Link)

const restingPath = "M48 0 Q26 6 5 5 Q6 26 0 48 Z"
const raisedPath = "M48 0 Q25 3 1.5 2.8 Q3 27 0 48 Z"
const pressedPath = "M48 0 Q24 2 0.5 1.5 Q2 28 0 48 Z"

const shapeVariants = {
  rest: {
    d: restingPath,
    transition: {
      type: "spring" as const,
      stiffness: 210,
      damping: 19,
    },
  },
  raised: {
    d: raisedPath,
    transition: {
      type: "spring" as const,
      stiffness: 260,
      damping: 20,
    },
  },
  pressed: {
    d: pressedPath,
    transition: {
      type: "spring" as const,
      stiffness: 420,
      damping: 24,
    },
  },
}

const lightVariants = {
  rest: {
    x: 0,
    y: 0,
    opacity: 0,
    transition: {
      duration: 0.45,
      ease: "easeOut" as const,
    },
  },
  raised: {
    x: 6,
    y: 6,
    opacity: 0.3,
    transition: {
      duration: 0.4,
      delay: 0.05,
      ease: "easeOut" as const,
    },
  },
  pressed: {
    x: 8,
    y: 8,
    opacity: 0.4,
    transition: {
      duration: 0.18,
      ease: "easeOut" as const,
    },
  },
}

interface PaperFoldProps {
  href: string
}

export function PaperFold({
  href,
}: PaperFoldProps) {
  return (
    <MotionLink
      href={href}
      aria-label="접어두기, 홈으로 돌아가기"
      className="ms-auto mt-4 mb-8 inline-flex min-h-11 shrink-0 items-center rounded-sm font-emphasis text-sm font-semibold site-link sm:mb-12 lg:mb-16"
      initial={false}
      animate="rest"
      whileHover="raised"
      whileFocus="raised"
      whileTap="pressed"
    >
      접어두기
      <svg
        aria-hidden="true"
        viewBox="0 0 48 48"
        className="fixed right-0 bottom-0 size-10 overflow-visible sm:size-12 lg:size-16"
      >
        <defs>
          <linearGradient id="paper-fold" x1="5" y1="5" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="var(--paper-fold-tip)" />
            <stop offset="0.65" stopColor="var(--paper-fold-shade)" />
            <stop offset="1" stopColor="var(--paper-fold-edge)" />
          </linearGradient>
          <clipPath id="paper-fold-clip">
            <motion.path d={restingPath} variants={shapeVariants} />
          </clipPath>
          <filter id="paper-fold-shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2" />
          </filter>
        </defs>
        <rect width="48" height="48" fill="transparent" />
        <path d="M48 0 L0 48 H48 Z" fill="var(--paper-fold-floor)" />
        <motion.path
          d={restingPath}
          variants={shapeVariants}
          fill="var(--paper-fold-shadow)"
          filter="url(#paper-fold-shadow)"
        />
        <motion.path d={restingPath} variants={shapeVariants} fill="url(#paper-fold)" />
        <g clipPath="url(#paper-fold-clip)">
          <motion.path
            d="M2 29 L29 2"
            fill="none"
            stroke="var(--paper-fold-tip)"
            strokeWidth="6"
            strokeLinecap="round"
            filter="url(#paper-fold-shadow)"
            opacity="0"
            variants={lightVariants}
          />
        </g>
        <path d="M48 0 L0 48" fill="none" stroke="var(--paper-fold-line)" strokeWidth="0.7" />
      </svg>
    </MotionLink>
  )
}
