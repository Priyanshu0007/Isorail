import type { Station } from "@/lib/metro/types";

interface HowItWorksProps {
  /** Part of a name, and the station it finds. */
  typed: string;
  found: Station;
  /** Whose station codes riders can type, where the city has them. */
  operator: string;
  /** Where times and fares come from. */
  fares: string;
  /** Whether a trip can need a change of trains. */
  changes: boolean;
}

/** Four steps as four stops: down the page on a phone, along it on a desktop. */
export function HowItWorks({ typed, found, operator, fares, changes }: HowItWorksProps) {
  const stops = [
    {
      title: "Type part of a name",
      text: `“${typed}” finds ${found.name}.${found.code ? ` ${operator}’s station codes work too, so ${found.code} gets you there as well.` : ""}`,
    },
    {
      title: "Read the route",
      text: `You get the line, the direction of the train${changes ? ", every change" : ""} and the number of stops.`,
    },
    { title: "Check the time and fare", text: fares },
    {
      title: "Keep the link",
      text: "On the map, your two stations stay in the web address. Save it and tomorrow’s trip is one tap.",
    },
  ];
  return (
    <section aria-labelledby="how" className="bg-surface-2">
      <div className="px-5 py-16 sm:px-8 lg:px-[max(3.5rem,calc(50vw-44rem))] lg:py-24">
        <h2
          id="how"
          className="max-w-[18ch] font-display text-[2rem] leading-[1.08] font-bold tracking-[-0.015em] text-balance lg:text-[2.75rem]"
        >
          From two station names to the right train
        </h2>
        <ol className="mt-10 lg:mt-14 lg:grid lg:grid-cols-4">
          {stops.map((stop, i) => (
            <li
              key={stop.title}
              className="group relative pb-9 pl-12 last:pb-0 lg:pt-14 lg:pr-8 lg:pb-0 lg:pl-0"
            >
              {/* The line, running on to the next stop. */}
              {i < stops.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-3.5 -bottom-3.5 left-2.5 w-2.5 bg-line-yellow lg:top-2.5 lg:right-0 lg:bottom-auto lg:left-3.5 lg:h-2.5 lg:w-full"
                />
              )}
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 z-10 size-[1.875rem] rounded-full border-[5px] border-ink bg-surface"
              />
              <h3 className="font-display text-[22px] leading-[1.3] font-semibold">{stop.title}</h3>
              <p className="mt-1.5 max-w-[34ch] text-base leading-[1.55] text-pretty text-ink-2">{stop.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
