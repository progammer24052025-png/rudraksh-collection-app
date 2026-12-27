"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Camera, Pencil, Save, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AdminNav } from "@/components/admin-nav";
import Image from "@/components/store-image";
import { ImageDropzone } from "@/components/kit/image-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { deleteLook, saveLook, subscribeLookbook, subscribeProducts } from "@/lib/firebase";
import type { LookPhoto, Product } from "@/lib/types";

type Draft = { id?: string; image: string; caption: string; product_ids: string[]; active: boolean; created_at?: string };
const EMPTY: Draft = { image: "", caption: "", product_ids: [], active: true };

/**
 * Admin → Model photos. Upload a photo of a model wearing the shop's clothes
 * and tick the pieces they have on. The shop shows these on the home page
 * ("Worn by real people") and in each tagged product's photos.
 */
export default function AdminLookbookPage() {
  const [looks, setLooks] = useState<LookPhoto[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => subscribeLookbook(setLooks), []);
  useEffect(() => subscribeProducts(setProducts), []);

  const byId = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const shown = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((product) => {
      const text = `${product.name} ${product.brand_name ?? ""} ${product.category_name ?? ""}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [products, search]);

  const toggle = (id: string) =>
    setDraft((current) => ({
      ...current,
      product_ids: current.product_ids.includes(id) ? current.product_ids.filter((item) => item !== id) : [...current.product_ids, id],
    }));

  async function submit() {
    if (!draft.image) return toast.error("Add the photo first");
    if (!draft.product_ids.length) return toast.error("Tick at least one piece the model is wearing");
    setSaving(true);
    try {
      const existing = looks.find((look) => look.id === draft.id);
      await saveLook({
        id: draft.id,
        image: draft.image,
        caption: draft.caption.trim() || undefined,
        product_ids: draft.product_ids,
        active: draft.active,
        sort: existing?.sort ?? (looks.length ? Math.min(...looks.map((look) => look.sort ?? 0)) - 1 : 0),
        created_at: draft.created_at,
      });
      toast.success(draft.id ? "Model photo updated" : "Model photo added");
      setDraft(EMPTY);
      setSearch("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the photo");
    } finally {
      setSaving(false);
    }
  }

  function edit(look: LookPhoto) {
    setDraft({ id: look.id, image: look.image, caption: look.caption ?? "", product_ids: look.product_ids, active: look.active !== false, created_at: look.created_at });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(look: LookPhoto) {
    if (!window.confirm("Remove this model photo from the shop? This cannot be undone.")) return;
    try {
      await deleteLook(look.id);
      if (draft.id === look.id) setDraft(EMPTY);
      toast.success("Model photo removed");
    } catch {
      toast.error("Could not remove the photo");
    }
  }

  /** Swaps a photo with its neighbour, then numbers them all in order. */
  async function move(index: number, by: -1 | 1) {
    const next = [...looks];
    const target = index + by;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    try {
      await Promise.all(next.map((look, order) => (look.sort === order ? null : saveLook({ ...look, sort: order }))));
    } catch {
      toast.error("Could not change the order");
    }
  }

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="font-serif text-3xl font-medium">Model photos</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Photos of people wearing your clothes. They show on the home page under &ldquo;Worn by real people&rdquo; and inside the
            photos of every piece you tick. Tall photos (3 × 4, like a phone photo) look best.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
          <section className="h-fit rounded-xl border border-border bg-card p-5">
            <h2 className="font-medium">{draft.id ? "Edit model photo" : "Add a model photo"}</h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label>Photo</Label>
                <div className="mt-1">
                  <ImageDropzone
                    value={draft.image ? [draft.image] : []}
                    onChange={(images) => setDraft({ ...draft, image: images[images.length - 1] ?? "" })}
                    folder="resources/lookbook"
                    name="model"
                    max={1}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="look-caption">Caption (optional)</Label>
                <Input
                  id="look-caption"
                  value={draft.caption}
                  maxLength={80}
                  onChange={(event) => setDraft({ ...draft, caption: event.target.value })}
                  placeholder="Festive evening look"
                  className="mt-1"
                />
              </div>

              <div>
                <Label>What is the model wearing? ({draft.product_ids.length} ticked)</Label>
                {draft.product_ids.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {draft.product_ids.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggle(id)}
                        className="rounded-full bg-secondary px-2.5 py-1 text-xs hover:bg-destructive/10"
                        title="Remove"
                      >
                        {byId.get(id)?.name ?? "Removed product"} ×
                      </button>
                    ))}
                  </div>
                )}
                <div className="relative mt-2">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a piece" className="pl-8" />
                </div>
                <ul className="mt-2 max-h-64 overflow-auto rounded-lg border border-border p-1">
                  {shown.length === 0 ? (
                    <li className="p-2 text-xs text-muted-foreground">No pieces match.</li>
                  ) : (
                    shown.map((product) => (
                      <li key={product.id}>
                        <label className="flex cursor-pointer items-center gap-2.5 rounded px-2 py-1.5 text-sm hover:bg-secondary">
                          <input
                            type="checkbox"
                            checked={draft.product_ids.includes(product.id)}
                            onChange={() => toggle(product.id)}
                            className="h-4 w-4 accent-[var(--sage)]"
                          />
                          <span className="relative h-9 w-7 shrink-0 overflow-hidden rounded bg-muted">
                            {product.images[0] ? <Image src={product.images[0]} alt="" fill sizes="28px" className="object-cover" /> : null}
                          </span>
                          <span className="min-w-0 flex-1 truncate">{product.name}</span>
                          {product.brand_name && <span className="shrink-0 text-xs text-muted-foreground">{product.brand_name}</span>}
                        </label>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label htmlFor="look-active" className="text-sm font-normal">Show in the shop</Label>
                <Switch id="look-active" checked={draft.active} onCheckedChange={(active) => setDraft({ ...draft, active })} />
              </div>

              <div className="flex gap-2">
                <Button onClick={() => void submit()} disabled={saving} className="flex-1">
                  {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                  <span className="ml-1.5">{draft.id ? "Save changes" : "Add to the shop"}</span>
                </Button>
                {draft.id || draft.image ? (
                  <Button variant="outline" onClick={() => setDraft(EMPTY)}>Cancel</Button>
                ) : null}
              </div>
            </div>
          </section>

          <section>
            {looks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                <Camera className="mx-auto mb-2 h-6 w-6" />
                No model photos yet. Add the first one, and it appears on the home page.
              </div>
            ) : (
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {looks.map((look, index) => (
                  <li key={look.id} className={`overflow-hidden rounded-xl border border-border bg-card ${look.active === false ? "opacity-60" : ""}`}>
                    <div className="relative aspect-[3/4] bg-muted">
                      <Image src={look.image} alt={look.caption ?? "Model photo"} fill sizes="240px" className="object-cover" />
                      {look.active === false && (
                        <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[11px]">Hidden</span>
                      )}
                    </div>
                    <div className="space-y-2 p-3">
                      {look.caption && <p className="truncate text-sm font-medium">{look.caption}</p>}
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {look.product_ids.map((id) => byId.get(id)?.name ?? "Removed product").join(" · ")}
                      </p>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => void move(index, -1)} disabled={index === 0} aria-label="Show earlier">
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => void move(index, 1)} disabled={index === looks.length - 1} aria-label="Show later">
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <span className="flex-1" />
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => edit(look)} aria-label="Edit">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => void remove(look)} aria-label="Remove">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
