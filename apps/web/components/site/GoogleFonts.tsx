import type { ReactNode } from "react";

/**
 * Loads the tenant's Google Fonts stylesheet without blocking first render.
 *
 * The stylesheet starts as `media="print"` (non-blocking) and a tiny inline
 * script switches it to `"all"` as soon as it finishes loading. Unlike the old
 * client-component version, this runs during HTML parsing — before React
 * hydrates — so text switches to the web font earlier.
 */
export function GoogleFonts({ href }: { href: string }): ReactNode {
  return (
    <>
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        id="tenant-google-fonts"
        rel="stylesheet"
        href={href}
        media="print"
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){function f(){var l=document.getElementById("tenant-google-fonts");if(!l)return;if(l.sheet){l.media="all";}else{l.addEventListener("load",function(){l.media="all";});}}if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",f);}else{f();}})();`,
        }}
      />
      <noscript>
        <link rel="stylesheet" href={href} />
      </noscript>
    </>
  );
}
