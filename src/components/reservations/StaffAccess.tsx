import Link from "next/link";
import type { ReservationType } from "@/data/storeLocations";

const action = "/staff/auth";

export function StaffLogin({ type, storeId, error }: { type?: ReservationType; storeId?: string; error?: string }) {
  return (
    <main id="main-content" className="grid min-h-svh place-items-center bg-wood-texture px-5 py-12">
      <section className="w-full max-w-md border-t-4 border-[#9d321e] bg-[#faf8f3] p-7 text-neutral-950 shadow-xl sm:p-10">
        <p className="font-heading text-xs font-bold uppercase tracking-[0.18em] text-[#9d321e]">Iowa Meat Farms &amp; Siesel’s Meats</p>
        <h1 className="mt-3 font-heading text-3xl font-bold uppercase">Staff holiday ordering</h1>
        <p className="my-4 font-serif">Sign in once for all reservations. Your session ends at midnight Pacific.</p>
        {error && <p role="alert" className="mb-4 text-red-800">
          {error === "denied" ? "This WordPress account does not have staff ordering access. Contact a manager."
            : error === "logout" ? "This site is signed out. Please also sign out of WordPress before leaving this device."
            : "Sign-in expired or could not be verified. Please try again."}
        </p>}
        <form action={action} method="post">
          {type && <input type="hidden" name="type" value={type} />}
          {storeId && <input type="hidden" name="store" value={storeId} />}
          <button className="w-full cursor-pointer bg-neutral-950 p-3 font-bold text-white hover:bg-[#9d321e]" type="submit">Sign in with WordPress</button>
        </form>
        <Link className="mt-5 inline-block underline" href="/">Back to the website</Link>
      </section>
    </main>
  );
}

export function StaffBar({ name }: { name: string }) {
  return (
    <div className="bg-amber-50 px-5 py-4 text-neutral-950">
      <form className="mx-auto flex max-w-7xl items-center justify-between gap-4" action={action} method="post">
        <p><strong>Staff ordering · {name}</strong> · Confirm availability in store. Sign out before leaving a shared device.</p>
        <input type="hidden" name="action" value="logout" />
        <button className="shrink-0 cursor-pointer p-2 font-bold underline" type="submit" title="Sign out of ordering and WordPress">Sign out</button>
      </form>
    </div>
  );
}
