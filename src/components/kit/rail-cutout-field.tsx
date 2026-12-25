"use client";

import { useRef, useState } from "react";
import { Camera, ImageIcon, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { cutoutFor } from "@/lib/cutout";
import { uploadImage } from "@/lib/media-client";

/**
 * The hanger photo: the one picture the home-page rail hangs.
 *
 * The owner photographs the piece on a hanger against a plain wall. The
 * background is removed here in the browser, the result is shown hanging on a
 * small rail exactly as shoppers will see it, and only then saved to photo
 * storage as a transparent image. Visitors' phones never have to cut anything.
 */
export function RailCutoutField({
  images,
  name,
  value,
  onChange,
}: {
  images: string[];
  /** Kept for callers that still pass it; hanger photos go to photo storage. */
  folder?: string;
  /** Used to label the stored picture, usually the product slug. */
  name: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function separateAndSave(src: string) {
    setError(null);
    setBusy("Removing the background…");
    try {
      const result = await cutoutFor(src, { force: true });
      if (!result) {
        setError(
          "This photo could not be made into a clean hanger photo. Usually the wall is not plain enough, the piece is cut off at the edge, or there is more than one item in the picture. Check the guide below and take it again.",
        );
        return;
      }
      setBusy("Saving…");
      const blob = await (await fetch(result.url)).blob();
      const url = await uploadImage(blob, `${name || "product"} hanger photo`);
      onChange(url);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "That photo could not be saved.");
    } finally {
      setBusy(null);
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const local = URL.createObjectURL(file);
    try {
      await separateAndSave(local);
    } finally {
      URL.revokeObjectURL(local);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div>
        <Label>Hanger photo (for the home-page rail)</Label>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Only pieces with a hanger photo hang on the rail, so it always looks neat. The shop removes
          the background, your hand, tag strings and the hanger&apos;s own hook for you, and draws the
          same hook on every piece.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <RailPreview src={value} />

        <div className="min-w-0 flex-1 space-y-3">
          <PhotoGuide />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => {
                void onFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <Button type="button" size="sm" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)}>
              {busy ? <Spinner className="h-4 w-4" /> : <Camera className="h-4 w-4" aria-hidden />}
              {busy ?? (value ? "Replace hanger photo" : "Add hanger photo")}
            </Button>
            {images[0] && !busy ? (
              <Button type="button" size="sm" variant="outline" onClick={() => void separateAndSave(images[0])}>
                <ImageIcon className="h-4 w-4" aria-hidden />
                Try the first product photo
              </Button>
            ) : null}
            {value && !busy ? (
              <Button type="button" size="sm" variant="ghost" className="text-muted-foreground" onClick={() => onChange("")}>
                <Trash2 className="h-4 w-4" aria-hidden />
                Remove
              </Button>
            ) : null}
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {value && !error ? (
            <p className="text-xs font-semibold text-success">Ready: this is how it will hang on the rail.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** A small piece of the shop's rail, so the owner sees the real result before saving the product. */
function RailPreview({ src }: { src: string }) {
  return (
    <div className="boutique-wall relative h-48 w-full shrink-0 overflow-hidden rounded-xl ring-1 ring-border sm:w-40">
      <div
        className="absolute inset-x-2 top-5 h-[5px] rounded-full"
        style={{ background: "linear-gradient(to bottom, #f6e7c4, #d9b679 35%, #b08d57 60%, #5e4522)" }}
      />
      {src ? (
        <>
          {/* The same hook the rail draws; the photo's own hook was removed. */}
          <span className="absolute left-1/2 top-[13px] h-3 w-3 -translate-x-1/2 rounded-t-full border-2 border-b-0 border-[#9a958d]" />
          <span className="absolute left-1/2 top-[22px] h-3 w-[2px] -translate-x-1/2 bg-[#9a958d]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt="Hanger photo preview"
            className="absolute inset-x-3 bottom-2 top-8 mx-auto h-[calc(100%-2.5rem)] w-auto max-w-[calc(100%-1.5rem)] object-contain object-top drop-shadow-[0_10px_12px_rgba(58,31,23,0.25)]"
          />
        </>
      ) : (
        <p className="absolute inset-x-3 top-14 text-center text-[11px] leading-snug text-muted-foreground">
          No hanger photo yet. This piece will not hang on the rail.
        </p>
      )}
    </div>
  );
}

/** How to take a hanger photo that hangs perfectly. Short steps first; the rest folds away. */
function PhotoGuide() {
  return (
    <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
      <ol className="space-y-1">
        <li><b className="text-foreground">1. Plain wall.</b> Hang the piece on a plain white, cream or light grey wall or door. No patterns, tiles or furniture behind it.</li>
        <li><b className="text-foreground">2. Whole piece.</b> Leave a hand&apos;s width of empty wall on every side. Nothing should touch the edge of the photo.</li>
        <li><b className="text-foreground">3. Straight on.</b> Hold the phone upright at chest height, square to the piece. Don&apos;t shoot from above or at an angle.</li>
        <li><b className="text-foreground">4. Daylight.</b> Near a window, flash off. Avoid strong shadows on the wall.</li>
      </ol>
      <details className="rounded-xl border border-border bg-background px-3 py-2">
        <summary className="cursor-pointer font-semibold text-foreground">More tips for a perfect rail</summary>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>One piece per photo. For a pack or a set, hang just one piece from it.</li>
          <li>Use the same kind of hanger for every piece (plain wooden or plain white), so the rail looks even.</li>
          <li>Iron or steam the piece, close buttons and zips, and smooth the sleeves down.</li>
          <li>Take off paper tags, stickers and ribbons. Best is to hang it on a nail or door hook. If you have to hold it, hold only the very tip of the hook. A hand there is removed for you, but a hand on the hanger or the cloth is not.</li>
          <li>Light piece? Use a slightly darker plain wall (light grey or beige), so white cloth does not blend into it. Dark piece? A white wall is best.</li>
          <li>Already have a photo with no background (a PNG from a background-remover app)? Upload it as it is. It works too.</li>
          <li>Phone portrait mode, normal camera. No filters, no beauty mode, no zoom.</li>
        </ul>
      </details>
    </div>
  );
}
