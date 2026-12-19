"use client";

import { staffReservationPickupWindow } from "@/data/storeLocations";
import { roastBoneCount, sortRoastsByBoneCount } from "@/utils/roastOptions";
import ReservationPricingPanel from "@/components/reservations/ReservationPricingPanel";
import CollectionNotice from "@/components/privacy/CollectionNotice";

import { useAccessibleValidation } from "@/hooks/useAccessibleValidation";

import { useAccessibleModal } from "@/hooks/useAccessibleModal";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Beef, ChefHat, Minus, Plus, Scissors, Sparkles, X } from "lucide-react";
import Image from "next/image";
import { RoastReservationProduct, RoastReservationVariation } from "@/services/roastReservations";
import ReservationArticle from "@/components/reservations/ReservationArticle";
import ReservationChoiceTiles from "@/components/reservations/ReservationChoiceTiles";
import PickupStoreSelector from "@/components/reservations/PickupStoreSelector";
import ReservationStoreDialog from "@/components/reservations/ReservationStoreDialog";
import HolidayOrderingClosed from "@/components/reservations/HolidayOrderingClosed";
import { useReservationOrdering } from "@/hooks/useReservationOrdering";
import { getReservationOrderingStatus, getReservationPickupDateBounds, getScheduledOrderingStatus, type ReservationSchedule } from "@/utils/reservationOrdering";

type Props = { products: RoastReservationProduct[]; initialStoreLocationId?: string; staff?: boolean; schedule?: ReservationSchedule; awaitingStore?: boolean; sampleCatalog?: boolean };
type SelectedRoast = {
  productId: number;
  variationId: number;
  grade: "USDA Prime" | "USDA Choice";
  seasoning: "Plain" | "Seasoned" | null;
  quantity: number;
  easyCarve: boolean;
};

