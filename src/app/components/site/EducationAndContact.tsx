import { SITE } from "@/config/site";
import type { Course } from "@/lib/content";
import { ContactForm } from "./ContactForm";
import { SectionHeading } from "./SectionHeading";

export function EducationAndContact({ courses, offHours }: { courses: Course[]; offHours: string | null }) {
  return (
    <div className="mx-auto grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-12 px-5 pt-14 sm:px-10 sm:pt-[88px]">
      <section id="education" aria-labelledby="education-title" className="scroll-mt-28">
        <SectionHeading id="education-title" title="Education" />
        <div className="border-b border-rule py-4 text-[15px] font-medium">{SITE.school}</div>
        <ul aria-label="Selected coursework">
          {courses.slice(0, SITE.coursesShown).map((c) => (
            <li key={c.name} className="flex gap-4 border-b border-rule py-2.5 text-sm">
              <span className="flex-[0_0_96px] pt-0.5 font-mono text-xs text-faint">{c.code}</span>
              <span>{c.title}</span>
            </li>
          ))}
        </ul>
        {offHours && <p className="mt-7 text-[15px] leading-relaxed text-muted">{offHours}</p>}
      </section>

      <section id="contact" aria-labelledby="contact-title" className="scroll-mt-28">
        <SectionHeading id="contact-title" title="Contact" />
        <ContactForm />
      </section>
    </div>
  );
}
