/**
 * The picture WhatsApp, Instagram and Facebook show when a product link is
 * shared: /products/{slug}/share-image?color=Black
 *
 * 1200 × 630 (the size link previews use for a big picture), as a JPEG (the
 * format every app accepts; stored photos are WebP). The product's photo, in
 * the shared colour, sits whole in the middle over a soft blurred copy of
 * itself, so a tall clothing photo is never cropped. Cached for a day.
 */
import sharp from "sharp";

import { coverFor } from "@/lib/colour-photos";
import { getProductBySlug } from "@/lib/server/catalog";

export const runtime = "nodejs";

const WIDTH = 1200;
const HEIGHT = 630;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const colour = new URL(request.url).searchParams.get("color");
  const product = await getProductBySlug(id);
  const photo = product && product.status === "active" ? coverFor(product, colour) : "";
  if (!photo) return new Response("Not found", { status: 404 });

  try {
    const source = await fetch(new URL(photo, request.url), { cache: "force-cache" });
    if (!source.ok) throw new Error(`photo ${source.status}`);
    const input = Buffer.from(await source.arrayBuffer());

    const backdrop = await sharp(input)
      .resize(WIDTH, HEIGHT, { fit: "cover" })
      .blur(28)
      .modulate({ brightness: 1.08, saturation: 0.85 })
      .toBuffer();
    const front = await sharp(input).resize({ height: HEIGHT, width: WIDTH, fit: "inside" }).toBuffer();

    const image = await sharp(backdrop)
      .composite([{ input: front, gravity: "center" }])
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    return new Response(new Uint8Array(image), {
      headers: {
        "content-type": "image/jpeg",
        "content-length": String(image.length),
        "cache-control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    console.warn("Share image failed:", error);
    return new Response("Could not make the picture", { status: 502, headers: { "cache-control": "no-store" } });
  }
}
