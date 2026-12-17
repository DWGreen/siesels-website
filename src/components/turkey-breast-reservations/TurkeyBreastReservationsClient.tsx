"use client";

import { staffReservationPickupWindow } from "@/data/storeLocations";

import ReservationPricingPanel from "@/components/reservations/ReservationPricingPanel";
import CollectionNotice from "@/components/privacy/CollectionNotice";

import { useAccessibleValidation } from "@/hooks/useAccessibleValidation";

import { useAccessibleModal } from "@/hooks/useAccessibleModal";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, X } from "lucide-react";
import Image from "next/image";
import type { TurkeyReservationProduct } from "@/services/turkeyReservations";
import ReservationArticle from "@/components/reservations/ReservationArticle";
import PickupStoreSelector from "@/components/reservations/PickupStoreSelector";
import ReservationStoreDialog from "@/components/reservations/ReservationStoreDialog";
import HolidayOrderingClosed from "@/components/reservations/HolidayOrderingClosed";
import { useReservationOrdering } from "@/hooks/useReservationOrdering";
import { getReservationOrderingStatus, getReservationPickupDateBounds, getScheduledOrderingStatus, type ReservationSchedule } from "@/utils/reservationOrdering";

type Props = {
  products: TurkeyReservationProduct[];
  initialStoreLocationId?: string;
  staff?: boolean; schedule?: ReservationSchedule;
  awaitingStore?: boolean;
};

