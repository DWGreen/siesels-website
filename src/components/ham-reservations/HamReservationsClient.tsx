"use client";

import ReservationPricingPanel from "@/components/reservations/ReservationPricingPanel";
import CollectionNotice from "@/components/privacy/CollectionNotice";

import { useAccessibleValidation } from "@/hooks/useAccessibleValidation";

import { useAccessibleModal } from "@/hooks/useAccessibleModal";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Minus, Plus, X } from "lucide-react";
import { UNTRACKED_HAM_QUANTITY_LIMIT, type HamReservationProduct, type HamReservationVariation } from "@/services/hamReservations";
import { reservationStoreLocations } from "@/data/storeLocations";
import ReservationArticle from "@/components/reservations/ReservationArticle";
import PickupStoreSelector from "@/components/reservations/PickupStoreSelector";
import { useReservationOrdering } from "@/hooks/useReservationOrdering";
import { getReservationOrderingStatus, getReservationPickupDateBounds, isReservationPickupDateAllowed } from "@/utils/reservationOrdering";

type SelectedHam = { productId: number; variationId: number; quantity: number };
type Props = { products: HamReservationProduct[]; initialStoreLocationId?: string; staff?: boolean; awaitingStore?: boolean };

const hamImage = "/images/products/kruse-ham.optimized-23bbc43576.webp";
const fieldClass = "mt-2 block w-full min-w-0 border border-neutral-950 bg-white px-3 py-3 text-sm font-normal normal-case tracking-normal";
const addClass = "inline-flex cursor-pointer items-center justify-center gap-2 bg-neutral-950 px-4 py-3 font-heading text-xs font-bold uppercase tracking-[0.13em] text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50";

function variationSelections(variation: HamReservationVariation): Record<string, string> {
  return Object.fromEntries(variation.attributes.map(({ attribute, value }) => [attribute, value]));
}

function attributeNames(product: HamReservationProduct) {
  return [...new Set(product.variations.flatMap(variation => variation.attributes.map(({ attribute }) => attribute)))];
}

function isHamTypeAttribute(attribute: string) {
  const normalized = attribute.toLowerCase().replace(/^pa[_-]/, "").replace(/[^a-z0-9]/g, "");
  return normalized === "typeofham" || normalized === "smoked";
}

function isHamTypeOption(value: string) {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, "");
  return normalized.includes("kruseham") || normalized.includes("signaturesmokedham");
}

function matchesSelections(variation: HamReservationVariation, selections: Record<string, string>, names: string[]) {
  return names.every(name => variation.attributes.some(({ attribute, value }) => attribute === name && value === selections[name]));
}

