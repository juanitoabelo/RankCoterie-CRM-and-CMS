"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

export function GoogleFonts({ href }: { href: string }): ReactNode {
  useEffect(() => {
    const link = document.querySelector(`link[href="${href}"]`);
    if (link) {
      (link as HTMLLinkElement).media = "all";
    }
  }, [href]);

  return (
    <>
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={href} media="print" />
    </>
  );
}
