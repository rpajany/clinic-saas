import { apiRoute, ApiError, parseObjectId } from "@/lib/api-handler";
import { getPrescriptionForPrint, loadPrescription } from "@/lib/prescriptions/queries";
import { buildPrescriptionPdf } from "@/lib/prescriptions/pdf";

export const dynamic = "force-dynamic";

/**
 * GET /api/prescriptions/:id/pdf[?paper=a4|a5][&inline=1]
 * The prescription as a PDF file. Built from the snapshot saved at issue time, so every copy is identical.
 * Only issued (or cancelled) prescriptions can be printed. Files are never public: a signed-in user
 * who may view prescriptions of this clinic is needed.
 */
export const GET = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "prescription id");
  const rx = await getPrescriptionForPrint(user, id);
  if (!rx) {
    // Say why: a draft exists but cannot be printed yet, or there is nothing here for this user.
    const draft = await loadPrescription(user, id);
    if (draft) throw new ApiError("Issue the prescription before printing it.", 409);
    throw new ApiError("Prescription not found.", 404);
  }

  const query = new URL(request.url).searchParams;
  const paper = ["a4", "a5"].includes(query.get("paper")) ? query.get("paper") : undefined;
  const bytes = await buildPrescriptionPdf(rx, { paper });

  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(bytes.length),
      "Content-Disposition": `${query.get("inline") === "1" ? "inline" : "attachment"}; filename="${rx.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}, { permission: "prescriptions:view" });