export default function TurkeyBreastReservationsClient({ products: parentProducts, initialStoreLocationId, awaitingStore = false, staff = false, schedule }: Props) {
  const validationProps = useAccessibleValidation();
  const products = useMemo(() => parentProducts.flatMap(parent => parent.variations
    ? parent.variations.map(variation => ({
      ...parent, ...variation, parentId: parent.id, weight: variation.attributes[0].value,
      name: `${parent.name} — ${variation.attributes[0].value}`,
    }))
    : [{ ...parent, parentId: parent.id, weight: "", usesParentStock: false }]), [parentProducts]);
  const [pickerParentId, setPickerParentId] = useState<number | "">("");
  const reservationType = "turkey-breast";
  const label = "Turkey Breast";
  const plural = "Turkey Breasts";
  const router = useRouter();
  const publicOrdering = useReservationOrdering(reservationType, schedule);
  const ordering = staff && !schedule ? { isOpen: true, message: "Staff holiday reservations" } : publicOrdering;
  const pickupDateBounds = getReservationPickupDateBounds(reservationType, undefined, schedule?.pickup ?? (staff ? staffReservationPickupWindow : undefined));
  const [pickupDate, setPickupDate] = useState("");
  const [storeLocationId, setStoreLocationId] = useState(initialStoreLocationId ?? "");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const modalRef = useAccessibleModal<HTMLElement>(ordering.isOpen && isPickerOpen, () => setIsPickerOpen(false));
  const [pickerProductId, setPickerProductId] = useState<number | "">("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCount = useMemo(
    () => Object.values(quantities).reduce((total, quantity) => total + quantity, 0),
    [quantities]
  );
  const selectedProducts = products.filter(product => (quantities[product.id] ?? 0) > 0);
  function quantityLimit(product: typeof products[number]) {
    const reservedElsewhere = product.usesParentStock
      ? products.filter(other => other.parentId === product.parentId && other.id !== product.id)
        .reduce((total, other) => total + (quantities[other.id] ?? 0), 0)
      : 0;
    return Math.max(0, (product.stockQuantity ?? 0) - reservedElsewhere);
  }
  const availableProducts = products.filter(
    product =>
      product.stockManaged &&
      product.inStock &&
      quantityLimit(product) > (quantities[product.id] ?? 0)
  );

  function addSelectedSize() {
    if (pickerParentId === "" || pickerProductId === "") return;
    const product = products.find(item => item.id === pickerProductId);
    if (!product || product.parentId !== pickerParentId) return;

    setQuantities(current => ({
      ...current,
      [product.id]: Math.min(
        quantityLimit(product),
        (current[product.id] ?? 0) + 1
      ),
    }));
    setIsPickerOpen(false);
    setPickerProductId("");
  }

  function updateQuantity(product: typeof products[number], next: number) {
    const max = product.stockManaged ? quantityLimit(product) : 0;
    const quantity = Math.min(max, Math.max(0, Math.floor(next)));
    setQuantities(current => ({ ...current, [product.id]: quantity }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError("Enter your first and last name.");
      return;
    }
    const currentOrdering = schedule ? getScheduledOrderingStatus(reservationType, schedule) : getReservationOrderingStatus(reservationType);
    if ((schedule || !staff) && !currentOrdering.isOpen) {
      setError(currentOrdering.message);
      return;
    }

    const items = products
      .map(product => ({
        productId: product.parentId,
        ...(product.weight ? { variationId: product.id } : {}),
        quantity: quantities[product.id] ?? 0,
      }))
      .filter(item => item.quantity > 0);

    if (items.length === 0) {
      setError(`Choose a quantity for at least one ${label} size.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(staff ? "/api/staff/turkey-breast-reservations" : `/api/${reservationType}-reservations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupDate,
          storeLocationId,
          customer: { firstName: firstName.trim(), lastName: lastName.trim(), email, phone },
          notes,
          items,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.message ?? "Unable to submit reservation.");
        return;
      }

      router.push(
        `/order-confirmation?orderType=${reservationType}&order_id=${encodeURIComponent(
          String(result.order_id ?? "")
        )}&order_key=${encodeURIComponent(String(result.order_key ?? ""))}`
      );
    } catch (submitError) {
      console.error("Turkey reservation failed:", submitError);
      setError("Unable to submit reservation. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const closed = !staff && !ordering.isOpen && !isSubmitting;

  return (
    <div className="relative min-h-svh flex-1 overflow-hidden bg-white px-5 py-10 text-neutral-950 sm:px-8 lg:py-14">
      {!staff && awaitingStore && ordering.isOpen && <ReservationStoreDialog />}
      {!closed && initialStoreLocationId && products.length === 0 && <div className="mx-auto mb-4 max-w-6xl"><PickupStoreSelector locked value={storeLocationId} onChange={setStoreLocationId} disabled={isSubmitting} /></div>}
      <div className="relative mx-auto max-w-6xl">
        <header className="mb-7 border-b-2 border-[#2d2d2d] pb-6">
          <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(250px,0.72fr)]">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.24em] text-[#9d321e]">Holiday Orders</p>
              <h2 className="mt-2 font-heading text-[35px] font-bold uppercase leading-tight sm:text-[41px]">{label} Reservations</h2>
              <p className="mt-3 max-w-2xl font-serif text-sm leading-6 text-neutral-700">{closed ? "Call your preferred store to check availability." : <>Build your reservation by adding the {label} type you need, then choose a pickup date. Payment is handled at pickup.</>}</p>
              {!closed && ordering.message && <p role="status" className="mt-4 font-heading text-base font-bold text-[#9d321e]">{ordering.message}</p>}
            </div>
            <Image src="/images/hand-drawn/turkey-color.optimized-91fd77d815.webp" alt="Hand-drawn butcher illustration" width={520} height={300} className="mx-auto w-full max-w-sm object-contain md:justify-self-end" priority />
          </div>
          {!closed && <ol className="mt-6 grid gap-4 border-t border-[#b8aa97] pt-5 sm:grid-cols-3">
            {[
              ["01", `Choose your ${label}`, "Select type, weight and quantity"],
              ["02", "Select your pickup date", "Let us know when to prepare it"],
              ["03", "Reserve online", "We’ll confirm your reservation"],
            ].map(([number, title, caption]) => (
              <li key={number} className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#9d321e] font-heading text-xs font-bold text-white">{number}</span>
                <span><strong className="block font-heading text-xs font-bold uppercase tracking-[0.12em]">{title}</strong><span className="mt-1 block font-serif text-xs text-neutral-600">{caption}</span></span>
              </li>
            ))}
          </ol>}
        </header>

        <div className="mb-7 grid gap-7">
          <ReservationPricingPanel
            title="Diestel Turkey Breast"
            prices={[
              { label: "Bone-In", price: "$10.99" },
              { label: "Boneless", price: "$12.99" },
            ]}
            image="/images/pricing-images/breast.webp"
            imageAlt="Diestel turkey breast"
          />
        </div>
        {closed ? (
          <>
            <HolidayOrderingClosed message={ordering.message ?? undefined} />
            <ReservationArticle type="turkey-breast" />
          </>
        ) : products.length === 0 && !awaitingStore ? (
          <div className="border border-[#b8aa97] bg-[#faf8f3] p-6 font-serif text-sm">
           {label} reservation sizes are not currently available. Please check back soon.
          </div>
        ) : (
          <form {...validationProps} onSubmit={handleSubmit} className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
            <CollectionNotice />
            <div className="min-w-0">
            <section className="border border-[#b8aa97] bg-[#faf8f3] p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-[#b8aa97] pb-3">
                <div>
                  <h2 className="font-heading text-lg font-bold uppercase tracking-[0.12em]">Your {plural}</h2>
                  <p className="mt-1 font-heading text-[10px] font-bold uppercase tracking-[0.24em] text-neutral-600">{selectedCount} {selectedCount === 1 ? label : plural}</p>
                </div>
                <button
                  type="button"
                  disabled={!ordering.isOpen || availableProducts.length === 0}
                  onClick={() => {
                    setPickerParentId("");
                    setPickerProductId("");
                    setIsPickerOpen(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 bg-neutral-950 px-4 py-3 font-heading text-xs font-bold uppercase tracking-[0.13em] text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add {label} To Reservation
                </button>
              </div>

              {selectedProducts.length === 0 ? (
                <div className="flex min-h-[270px] flex-col items-center justify-center px-5 py-8 text-center">
                  <Image src="/images/hand-drawn/turkey-breast.optimized-0ec471eb0e.webp" alt="Prepared turkey for a holiday meal" width={360} height={240} className="mb-3 h-36 w-64 object-contain mix-blend-multiply sm:h-40" />
                  <h3 className="font-serif text-xl font-bold uppercase tracking-[0.05em]">Ready To Reserve Your {label}?</h3>
                  <p className="mt-1 font-serif text-sm text-neutral-600">Choose type, weight and quantity to get started.</p>
                  <button
                    type="button"
                    disabled={!ordering.isOpen || availableProducts.length === 0}
                    onClick={() => {
                      setPickerParentId("");
                      setPickerProductId("");
                      setIsPickerOpen(true);
                    }}
                    className="mt-5 cursor-pointer bg-neutral-950 px-6 py-3 font-heading text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus aria-hidden="true" className="mr-2 inline h-4 w-4" /> Add A {label}
                  </button>
                  {products.some(product => !product.stockManaged) && (
                    <p className="mt-4 max-w-sm font-serif text-xs text-amber-900">Some sizes are not available until the shop configures their reservation limits.</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedProducts.map(product => {
                    const quantity = quantities[product.id] ?? 0;
                    const max = quantityLimit(product);

                    return (
                      <div key={product.id} className="flex flex-wrap items-center justify-between gap-4 border border-[#d8cec0] bg-white p-4 sm:px-5">
                        <div className="min-w-0">
                          <h3 className="font-heading text-base font-bold uppercase">{product.name}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Decrease ${product.name} quantity`}
                            disabled={quantity <= 1}
                            onClick={() => updateQuantity(product, quantity - 1)}
                            className="grid h-10 w-10 cursor-pointer place-items-center border border-neutral-950 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <Minus aria-hidden="true" className="h-4 w-4" />
                          </button>
                          <input
                            aria-label={`Quantity for ${product.name}`}
                            type="number"
                            min={1}
                            max={max}
                            step={1}
                            value={quantity}
                            onChange={event => updateQuantity(product, Number(event.target.value))}
                            className="h-10 w-16 border border-neutral-950 bg-[#f4f4f4] text-center text-base font-bold"
                          />
                          <button
                            type="button"
                            aria-label={`Increase ${product.name} quantity`}
                            disabled={quantity >= max}
                            onClick={() => updateQuantity(product, quantity + 1)}
                            className="grid h-10 w-10 cursor-pointer place-items-center border border-neutral-950 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <Plus aria-hidden="true" className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${product.name}`}
                            onClick={() => updateQuantity(product, 0)}
                            className="ml-1 grid h-10 w-10 cursor-pointer place-items-center text-neutral-500 hover:text-[#9d321e]"
                          >
                            <X aria-hidden="true" className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {isPickerOpen && (
                <div
                  className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 pb-[env(safe-area-inset-bottom)] sm:items-center sm:p-6"
                  role="presentation"
                  onMouseDown={event => {
                    if (event.target === event.currentTarget) setIsPickerOpen(false);
                  }}
                >
                  <section
                    ref={modalRef}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="turkey-picker-title"
                    className="w-full border-2 border-neutral-950 bg-[#faf8f3] p-6 sm:max-w-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <h2 id="turkey-picker-title" className="font-heading text-lg font-bold uppercase tracking-[0.12em]">Add a {label}</h2>
                      <button type="button" onClick={() => setIsPickerOpen(false)} aria-label="Close turkey picker" className="grid h-10 w-10 cursor-pointer place-items-center">
                        <X aria-hidden="true" className="h-5 w-5" />
                      </button>
                    </div>
                    <label className="mt-5 block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                      Turkey Breast Type
                      <select
                        autoFocus
                        required
                        aria-describedby="turkey-size-help"
                        value={pickerParentId}
                        onChange={event => {
                          const parentId = Number(event.target.value);
                          setPickerParentId(parentId);
                          setPickerProductId(availableProducts.find(product => product.parentId === parentId)?.id ?? "");
                        }}
                        className="mt-2 block w-full border border-neutral-950 bg-white px-3 py-3 text-sm font-normal normal-case tracking-normal"
                      >
                        <option value="" disabled>Select Bone In / Boneless</option>
                        {parentProducts.map(parent => (
                          <option key={parent.id} value={parent.id} disabled={!availableProducts.some(product => product.parentId === parent.id)}>
                            {parent.name}{!availableProducts.some(product => product.parentId === parent.id) ? " (Unavailable)" : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="mt-5 block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                      Weight
                      <select
                        value={pickerProductId}
                        onChange={event => setPickerProductId(event.target.value ? Number(event.target.value) : "")}
                        aria-describedby="turkey-size-help"
                        className="mt-2 block w-full border border-neutral-950 bg-white px-3 py-3 text-sm font-normal normal-case tracking-normal"
                      >
                        <option value="" disabled>Select weight</option>
                        {products.filter(product => product.parentId === pickerParentId).map(product => (
                          <option key={product.id} value={product.id} disabled={!availableProducts.some(available => available.id === product.id)}>
                            {product.weight || product.name}{!availableProducts.some(available => available.id === product.id) ? " (Unavailable)" : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p id="turkey-size-help" className="mt-2 text-xs text-neutral-600">Choose a weight for your selected turkey breast type.</p>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <button type="button" onClick={() => setIsPickerOpen(false)} className="cursor-pointer border border-neutral-950 px-4 py-3 font-heading text-xs font-bold uppercase tracking-[0.12em]">
                        Cancel
                      </button>
                      <button type="button" onClick={addSelectedSize} disabled={!ordering.isOpen || pickerParentId === "" || pickerProductId === "" || !availableProducts.some(product => product.id === pickerProductId)} className="cursor-pointer bg-neutral-950 px-4 py-3 font-heading text-xs font-bold uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:opacity-40">
                        Add {label}
                      </button>
                    </div>
                  </section>
                </div>
              )}
            </section>
            <ReservationArticle type="turkey-breast" />
            </div>

            <aside className="self-start border border-[#b8aa97] bg-[#faf8f3] p-5 sm:p-6">
              <h2 className="font-heading text-lg font-bold uppercase tracking-[0.12em]">Pickup & Contact</h2>
              <p className="mt-1 font-serif text-xs text-neutral-600">Where and when should we prepare your order?</p>
              <div className="mt-5 space-y-4">
                <PickupStoreSelector locked={Boolean(initialStoreLocationId)} value={storeLocationId} onChange={setStoreLocationId} disabled={isSubmitting} />
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                  Pickup date
                  <input
                    required
                    type="date"
                    aria-describedby="turkey-date-help"
                    min={pickupDateBounds.minDate}
                    max={pickupDateBounds.maxDate}
                    value={pickupDate}
                    onChange={event => setPickupDate(event.target.value)}
                    className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal"
                  />
                  <span id="turkey-date-help" className="mt-2 block font-body text-xs font-normal normal-case tracking-normal text-neutral-600">Click to pick date.</span>
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                  First name
                  <input required name="firstName" autoComplete="given-name" value={firstName} onChange={event => setFirstName(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                  Last name
                  <input required name="lastName" autoComplete="family-name" value={lastName} onChange={event => setLastName(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                  Email (optional)
                  <input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                  Phone
                  <input required type="tel" inputMode="tel" maxLength={80} placeholder="(619) 555-1234" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                  Notes for the butcher (optional)
                  <textarea maxLength={500} rows={4} value={notes} onChange={event => setNotes(event.target.value)} className="mt-2 block w-full resize-y border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
              </div>

              {error && <p role="alert" className="mt-5 border border-red-700 bg-red-50 p-3 text-sm text-red-900">{error}</p>}

              <button
                type="submit"
                disabled={!ordering.isOpen || isSubmitting || products.length === 0}
                className="mt-6 w-full bg-[#9d321e] px-5 py-4 font-heading text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-[#762415] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? "Submitting Reservation..." : `Reserve ${plural}`}
              </button>
              <p className="mt-4 font-serif text-xs leading-5 text-neutral-600">
                No payment is collected online. Your reservation will be sent to the shop for preparation.
              </p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}