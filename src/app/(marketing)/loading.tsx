import { SiteHeader } from "./_components/SiteHeader";

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main aria-busy="true" className="flex-1 px-5 pt-9 sm:px-8 lg:pt-12 lg:pl-[max(3.5rem,calc(50vw-44rem))]">
        <p role="status" className="text-[17px] text-ink-2">
          Loading the metro network…
        </p>
      </main>
    </>
  );
}
