import { auth } from "@/lib/auth";
import { buildExport } from "@/lib/server/services/export.service";

const TYPES = { csv: "text/csv", json: "application/json" } as const;

export async function GET(_req: Request, ctx: { params: Promise<{ format: string }> }) {
  const session = await auth();
  const accountId = session?.user?.id;
  if (!accountId) return new Response("Unauthorized", { status: 401 });
  const { format } = await ctx.params;
  if (format !== "csv" && format !== "json") return new Response("Not found", { status: 404 });
  const body = await buildExport(accountId, format, new Date().toISOString());
  return new Response(body, {
    headers: {
      "Content-Type": `${TYPES[format]}; charset=utf-8`,
      "Content-Disposition": `attachment; filename="halterego-export.${format}"`,
    },
  });
}
