"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/**
 * Showroom and atelier, with directions.
 *
 * The map is a drawn plan rather than an embedded tile service: an iframe from
 * Google or Mapbox would load third-party scripts and cookies onto a site whose
 * privacy policy says it sets none, and it would drag a foreign visual language
 * into the middle of the page. The "Itinéraire" button hands off to the user's
 * own maps app, which is what people actually use to navigate.
 */

interface Location {
  key: string;
  title: string;
  body: string;
  hours: string;
  address: string;
  /** `lat,lng` — used to build the maps hand-off. */
  coords: string;
  phone: string;
}

export function Locations() {
  const { dict } = useLocale();

  const locations: Location[] = [
    {
      key: "showroom",
      title: dict.contact.showroomTitle,
      body: dict.contact.showroomBody,
      hours: dict.contact.showroomHours,
      address: "12 rue de la Kasbah, Tunis 1006",
      coords: "36.7992,10.1706",
      phone: "+21671000000",
    },
    {
      key: "atelier",
      title: dict.contact.atelierTitle,
      body: dict.contact.atelierBody,
      hours: dict.contact.atelierHours,
      address: "Zone artisanale Sidi Abdelhamid, Sousse 4061",
      coords: "35.8033,10.6295",
      phone: "+21673000000",
    },
  ];

  return (
    <div className="grid gap-px border border-line bg-line md:grid-cols-2">
      {locations.map((location, i) => (
        <Reveal key={location.key} index={i} className="flex flex-col bg-paper">
          <PlanDrawing variant={location.key === "showroom" ? "city" : "coast"} />

          <div className="flex flex-1 flex-col p-8 lg:p-10">
            <h3 className="font-display text-heading text-ink">{location.title}</h3>
            <p className="prose-editorial mt-3">{location.body}</p>

            <address className="mt-6 flex flex-col gap-1.5 text-[0.9375rem] not-italic text-stone">
              <span>{location.address}</span>
              <span className="numeral text-mist">{location.hours}</span>
            </address>

            <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-line pt-6">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${location.coords}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group/dir label-eyebrow flex items-center gap-2.5 text-ink"
              >
                <svg width="13" height="15" viewBox="0 0 13 15" fill="none" aria-hidden="true">
                  <path
                    d="M6.5 1C3.9 1 1.8 3.1 1.8 5.7c0 3.5 4.7 8 4.7 8s4.7-4.5 4.7-8C11.2 3.1 9.1 1 6.5 1Z"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                  <circle cx="6.5" cy="5.6" r="1.7" stroke="currentColor" strokeWidth="1.1" />
                </svg>
                {dict.contact.directions}
                <span className="inline-block transition-transform duration-300 group-hover/dir:translate-x-1 rtl:group-hover/dir:-translate-x-1">
                  <span className="inline-block rtl:-scale-x-100">→</span>
                </span>
                <span className="sr-only">{dict.contact.directionsHint}</span>
              </a>

              <a
                href={`tel:${location.phone}`}
                className="label-eyebrow numeral text-stone transition-colors hover:text-ink"
              >
                {dict.contact.call}
              </a>

              <a
                href="mailto:atelier@dariplus.tn"
                className="label-eyebrow text-stone transition-colors hover:text-ink"
              >
                {dict.contact.email}
              </a>
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

/**
 * A drawn street plan. Abstract on purpose — it conveys "here is a place on a
 * map" without pretending to be navigable cartography.
 */
function PlanDrawing({ variant }: { variant: "city" | "coast" }) {
  return (
    <div className={cn("relative aspect-[16/9] overflow-hidden bg-canvas")}>
      <svg
        viewBox="0 0 320 180"
        className="size-full text-line-strong"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        {variant === "coast" ? (
          <path
            d="M-10 130 C 60 118, 110 148, 175 132 S 280 104, 330 118 L330 190 L-10 190 Z"
            fill="currentColor"
            opacity="0.16"
          />
        ) : null}

        {/* Street grid */}
        <g stroke="currentColor" strokeWidth="0.8" opacity="0.55">
          <path d="M0 45 H320M0 92 H320M0 138 H320" />
          <path d="M58 0 V180M126 0 V180M196 0 V180M262 0 V180" />
        </g>

        {/* A wider avenue */}
        <path d="M0 92 H320" stroke="currentColor" strokeWidth="3" opacity="0.28" />

        {/* Blocks */}
        <g fill="currentColor" opacity="0.12">
          <rect x="66" y="53" width="52" height="31" />
          <rect x="134" y="53" width="54" height="31" />
          <rect x="204" y="100" width="50" height="30" />
          <rect x="66" y="100" width="52" height="30" />
        </g>

        {/* The pin */}
        <g transform="translate(150 78)">
          <circle r="17" fill="var(--color-brass)" opacity="0.14" />
          <circle r="8.5" fill="var(--color-brass)" opacity="0.3" />
          <circle r="3.4" fill="var(--color-brass)" />
        </g>
      </svg>

      <span className="absolute inset-0 bg-gradient-to-t from-paper/45 to-transparent" />
    </div>
  );
}
