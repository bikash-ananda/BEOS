"use client";

import { useEffect } from "react";

function timeTheme(hour: number) {
  if (hour >= 5 && hour < 10) return "morning";
  if (hour >= 10 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}

export default function SiteTimeTheme() {
  useEffect(() => {
    const update = () => {
      document.querySelectorAll<HTMLElement>(".site").forEach((element) => {
        element.dataset.timeTheme = timeTheme(new Date().getHours());
      });
    };
    update();
    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  return null;
}
