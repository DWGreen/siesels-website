import { Check, type LucideIcon } from "lucide-react";
import Image from "next/image";

type ReservationChoice<T> = { value: T; label: string; unavailable: boolean } &
  ({ logo: string; icon?: never } | { icon: LucideIcon; logo?: never });

export default function ReservationChoiceTiles<T extends string | number>({
  title, name, choices, value, onChange, disabled, description,
}: {
  title: string;
  disabled?: boolean;
  description?: string;
  name: string;
  choices: ReservationChoice<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset disabled={disabled} aria-describedby={description ? `${name}-description` : undefined} className="min-w-0">
      <legend className="font-heading text-sm font-bold uppercase tracking-[0.1em]">
        {title} <span className="ml-1 text-[10px] text-[#8c2d1b]">Required</span>
      </legend>
      {description && <p id={`${name}-description`} className="mt-2 font-serif text-sm leading-6 text-neutral-700">{description}</p>}
      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.5rem),1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(7rem,1fr))]">
        {choices.map(({ value: option, label, logo, icon: Icon, unavailable }) => {
          const selected = value === option;
          return (
            <label key={option} className="relative block min-w-0 cursor-pointer">
              <input type="radio" name={name} value={option} checked={selected} disabled={unavailable} required onChange={() => onChange(option)} className="peer sr-only" />
              <span className="flex aspect-square flex-col items-center justify-center gap-2 border-2 border-neutral-300 bg-white p-2 text-center transition-colors hover:border-neutral-500 peer-checked:border-black peer-checked:bg-neutral-100 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-black peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                {selected && <Check aria-hidden="true" className="absolute right-1.5 top-1.5 h-4 w-4" />}
                {logo && <Image src={logo} alt="" width={80} height={80} className="h-14 w-16 object-contain sm:h-16 sm:w-20" />}
                {Icon && <Icon aria-hidden="true" className={`h-6 w-6 shrink-0 ${selected ? "text-black" : "text-neutral-500"}`} />}
                <span className={logo ? "sr-only" : "font-heading text-xs font-bold uppercase leading-4"}>{label}</span>
                {unavailable && <>{" "}<span className="text-[10px] leading-none">Unavailable</span></>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
