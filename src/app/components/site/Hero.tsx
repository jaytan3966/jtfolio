import { SITE, SOCIALS } from "@/config/site";
import type { Hero as HeroContent } from "@/lib/content";
import { ResumeIcon, SocialIcon } from "./icons";
import { UptimeCard, type Uptime } from "./UptimeCard";

export function Hero({ hero, uptime }: { hero: HeroContent; uptime: Uptime | null }) {
  // Until a hook is set in the admin, fall back to the first old paragraph.
  const hook = hero.hook ?? hero.paragraphs[0] ?? null;

  return (
    <section
      id="top"
      aria-labelledby="hero-name"
      className="mx-auto flex max-w-[1240px] flex-wrap items-end gap-x-16 gap-y-10 px-5 pb-2 pt-12 sm:px-10 sm:pt-[88px]"
    >
      <div className="min-w-0 flex-[1_1_560px]">
        <div className="flex flex-wrap items-center gap-4">
          {hero.photoUrl && (
            // A single small avatar; next/image adds nothing here and needs remote config.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={hero.photoUrl}
              alt={`Photo of ${SITE.name}`}
              width={72}
              height={72}
              className="h-14 w-14 flex-none rounded-full border border-rule-strong object-cover sm:h-[72px] sm:w-[72px]"
            />
          )}
          {/* Amber only when the latest uptime check failed; this page rendering is itself a pass. */}
          {uptime?.lastCheckOk === false ? (
            <p className="inline-flex items-center gap-2.5 rounded-full border border-rule-strong py-1.5 pl-2.5 pr-3 font-mono text-[13px] font-medium text-warn-text">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-warn-bar" />
              Recovering from an outage
            </p>
          ) : (
            <p className="inline-flex items-center gap-2.5 rounded-full bg-ok-bg py-1.5 pl-2.5 pr-3 font-mono text-[13px] font-medium text-ok-text">
              <span aria-hidden="true" className="status-pulse h-2 w-2 rounded-full bg-ok-bar" />
              All systems operational
            </p>
          )}
        </div>

        <h1
          id="hero-name"
          className="mt-6 text-[64px] font-semibold leading-[0.95] tracking-[-0.045em] sm:text-[96px] xl:text-[128px]"
        >
          {SITE.name}
        </h1>

        {hook && <p className="mt-6 max-w-[30em] text-[17px] leading-normal text-ink sm:text-xl">{hook}</p>}
        {hero.facts && (
          <p className="mt-3 font-mono text-[13px] leading-relaxed text-faint">{hero.facts}</p>
        )}

        <div className="mt-7 flex flex-wrap gap-2.5">
          <a
            href={SITE.resumeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent"
          >
            <ResumeIcon />
            Résumé
          </a>
          {SOCIALS.map((s) => (
            <a
              key={s.key}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={s.label}
              title={s.label}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-rule-strong text-ink transition-colors hover:bg-chip"
            >
              <SocialIcon name={s.key} />
            </a>
          ))}
        </div>
      </div>

      <div className="min-w-0 flex-[1_1_380px]">
        <UptimeCard uptime={uptime} />
      </div>
    </section>
  );
}
