import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="bg-band text-on-band">
      <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8 lg:h-[4.5rem] lg:px-[max(3.5rem,calc(50vw-44rem))]">
        <Link href="/" className="flex h-11 items-center font-display text-[26px] leading-none font-bold tracking-[-0.01em]">
          Isorail
        </Link>
        <nav aria-label="Main" className="flex items-center gap-2 sm:gap-6">
          <a
            href="#lines"
            className="hidden h-11 items-center px-2 text-[17px] underline-offset-[6px] hover:underline sm:flex"
          >
            Metro lines
          </a>
          <Link
            href="/map"
            className="flex h-11 items-center rounded-md bg-surface px-4 text-base font-semibold text-ink transition-[background-color,scale] hover:bg-accent-soft active:scale-[0.97]"
          >
            Open the map
          </Link>
        </nav>
      </div>
    </header>
  );
}
