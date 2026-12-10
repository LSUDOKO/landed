import type { ReactNode } from "react";

/** The frame every app page sits in: the night-street plate, dimmed, and the two brush ribbons in the corners. */
export function PageShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <>
      <div className="page-art" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static art */}
        <img className="ra" src="/art/ribbon-a.webp" alt="" width={640} height={720} />
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static art */}
        <img className="rb" src="/art/ribbon-b.webp" alt="" width={740} height={720} />
      </div>
      <div className={wide ? "page wide" : "page"}>{children}</div>
    </>
  );
}
