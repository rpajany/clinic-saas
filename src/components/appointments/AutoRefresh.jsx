"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Reloads the page data every few seconds so the queue stays up to date.
// It pauses while the browser tab is hidden.
export default function AutoRefresh({ seconds = 15 }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
