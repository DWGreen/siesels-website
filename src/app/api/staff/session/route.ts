import { getStaffSession } from "@/lib/staffAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ authenticated: !!(await getStaffSession()) }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
