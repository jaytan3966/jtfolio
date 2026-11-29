export function SectionHeading({
  id,
  title,
  meta,
  children,
}: {
  id: string;
  title: string;
  meta?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-ink pb-3.5">
      <h2 id={id} className="text-[15px] font-semibold">
        {title}
      </h2>
      {children ?? (meta && <span className="font-mono text-xs text-faint">{meta}</span>)}
    </div>
  );
}
