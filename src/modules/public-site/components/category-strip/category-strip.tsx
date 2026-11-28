const specialities = [
  "Haircuts & styling",
  "Beard grooming",
  "Hair colour & balayage",
  "Hair spa",
  "Bridal makeup",
  "Facials & skin care",
  "Manicure & pedicure",
  "Waxing",
  "Spa & body polish",
];

export function CategoryStrip() {
  const looped = [...specialities, ...specialities];

  return (
    <div className="overflow-hidden border-y border-ink-100 bg-white py-5 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
      <ul className="animate-marquee flex w-max items-center hover:[animation-play-state:paused]">
        {looped.map((item, index) => (
          <li
            key={`${item}-${index}`}
            aria-hidden={index >= specialities.length ? true : undefined}
            className="flex items-center text-base font-medium whitespace-nowrap text-ink-400"
          >
            <span className="px-6 sm:px-8">{item}</span>
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ink-200" />
          </li>
        ))}
      </ul>
    </div>
  );
}
