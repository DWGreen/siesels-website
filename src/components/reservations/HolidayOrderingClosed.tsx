import { reservationStoreLocations } from "@/data/storeLocations";
import { holidayOrderingClosedMessage } from "@/config/reservationAvailability";

export default function HolidayOrderingClosed({ message }: { message?: string }) {
  return <section aria-labelledby="holiday-ordering-closed" className="mx-auto mb-8 max-w-7xl border-2 border-[#9d321e] bg-[#faf8f3] p-6 text-neutral-950 sm:p-8">
    <h2 id="holiday-ordering-closed" className="font-heading text-2xl font-bold uppercase">Call For Availability</h2>
    <p className="mt-3 font-serif text-base leading-7">{message && message !== holidayOrderingClosedMessage
      ? `${message}. Please call your preferred store to check availability.`
      : holidayOrderingClosedMessage}</p>
    <div className="mt-5 grid gap-6 sm:grid-cols-2">
      {reservationStoreLocations.map(store => <address key={store.id} className="not-italic">
        <h3 className="font-heading text-lg font-bold">{store.name}</h3>
        <p className="mt-1">{store.address}<br />{store.cityStateZip}</p>
        <a className="mt-2 inline-block py-2 font-bold underline underline-offset-4" href={`tel:+1${store.phone.replace(/\D/g, "")}`}>{store.phone}</a>
      </address>)}
    </div>
  </section>;
}
