"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import styles from "./IOProductNav.module.css";

type NavKey = "home" | "story" | "prototype" | "case-study";

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
      <path
        d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StoryIcon() {
  return (
    <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
      <path
        d="M12 6c-1.8-1.2-4-1.5-6-1v12c2-.5 4.2-.2 6 1 1.8-1.2 4-1.5 6-1V5c-2-.5-4.2-.2-6 1zm0 0v13"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PrototypeIcon() {
  return (
    <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
      <path
        d="M12 3.5v3M12 20.5 8 9a4 4 0 1 1 8 0z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="20.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

function CaseStudyIcon() {
  return (
    <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
      <path
        d="M5 20V10M12 20V4M19 20v-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

const NAV_ITEMS: { key: NavKey; label: string; href: string; Icon: () => React.JSX.Element }[] = [
  { key: "home", label: "Home", href: "/routine", Icon: HomeIcon },
  { key: "story", label: "Story", href: "/routine/story", Icon: StoryIcon },
  { key: "prototype", label: "Prototype", href: "/routine#prototype-start", Icon: PrototypeIcon },
  { key: "case-study", label: "Case Study", href: "/routine/case-study", Icon: CaseStudyIcon },
];

// Shared bottom product navigation. Every item is a real destination.
export function IOProductNav({ active }: { active: NavKey }) {
  return (
    <nav aria-label="Product" className={styles.bottomNav}>
      <ul className={styles.bottomNavList}>
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === active;
          return (
            <li key={item.key} className={styles.bottomNavItem}>
              <Link
                href={item.href}
                className={`${styles.bottomNavLink} ${isActive ? styles.bottomNavLinkActive : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                <item.Icon />
                <span className={styles.bottomNavLabel}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const MENU_LINKS: { label: string; href: string }[] = [
  { label: "Home", href: "/routine" },
  { label: "Story", href: "/routine/story" },
  { label: "Case Study", href: "/routine/case-study" },
];

// Focused-session app bar: real Home control, centered IO, real navigation menu.
// The Session Review surface intentionally omits the bottom product navigation.
export function IOSessionAppBar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLAnchorElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  // Move focus into the menu when it opens.
  useEffect(() => {
    if (isMenuOpen) {
      firstItemRef.current?.focus();
    }
  }, [isMenuOpen]);

  // Escape closes and returns focus to the trigger; outside click closes.
  useEffect(() => {
    if (!isMenuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        !menuButtonRef.current?.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isMenuOpen]);

  return (
    <div className={styles.appBar}>
      <Link href="/routine" className={styles.appBarHome} aria-label="Home">
        <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
          <path
            d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </Link>

      <span className={styles.appBarName}>
        <span className={styles.appBarMark} aria-hidden="true" />
        IO
      </span>

      <div className={styles.menuWrap} ref={menuRef}>
        <button
          type="button"
          ref={menuButtonRef}
          className={styles.menuButton}
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          aria-label="Navigation menu"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        {isMenuOpen && (
          <div role="menu" aria-label="IO surfaces" className={styles.menu}>
            {MENU_LINKS.map((link, i) => (
              <Link
                key={link.href}
                href={link.href}
                role="menuitem"
                ref={i === 0 ? firstItemRef : undefined}
                className={styles.menuItem}
                onClick={closeMenu}
              >
                {link.label}
              </Link>
            ))}
            <span role="menuitem" aria-current="page" className={styles.menuItemActive}>
              Prototype
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