export default function RoastReservationsClient({ products, initialStoreLocationId, awaitingStore = false, staff = false, schedule, sampleCatalog = false }: Props) {
  const validationProps = useAccessibleValidation();
  const router = useRouter();
  const publicOrdering = useReservationOrdering("roast", schedule);
  const ordering = staff ? { isOpen: true, message: "Staff holiday reservations" } : publicOrdering;
  const pickupDateBounds = getReservationPickupDateBounds("roast", undefined, staff ? staffReservationPickupWindow : schedule?.pickup);
  const [pickupDate, setPickupDate] = useState("");
  const [storeLocationId, setStoreLocationId] = useState(initialStoreLocationId ?? "");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<SelectedRoast[]>([]);
  const [pickerCarving, setPickerCarving] = useState<"non-easy-carve" | "easy-carve" | null>(null);
  const sortedProducts = sortRoastsByBoneCount(products);
  const [pickerOpen, setPickerOpen] = useState(false);
  const modalRef = useAccessibleModal<HTMLElement>(ordering.isOpen && pickerOpen, () => setPickerOpen(false));
  const [pickerProductId, setPickerProductId] = useState<number | null>(null);
  const [pickerGrade, setPickerGrade] = useState<RoastReservationVariation["grade"] | null>(null);
  const [pickerSeasoning, setPickerSeasoning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  function variationAvailable(variation: RoastReservationVariation) {
    return variation.stockManaged && variation.inStock && (variation.stockQuantity ?? 0) >
      items.filter(item => item.variationId === variation.id).reduce((sum, item) => sum + item.quantity, 0);
  }

  const hasAvailableRoasts = products.some(product => product.variations.some(variationAvailable));
  const pickerProduct = products.find(product => product.id === pickerProductId);
  const pickerEasyCarve = pickerCarving === "easy-carve";
  const sizeVariations = pickerProduct?.variations ?? products.flatMap(product => product.variations);
  const gradeVariations = sizeVariations.filter(variation =>
    pickerCarving === null || variation.easyCarve == null || variation.easyCarve === pickerEasyCarve);
  const pickerGrades = [...new Set(gradeVariations.map(variation => variation.grade))].sort().reverse();
  const seasoningVariations = gradeVariations.filter(variation => pickerGrade === null || pickerGrade === variation.grade);
  const pickerSeasonings = [...new Set(seasoningVariations.map(variation => variation.seasoning ?? "None"))].sort();
  const requiresSeasoning = pickerSeasonings.some(seasoning => seasoning !== "None");
  const pickerVariation = pickerCarving !== null && pickerGrade !== null
    ? seasoningVariations.find(variation => variationAvailable(variation) &&
      (requiresSeasoning ? (variation.seasoning ?? "None") === pickerSeasoning : variation.seasoning === null))
    : undefined;

  function openPicker() {
    setPickerProductId(null);
    setPickerCarving(null);
    setPickerGrade(null);
    setPickerSeasoning(null);
    setPickerOpen(true);
  }

  function addRoast() {
    if (!ordering.isOpen || !pickerProduct || !pickerVariation) return;
    const stock = pickerVariation.stockQuantity ?? 0;

    setItems(current => {
      const existing = current.find(item => item.variationId === pickerVariation.id && item.easyCarve === pickerEasyCarve);
      if (existing) {
        return current.map(item => item.variationId === pickerVariation.id && item.easyCarve === pickerEasyCarve
          ? { ...item, quantity: Math.min(stock, item.quantity + 1) }
          : item);
      }
      return [...current, {
        productId: pickerProduct.id,
        variationId: pickerVariation.id,
        grade: pickerVariation.grade,
        seasoning: pickerVariation.seasoning,
        easyCarve: pickerEasyCarve,
        quantity: 1,
      }];
    });
    setPickerOpen(false);
  }

  function updateQuantity(variation: RoastReservationVariation, quantity: number, easyCarve: boolean) {
    const otherQuantity = items.filter(item => item.variationId === variation.id && item.easyCarve !== easyCarve).reduce((sum, item) => sum + item.quantity, 0);
    const bounded = Math.min((variation.stockQuantity ?? 0) - otherQuantity, Math.max(0, Math.floor(quantity)));
    setItems(current => bounded === 0
      ? current.filter(item => item.variationId !== variation.id || item.easyCarve !== easyCarve)
      : current.map(item => item.variationId === variation.id && item.easyCarve === easyCarve ? { ...item, quantity: bounded } : item));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sampleCatalog) return;
    if (pickerOpen) return;
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError("Enter your first and last name.");
      return;
    }
    const currentOrdering = staff ? ordering : schedule ? getScheduledOrderingStatus("roast", schedule) : getReservationOrderingStatus("roast");
    if (!currentOrdering.isOpen) {
      setError(currentOrdering.message);
      return;
    }
    if (items.length === 0) {
      setError("Add at least one roast to your reservation.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(staff ? "/api/staff/roast-reservations" : "/api/roast-reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickupDate, storeLocationId, customer: { firstName: firstName.trim(), lastName: lastName.trim(), email, phone }, notes, items }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.message ?? "Unable to submit roast reservation.");
        return;
      }
      router.push(`/order-confirmation?orderType=roast&order_id=${encodeURIComponent(String(result.order_id ?? ""))}&order_key=${encodeURIComponent(String(result.order_key ?? ""))}`);
    } catch (submitError) {
      console.error("Roast reservation failed:", submitError);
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
              <h2 className="mt-2 font-heading text-[35px] font-bold uppercase leading-tight sm:text-[41px]">Standing Rib Roast Reservations</h2>
              <p className="mt-3 max-w-2xl font-serif text-sm leading-6 text-neutral-700">{closed ? "Call your preferred store to check availability." : <>Choose your cut, select Prime or Choice, and set your quantity. Pick your pickup date and we’ll have it prepared for you.</>}</p>
              {!closed && ordering.message && <p role="status" className="mt-4 font-heading text-base font-bold text-[#9d321e]">{ordering.message}</p>}
            </div>
            <Image
              src="/images/hand-drawn/bull-color.optimized-4d746bab3a.webp"
              alt="Hand-drawn illustration of a standing rib roast and butcher knife"
              width={520}
              height={300}
              className="mx-auto w-full max-w-sm object-contain md:justify-self-end"
              priority
            />
          </div>
          {!closed && <ol className="mt-6 grid gap-4 border-t border-[#b8aa97] pt-5 sm:grid-cols-3">
            {[
              ["01", "Choose your roast", "Select size, grade and quantity"],
              ["02", "Select your pickup date", "Let us know when to prepare it"],
              ["03", "Reserve online", "We’ll confirm your reservation"],
            ].map(([number, title, caption]) => (
              <li key={number} className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#9d321e] font-heading text-xs font-bold text-white">{number}</span>
                <span>
                  <strong className="block font-heading text-xs font-bold uppercase tracking-[0.12em]">{title}</strong>
                  <span className="mt-1 block font-serif text-xs text-neutral-600">{caption}</span>
                </span>
              </li>
            ))}
          </ol>}
        </header>

        <div className="mb-7 grid gap-7">
          <ReservationPricingPanel
            title="Standing Rib Roasts"
            unit="lb"
            prices={[
              { label: "USDA Choice", description: "100% Midwestern beef", price: "$30.99" },
              { label: "USDA Prime", description: "100% Midwestern beef", price: "$34.99" },
            ]}
            image="/images/pricing-images/ribroast.webp"
            imageAlt="Standing rib roast"
          />
          <div className="col-span-full space-y-3 bg-white p-4 font-serif text-sm leading-6 text-neutral-800 sm:p-6 sm:text-base">
            <div>
              <h3 className="font-bold">Easy Carve Standing Rib Roast</h3>
              <p>
             For our <strong>Easy-Carve Standing Rib Roast</strong>, our skilled butchers trim each roast to perfection, carefully separate the ribs, and tie them back on. You get all the benefits of cooking bone-in with the convenience of easier carving. All of our standing rib roasts are prepared Easy-Carve unless otherwise requested or indicated.
              </p>
            </div>
            <div>
              <h3 className="font-bold">Choose Your Bone Size</h3>
              <p>
                A whole standing rib roast is 7 bones. We also cut 5-bone, 4-bone, 3-bone, and 2-bone roasts.
                Each bone serves approximately 2 people. {!closed && <strong>Indicate below how many bones you would like to pre-order.</strong>}
              </p>
            </div>
            <p>
              <strong>Seasoned or Unseasoned.</strong> We can season your standing rib roast with our Signature Seasoning upon request.
            </p>
          </div>
        </div>
        {closed ? (
          <>
            <HolidayOrderingClosed message={ordering.message ?? undefined} />
            <ReservationArticle type="roast" />
          </>
        ) : products.length === 0 && !awaitingStore ? (
          <div className="border border-[#b8aa97] bg-[#faf8f3] p-6 font-serif text-sm">Standing rib roast options are not currently available. Please check back soon.</div>
        ) : (
          <form {...validationProps} onSubmit={submit} className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
            <CollectionNotice />
            <div className="min-w-0">
            <section className="border border-[#b8aa97] bg-[#faf8f3] p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-[#b8aa97] pb-3">
                <div>
                  <h2 className="font-heading text-lg font-bold uppercase tracking-[0.12em]">Your Roasts</h2>
                  <p className="mt-1 font-heading text-[10px] font-bold uppercase tracking-[0.24em] text-neutral-600">{selectedCount} roast{selectedCount === 1 ? "" : "s"}</p>
                </div>
                <button type="button" onClick={openPicker} disabled={!ordering.isOpen || !hasAvailableRoasts} className="inline-flex cursor-pointer items-center gap-2 bg-neutral-950 px-4 py-3 font-heading text-xs font-bold uppercase tracking-[0.13em] text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50">
                  <Plus aria-hidden="true" className="h-4 w-4" /> Add A Standing Rib Roast
                </button>
              </div>

              {items.length === 0 ? (
                <div className="flex min-h-[270px] flex-col items-center justify-center px-5 py-8 text-center">
                  <Image src="/images/hand-drawn/rib-roast_full.optimized-b724a6b844.webp" alt="Standing rib roast on butcher paper" width={360} height={240} className="mb-3 h-36 w-64 object-contain mix-blend-multiply sm:h-40" />
                  <h3 className="font-serif text-xl font-bold uppercase tracking-[0.05em]">Ready To Build Your Roast?</h3>
                  <p className="mt-1 font-serif text-sm text-neutral-600">Choose your size, grade, and quantity to get started.</p>
                  <button type="button" onClick={openPicker} disabled={!ordering.isOpen || !hasAvailableRoasts} className="mt-5 inline-flex cursor-pointer items-center gap-2 bg-neutral-950 px-6 py-3 font-heading text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50">
                    <Plus aria-hidden="true" className="h-4 w-4" /> Add A Standing Rib Roast
                  </button>
                  {!hasAvailableRoasts && <p className="mt-4 max-w-sm font-serif text-xs text-amber-900">Reservation availability is being updated. Please check back soon.</p>}
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map(item => {
                    const product = products.find(entry => entry.id === item.productId)!;
                    const variation = product.variations.find(entry => entry.id === item.variationId)!;
                    const max = variation.stockQuantity ?? item.quantity;
                    return (
                      <div key={`${item.variationId}-${item.easyCarve}`} className="flex flex-wrap items-center justify-between gap-4 border border-[#d8cec0] bg-white p-4 sm:px-5">
                        <div><h3 className="font-heading text-base font-bold uppercase">{product.name}</h3><p className="mt-1 font-serif text-sm text-neutral-600">{[variation.grade, variation.seasoning, item.easyCarve ? "Easy Carve" : "Non-Easy Carve"].filter(Boolean).join(" / ")}</p></div>
                        <div className="flex items-center gap-2">
                          <button type="button" aria-label={`Decrease ${product.name} ${variation.grade} quantity`} disabled={item.quantity <= 1} onClick={() => updateQuantity(variation, item.quantity - 1, item.easyCarve)} className="grid h-10 w-10 cursor-pointer place-items-center border border-[#2d2d2d] disabled:cursor-not-allowed disabled:opacity-35"><Minus aria-hidden="true" className="h-4 w-4" /></button>
                          <input aria-label={`Quantity for ${product.name} ${variation.grade}`} type="number" min={1} max={max} value={item.quantity} onChange={event => updateQuantity(variation, Number(event.target.value), item.easyCarve)} className="h-10 w-16 border border-[#2d2d2d] bg-white text-center font-heading text-base font-bold" />
                          <button type="button" aria-label={`Increase ${product.name} ${variation.grade} quantity`} disabled={item.quantity >= max} onClick={() => updateQuantity(variation, item.quantity + 1, item.easyCarve)} className="grid h-10 w-10 cursor-pointer place-items-center border border-[#2d2d2d] disabled:cursor-not-allowed disabled:opacity-35"><Plus aria-hidden="true" className="h-4 w-4" /></button>
                          <button type="button" aria-label={`Remove ${product.name} ${variation.grade}`} onClick={() => updateQuantity(variation, 0, item.easyCarve)} className="ml-1 grid h-10 w-10 cursor-pointer place-items-center text-neutral-500 hover:text-[#9d321e]"><X aria-hidden="true" className="h-5 w-5" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {pickerOpen && (
                <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 pb-[env(safe-area-inset-bottom)] sm:items-center sm:p-6" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setPickerOpen(false); }}>
                  <section ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="roast-picker-title" aria-describedby="roast-picker-help" className="max-h-[calc(100dvh_-_env(safe-area-inset-bottom))] w-full overflow-y-auto overscroll-contain border-2 border-neutral-950 bg-[#faf8f3] p-4 sm:max-h-[calc(100dvh_-_3rem)] sm:max-w-3xl sm:p-6">
                    <div className="flex items-center justify-between gap-4">
                      <h2 id="roast-picker-title" className="text-lg font-black uppercase tracking-[0.12em]">Add a Standing Rib Roast</h2>
                      <button type="button" onClick={() => setPickerOpen(false)} aria-label="Close roast picker" className="grid h-10 w-10 cursor-pointer place-items-center"><X aria-hidden="true" className="h-5 w-5" /></button>
                    </div>
                    <p id="roast-picker-help" className="mt-1 text-sm text-neutral-700">Choose one option in each required group.</p>
                    <div className="mt-5 space-y-4">
                      <ReservationChoiceTiles title="Size" name="roast-size" value={pickerProductId} onChange={id => {
                        setPickerProductId(id);
                        setPickerCarving(null);
                        setPickerGrade(null);
                        setPickerSeasoning(null);
                      }} choices={sortedProducts.map(product => {
                        const bones = roastBoneCount(product.name);
                        return { value: product.id, label: bones ? `${bones} Bone` : product.name, icon: Beef, unavailable: !product.variations.some(variationAvailable) };
                      })} />
                      <ReservationChoiceTiles title="Carving style" name="roast-carving"
                        description="Our skilled butchers trim each roast to perfection, carefully separate the ribs, and tie them back on. You get all the benefits of cooking bone-in with the convenience of easier carving."
                        value={pickerCarving} onChange={carving => {
                        setPickerCarving(carving);
                        setPickerGrade(null);
                        setPickerSeasoning(null);
                      }} choices={[
                        { value: "easy-carve", label: "Easy Carve", icon: Scissors, unavailable: !sizeVariations.some(variation => variation.easyCarve !== false && variationAvailable(variation)) },
                        { value: "non-easy-carve", label: "Non-Easy Carve", icon: ChefHat, unavailable: !sizeVariations.some(variation => variation.easyCarve !== true && variationAvailable(variation)) },
                      ]} />
                      <ReservationChoiceTiles title="Grade" name="roast-grade" value={pickerGrade} onChange={grade => {
                        setPickerGrade(grade);
                        setPickerSeasoning(null);
                      }} choices={pickerGrades.map(grade => ({
                        value: grade, label: grade,
                        logo: grade === "USDA Prime" ? "/images/grades/usda-prime.png" : "/images/grades/usda-choice.png",
                        unavailable: !gradeVariations.some(variation => variation.grade === grade && variationAvailable(variation)),
                      }))} />
                      {requiresSeasoning && (
                        <ReservationChoiceTiles title="Seasoning" name="roast-seasoning" value={pickerSeasoning} onChange={setPickerSeasoning}
                          choices={pickerSeasonings.map(seasoning => ({
                            value: seasoning, label: seasoning === "None" ? "No seasoning" : seasoning,
                            icon: seasoning === "Seasoned" ? Sparkles : Beef,
                            unavailable: !seasoningVariations.some(variation => (variation.seasoning ?? "None") === seasoning && variationAvailable(variation)),
                          }))} />
                      )}
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <button type="button" onClick={() => setPickerOpen(false)} className="cursor-pointer border border-neutral-950 px-4 py-3 text-xs font-black uppercase tracking-[0.12em]">Cancel</button>
                      <button type="button" onClick={addRoast} disabled={!ordering.isOpen || !pickerProduct || !pickerVariation} className="cursor-pointer bg-neutral-950 px-4 py-3 text-xs font-black uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:opacity-40">Add Roast</button>
                    </div>
                  </section>
                </div>
              )}
            </section>
            <ReservationArticle type="roast" />
            </div>

            <aside className="self-start border border-[#b8aa97] bg-[#faf8f3] p-5 sm:p-6">
              <h2 className="font-heading text-lg font-bold uppercase tracking-[0.12em]">Pickup & Contact</h2>
              <p className="mt-1 font-serif text-xs text-neutral-600">Where and when should we prepare your order?</p>
              <div className="mt-5 space-y-4">
                <PickupStoreSelector locked={Boolean(initialStoreLocationId)} value={storeLocationId} onChange={setStoreLocationId} disabled={isSubmitting} />
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">Pickup date
                  <input required type="date" aria-describedby="roast-date-help" min={pickupDateBounds.minDate} max={pickupDateBounds.maxDate} value={pickupDate} onChange={event => setPickupDate(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                  <span id="roast-date-help" className="mt-2 block font-body text-xs font-normal normal-case tracking-normal text-neutral-600">Click to pick date.</span>
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                  First name
                  <input required name="firstName" autoComplete="given-name" value={firstName} onChange={event => setFirstName(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                  Last name
                  <input required name="lastName" autoComplete="family-name" value={lastName} onChange={event => setLastName(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">Email (optional)
                  <input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">Phone
                  <input required type="tel" inputMode="tel" maxLength={80} placeholder="(619) 555-1234" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} className="mt-2 block w-full border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
                <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">Notes for the butcher (optional)
                  <textarea maxLength={500} rows={4} value={notes} onChange={event => setNotes(event.target.value)} className="mt-2 block w-full resize-y border border-neutral-950 bg-[#f4f4f4] px-3 py-3 text-sm font-normal normal-case tracking-normal" />
                </label>
              </div>
              {error && <p role="alert" className="mt-5 border border-red-700 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
              {sampleCatalog && <p className="mt-4 text-sm text-neutral-700">Local preview with sample inventory. Reservations are disabled for these items.</p>}
              <button type="submit" disabled={sampleCatalog || !ordering.isOpen || isSubmitting || items.length === 0} className="mt-6 w-full bg-[#9d321e] px-5 py-4 font-heading text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-[#762415] disabled:cursor-not-allowed disabled:opacity-50">{isSubmitting ? "Submitting Reservation..." : "Reserve My Roasts"}</button>
              <p className="mt-4 font-serif text-xs leading-5 text-neutral-600">No payment is collected online. Your reservation will be sent directly to our meat department for preparation.</p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