export default function HamReservationsClient({ products, initialStoreLocationId, awaitingStore = false, staff = false }: Props) {
  const validationProps = useAccessibleValidation();
  const router = useRouter();
  const publicOrdering = useReservationOrdering("ham");
  const ordering = staff ? { isOpen: true, message: "Staff holiday reservations" } : publicOrdering;
  const pickupDateBounds = getReservationPickupDateBounds("ham");
  const [items, setItems] = useState<SelectedHam[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [productId, setProductId] = useState<number | null>(null);
  const [hamType, setHamType] = useState("");
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [pickupDate, setPickupDate] = useState("");
  const [storeLocationId, setStoreLocationId] = useState(initialStoreLocationId ?? "");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const dialogRef = useAccessibleModal<HTMLElement>(pickerOpen, () => setPickerOpen(false));
  const hamTypeRef = useRef<HTMLSelectElement>(null);
  const sizeRef = useRef<HTMLSelectElement>(null);


  function maximumQuantity(product: HamReservationProduct, variation: HamReservationVariation, lines = items) {
    if (!variation.inStock) return 0;
    if (!variation.stockManaged) return UNTRACKED_HAM_QUANTITY_LIMIT;
    if (variation.stockQuantity === null ||
      !Number.isFinite(variation.stockQuantity)) return 0;
    const parentStock = product.variations.find(entry => entry.usesParentStock)?.stockQuantity;
    const stock = variation.usesParentStock
      ? Math.min(variation.stockQuantity, parentStock ?? 0)
      : variation.stockQuantity;
    const otherQuantity = variation.usesParentStock
      ? lines.reduce((total, item) => item.productId === product.id && item.variationId !== variation.id &&
        product.variations.some(entry => entry.id === item.variationId && entry.usesParentStock)
        ? total + item.quantity : total, 0)
      : 0;
    return Math.max(0, Math.floor(stock) - otherQuantity);
  }

  function remainingQuantity(product: HamReservationProduct, variation: HamReservationVariation, lines = items) {
    return maximumQuantity(product, variation, lines) -
      (lines.find(item => item.productId === product.id && item.variationId === variation.id)?.quantity ?? 0);
  }

  const availableProducts = products.filter(product => product.variations.some(variation => remainingQuantity(product, variation) > 0));
  const hamTypeAttribute = products.flatMap(product => product.variations.flatMap(variation => variation.attributes))
    .find(attribute => isHamTypeAttribute(attribute.name) || isHamTypeAttribute(attribute.attribute) || isHamTypeOption(attribute.value))?.attribute;
  const hamTypes = hamTypeAttribute
    ? [...new Set(products.flatMap(product => product.variations
      .flatMap(variation => variation.attributes
        .filter(attribute => attribute.attribute === hamTypeAttribute)
        .map(attribute => attribute.value))))]
    : [];
  const availableHamTypes = new Set(hamTypeAttribute
    ? products.flatMap(product => product.variations
      .filter(variation => remainingQuantity(product, variation) > 0)
      .flatMap(variation => variation.attributes
        .filter(attribute => attribute.attribute === hamTypeAttribute)
        .map(attribute => attribute.value)))
    : []);
  const availableSizes = hamTypeAttribute && hamType
    ? products.filter(product => product.variations.some(variation =>
      variation.attributes.some(attribute => attribute.attribute === hamTypeAttribute && attribute.value === hamType) &&
      remainingQuantity(product, variation) > 0))
    : [];
  const pickerProduct = products.find(product => product.id === productId);
  const pickerAttributes = pickerProduct
    ? attributeNames(pickerProduct).filter(attribute => !isHamTypeAttribute(attribute))
    : [];
  const pickerSelectionNames = pickerProduct && hamTypeAttribute
    ? [hamTypeAttribute, ...pickerAttributes]
    : pickerAttributes;
  const pickerVariation = pickerProduct?.variations.find(variation => matchesSelections(variation, selections, pickerSelectionNames));
  const pickerAvailable = Boolean(pickerProduct && pickerVariation && remainingQuantity(pickerProduct, pickerVariation) > 0);
  const selectedCount = items.reduce((total, item) => total + item.quantity, 0);

  function openPicker() {
    setHamType("");
    setProductId(null);
    setSelections({});
    setPickerOpen(true);
  }

  function changeHamType(nextHamType: string) {
    setHamType(nextHamType);
    setProductId(null);
    setSelections(hamTypeAttribute && nextHamType ? { [hamTypeAttribute]: nextHamType } : {});
  }

  function changeProduct(nextProductId: number) {
    const product = products.find(entry => entry.id === nextProductId);
    const first = product?.variations.find(variation =>
      remainingQuantity(product, variation) > 0 &&
      (!hamTypeAttribute || variation.attributes.some(attribute => attribute.attribute === hamTypeAttribute && attribute.value === hamType)));
    if (!product || !first) return;
    setProductId(product.id);
    setSelections(variationSelections(first));
  }

  function changeAttribute(attribute: string, value: string, index: number) {
    if (!pickerProduct) return;
    const nextSelections = { ...selections, [attribute]: value };
    const prefix = pickerSelectionNames.slice(0, index + 2);
    const matching = pickerProduct.variations.find(variation =>
      matchesSelections(variation, nextSelections, prefix) && remainingQuantity(pickerProduct, variation) > 0);
    if (matching) setSelections(variationSelections(matching));
  }

  function addHam() {
    if (!ordering.isOpen || !pickerProduct || !pickerVariation || !pickerAvailable || submittingRef.current) return;
    setItems(current => {
      if (remainingQuantity(pickerProduct, pickerVariation, current) <= 0) return current;
      const existing = current.find(item => item.productId === pickerProduct.id && item.variationId === pickerVariation.id);
      return existing
        ? current.map(item => item === existing ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { productId: pickerProduct.id, variationId: pickerVariation.id, quantity: 1 }];
    });
    setPickerOpen(false);
    setError(null);
  }

  function updateQuantity(product: HamReservationProduct, variation: HamReservationVariation, quantity: number) {
    if (!Number.isFinite(quantity) || submittingRef.current) return;
    setItems(current => {
      const maximum = maximumQuantity(product, variation, current);
      if (maximum < 1) return current.filter(item => item.productId !== product.id || item.variationId !== variation.id);
      const bounded = Math.min(maximum, Math.max(1, Math.floor(quantity)));
      return current.map(item => item.productId === product.id && item.variationId === variation.id ? { ...item, quantity: bounded } : item);
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    const currentOrdering = getReservationOrderingStatus("ham");
    if (!staff && !currentOrdering.isOpen) {
      setError(currentOrdering.message);
      return;
    }
    if (!items.length) {
      setError("Add at least one ham to your reservation.");
      return;
    }
    if (items.some(item => {
      const product = products.find(entry => entry.id === item.productId);
      const variation = product?.variations.find(entry => entry.id === item.variationId);
      return !product || !variation || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > maximumQuantity(product, variation);
    })) {
      setError("One of your ham selections is no longer available in that quantity.");
      return;
    }
    if (!firstName.trim() || !lastName.trim() || !isReservationPickupDateAllowed("ham", pickupDate) ||
      !reservationStoreLocations.some(location => location.id === storeLocationId)) {
      setError("Enter your contact details and choose a valid pickup date and location.");
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const response = await fetch(staff ? "/api/staff/ham-reservations" : "/api/ham-reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupDate,
          storeLocationId,
          customer: { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), phone: phone.trim() },
          notes,
          items: items.map(({ productId, variationId, quantity }) => ({ productId, variationId, quantity })),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(typeof result.message === "string" ? result.message : "Unable to submit ham reservation.");
        return;
      }
      router.push(`/order-confirmation?orderType=ham&order_id=${encodeURIComponent(String(result.order_id ?? ""))}&order_key=${encodeURIComponent(String(result.order_key ?? ""))}`);
    } catch {
      setError("Unable to submit reservation. Please try again.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-svh flex-1 overflow-hidden bg-white px-5 py-10 text-neutral-950 sm:px-8 lg:py-14">
      {initialStoreLocationId && products.length === 0 && <div className="mx-auto mb-4 max-w-6xl"><PickupStoreSelector locked value={storeLocationId} onChange={setStoreLocationId} disabled={isSubmitting} /></div>}
      <div className="relative mx-auto max-w-6xl">
        <header className="mb-7 border-b-2 border-[#2d2d2d] pb-6">
          <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(250px,0.72fr)]">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.24em] text-[#9d321e]">Holiday Orders</p>
              <h2 className="mt-2 font-heading text-[35px] font-bold uppercase leading-tight sm:text-[41px]">Holiday Ham Reservations</h2>
              <p className="mt-3 max-w-2xl font-serif text-sm leading-6 text-neutral-700">Reserve your holiday ham for pickup at Siesel&apos;s Meats or Iowa Meat Farms.</p>
              {ordering.message && <p role="status" className="mt-4 font-heading text-base font-bold text-[#9d321e]">{ordering.message}</p>}
            </div>
            <Image src="/images/hand-drawn/pig.optimized-49c6f5a194.webp" alt="Hand-drawn holiday ham illustration" width={520} height={300} className="mx-auto w-full max-w-sm object-contain md:justify-self-end" priority />
          </div>
          <ol className="mt-6 grid gap-4 border-t border-[#b8aa97] pt-5 sm:grid-cols-3">
            {[
              ["01", "Choose your ham", "Select size, options and quantity"],
              ["02", "Select your pickup date", "Let us know when to prepare it"],
              ["03", "Reserve online", "We’ll confirm your reservation"],
            ].map(([number, title, caption]) => (
              <li key={number} className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#9d321e] font-heading text-xs font-bold text-white">{number}</span>
                <span><strong className="block font-heading text-xs font-bold uppercase tracking-[0.12em]">{title}</strong><span className="mt-1 block font-serif text-xs text-neutral-600">{caption}</span></span>
              </li>
            ))}
          </ol>
        </header>

        <form {...validationProps} onSubmit={submit} className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
          <CollectionNotice />
          <div className="col-span-full grid gap-2">
            <ReservationPricingPanel
              title="Siesel's Signature Smoked Ham"
              price="$5.49"
              image="/images/pricing-images/smoked-ham.webp"
              imageAlt="Siesel's signature smoked ham"
            />
            <ReservationPricingPanel
              title="Kruse Ham"
              price="$4.49"
              image="/images/pricing-images/kruse-ham.webp"
              imageAlt="Kruse ham"
              imageSide="right"
            />
          </div>
          <div className="min-w-0">
            <section className="min-w-0 border border-[#b8aa97] bg-[#faf8f3] p-4 sm:p-6" aria-labelledby="ham-selections-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-[#b8aa97] pb-3">
              <div>
                <h2 id="ham-selections-title" className="font-heading text-lg font-bold uppercase tracking-[0.12em]">Your Hams</h2>
                <p aria-live="polite" className="mt-1 font-heading text-[10px] font-bold uppercase tracking-[0.24em] text-neutral-600">{selectedCount} ham{selectedCount === 1 ? "" : "s"}</p>
              </div>
              <button type="button" onClick={openPicker} disabled={!ordering.isOpen || isSubmitting || !availableProducts.length} className={addClass}><Plus aria-hidden="true" className="h-4 w-4 shrink-0" /> Add A Ham</button>
            </div>

            {items.length === 0 ? (
              <div className="flex min-h-[270px] flex-col items-center justify-center px-3 py-8 text-center">
                <Image src={hamImage} alt="Holiday ham from Siesel's Meats" width={360} height={240} className="mb-5 h-40 w-full max-w-64 object-contain" />
                <h3 className="font-serif text-xl font-bold uppercase">Holiday Hams</h3>
                <button type="button" onClick={openPicker} disabled={!ordering.isOpen || isSubmitting || !availableProducts.length} className={`${addClass} mt-5`}><Plus aria-hidden="true" className="h-4 w-4 shrink-0" /> Add A Ham</button>
                {!awaitingStore && !availableProducts.length && <p role="status" className="mt-4 max-w-sm font-serif text-sm text-neutral-600">Holiday ham options are currently unavailable. Please check back soon.</p>}
              </div>
            ) : (
              <div className="space-y-3">
                {items.map(item => {
                  const product = products.find(entry => entry.id === item.productId);
                  const variation = product?.variations.find(entry => entry.id === item.variationId);
                  if (!product || !variation) return null;
                  const maximum = maximumQuantity(product, variation);
                  const attributes = variation.attributes.map(({ value }) => value).join(" / ");
                  const label = [product.name, attributes].filter(Boolean).join(" / ");
                  return (
                    <div key={`${item.productId}-${item.variationId}`} className="flex flex-wrap items-center justify-between gap-4 border border-[#d8cec0] bg-white p-4 sm:px-5">
                      <div className="min-w-0"><h3 className="break-words font-heading text-base font-bold uppercase">{product.name}</h3>{attributes && <p className="mt-1 break-words font-serif text-sm text-neutral-600">{attributes}</p>}</div>
                      <div className="flex items-center gap-2">
                        <button type="button" aria-label={`Decrease ${label} quantity`} disabled={isSubmitting || item.quantity <= 1} onClick={() => updateQuantity(product, variation, item.quantity - 1)} className="grid h-10 w-10 cursor-pointer place-items-center border border-[#2d2d2d] disabled:cursor-not-allowed disabled:opacity-35"><Minus aria-hidden="true" className="h-4 w-4" /></button>
                        <input aria-label={`Quantity for ${label}`} type="number" min={1} max={maximum} step={1} disabled={isSubmitting} value={item.quantity} onChange={event => updateQuantity(product, variation, event.target.valueAsNumber)} className="h-10 w-16 border border-[#2d2d2d] bg-white text-center font-heading text-base font-bold" />
                        <button type="button" aria-label={`Increase ${label} quantity`} disabled={isSubmitting || item.quantity >= maximum} onClick={() => updateQuantity(product, variation, item.quantity + 1)} className="grid h-10 w-10 cursor-pointer place-items-center border border-[#2d2d2d] disabled:cursor-not-allowed disabled:opacity-35"><Plus aria-hidden="true" className="h-4 w-4" /></button>
                        <button type="button" aria-label={`Remove ${label}`} disabled={isSubmitting} onClick={() => setItems(current => current.filter(entry => entry.productId !== product.id || entry.variationId !== variation.id))} className="grid h-10 w-10 cursor-pointer place-items-center text-neutral-500 hover:text-[#9d321e] disabled:opacity-35"><X aria-hidden="true" className="h-5 w-5" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
            <ReservationArticle type="ham" />
            </div>

          <aside className="min-w-0 self-start border border-[#b8aa97] bg-[#faf8f3] p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold uppercase tracking-[0.12em]">Pickup &amp; Contact</h2>
            <fieldset disabled={isSubmitting} className="mt-5 min-w-0 space-y-4">
              <legend className="sr-only">Pickup and contact details</legend>
              <PickupStoreSelector locked={Boolean(initialStoreLocationId)} value={storeLocationId} onChange={setStoreLocationId} disabled={isSubmitting} />
              <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">Pickup date
                <input required type="date" min={pickupDateBounds.minDate} max={pickupDateBounds.maxDate} value={pickupDate} onChange={event => setPickupDate(event.target.value)} className={fieldClass} />
              </label>
              <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                First name
                <input required name="firstName" autoComplete="given-name" value={firstName} onChange={event => setFirstName(event.target.value)} className={fieldClass} />
              </label>
              <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">
                Last name
                <input required name="lastName" autoComplete="family-name" value={lastName} onChange={event => setLastName(event.target.value)} className={fieldClass} />
              </label>
              <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">Email (optional)
                <input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className={fieldClass} />
              </label>
              <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">Phone
                <input required type="tel" inputMode="tel" maxLength={80} placeholder="(619) 555-1234" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} className={fieldClass} />
              </label>
              <label className="block font-heading text-[10px] font-bold uppercase tracking-[0.15em]">Notes for the butcher (optional)
                <textarea maxLength={500} rows={4} value={notes} onChange={event => setNotes(event.target.value)} className={`${fieldClass} resize-y`} />
              </label>
            </fieldset>
            {error && <p role="alert" className="mt-5 border border-red-700 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
            <button type="submit" disabled={!ordering.isOpen || isSubmitting || !items.length} className="mt-6 w-full cursor-pointer bg-[#9d321e] px-5 py-4 font-heading text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-[#762415] disabled:cursor-not-allowed disabled:opacity-50">{isSubmitting ? "Submitting Reservation..." : "Reserve My Hams"}</button>
            <p className="mt-4 font-serif text-xs leading-5 text-neutral-600">No payment is collected online. Your reservation will be sent directly to our meat department for preparation.</p>
          </aside>
        </form>

        {pickerOpen && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 pb-[env(safe-area-inset-bottom)] sm:items-center sm:p-6" onMouseDown={event => { if (event.target === event.currentTarget) setPickerOpen(false); }}>
            <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="ham-picker-title" className="max-h-[90svh] w-full overflow-y-auto border-2 border-neutral-950 bg-[#faf8f3] p-6 sm:max-w-lg">
              <div className="flex items-center justify-between gap-4">
                <h2 id="ham-picker-title" className="font-heading text-lg font-bold uppercase tracking-[0.12em]">Add A Holiday Ham</h2>
                <button type="button" onClick={() => setPickerOpen(false)} aria-label="Close ham picker" className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center"><X aria-hidden="true" className="h-5 w-5" /></button>
              </div>
              <div className="mt-5 space-y-4">
                {hamTypeAttribute && <label className="block font-heading text-xs font-bold uppercase tracking-[0.1em]">Type of ham
                  <select ref={hamTypeRef} required value={hamType} onChange={event => changeHamType(event.target.value)} className={fieldClass}>
                    <option value="" disabled>Select Type Of Ham</option>
                    {hamTypes.map(type => <option key={type} value={type} disabled={!availableHamTypes.has(type)}>{type}{!availableHamTypes.has(type) ? " (Unavailable)" : ""}</option>)}
                  </select>
                </label>}
                <label className="block font-heading text-xs font-bold uppercase tracking-[0.1em]">Size
                  <select ref={sizeRef} required disabled={!hamType || !availableSizes.length} aria-describedby="ham-size-help" value={productId ?? ""} onChange={event => changeProduct(Number(event.target.value))} className={fieldClass}>
                    <option value="" disabled>Select Size</option>
                    {availableSizes.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
                  </select>
                  <span id="ham-size-help" className="mt-2 block font-body text-xs font-normal normal-case tracking-normal text-neutral-600">Choose your ham size.</span>
                </label>
                {pickerAttributes.map((attribute, index) => {
                  const compatible = pickerProduct?.variations.filter(variation =>
                    matchesSelections(variation, selections, pickerSelectionNames.slice(0, index + 1))) ?? [];
                  const options = [...new Set(compatible.flatMap(variation =>
                    variation.attributes.filter(entry => entry.attribute === attribute).map(({ value }) => value)))];
                  const helpId = `ham-attribute-${index}-help`;
                  return (
                    <label key={attribute} className="block font-heading text-xs font-bold uppercase tracking-[0.1em]">{pickerProduct?.variations.flatMap(variation => variation.attributes).find(entry => entry.attribute === attribute)?.name ?? attribute}
                      <select aria-describedby={helpId} value={selections[attribute] ?? ""} onChange={event => changeAttribute(attribute, event.target.value, index)} className={fieldClass}>
                        {options.map(option => {
                          const available = Boolean(pickerProduct && compatible.some(variation =>
                            variation.attributes.some(entry => entry.attribute === attribute && entry.value === option) &&
                            remainingQuantity(pickerProduct, variation) > 0));
                          return <option key={option} value={option} disabled={!available}>{option}{!available ? " (Unavailable)" : ""}</option>;
                        })}
                      </select>
                      <span id={helpId} className="mt-2 block font-body text-xs font-normal normal-case tracking-normal text-neutral-600">Choose {attribute} for your selected ham.</span>
                    </label>
                  );
                })}
              </div>
              {pickerProduct && !pickerAvailable && <p role="status" className="mt-4 font-serif text-sm text-[#9d321e]">This selection is unavailable in an additional quantity.</p>}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setPickerOpen(false)} className="cursor-pointer border border-neutral-950 px-4 py-3 font-heading text-xs font-bold uppercase tracking-[0.12em]">Cancel</button>
                <button type="button" onClick={addHam} disabled={!ordering.isOpen || isSubmitting || !pickerAvailable} className={addClass}><Plus aria-hidden="true" className="h-4 w-4 shrink-0" /> Add Ham</button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}