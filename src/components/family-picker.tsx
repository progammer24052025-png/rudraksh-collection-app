"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { FAMILY_SUGGESTIONS, addPerson, useFamily } from "@/lib/family";
import { cn } from "@/lib/utils";

/**
 * "Who is this for?" on the product page. Picking someone selects the size
 * they bought last time in this kind of piece, and the piece drops into their
 * pocket of the family bag.
 */
export function FamilyPicker({
  sizeGroup,
  sizes,
  value,
  onChange,
}: {
  sizeGroup: string;
  /** Sizes this product comes in; a remembered size is only offered if it exists here. */
  sizes: string[];
  value: string | null;
  onChange: (personId: string | null, rememberedSize: string | null) => void;
}) {
  const family = useFamily();
  const [typing, setTyping] = useState(false);
  const [name, setName] = useState("");
  const suggestions = FAMILY_SUGGESTIONS.filter((suggestion) => !family.people.some((person) => person.name === suggestion)).slice(0, family.people.length ? 3 : 5);

  const pick = (personId: string | null) => {
    if (!personId || personId === value) {
      onChange(null, null);
      return;
    }
    const remembered = family.sizes[personId]?.[sizeGroup] ?? null;
    onChange(personId, remembered && sizes.includes(remembered) ? remembered : null);
  };

  const create = (raw: string) => {
    const person = addPerson(raw);
    setTyping(false);
    setName("");
    if (person) onChange(person.id, null);
  };

  return (
    <div className="rounded-2xl border border-dashed border-[#7a5c2e]/30 bg-accent/40 p-3">
      <p className="text-xs font-semibold text-foreground">
        Who is this for? <span className="font-normal text-muted-foreground">It goes in their pocket of your family bag.</span>
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {family.people.map((person) => {
          const remembered = family.sizes[person.id]?.[sizeGroup];
          const chosen = value === person.id;
          return (
            <button
              key={person.id}
              type="button"
              aria-pressed={chosen}
              onClick={() => pick(person.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                chosen ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-brass",
              )}
            >
              {person.name}
              {remembered ? <span className={cn("ml-1 font-normal", chosen ? "text-primary-foreground/75" : "text-muted-foreground")}>· {remembered}</span> : null}
            </button>
          );
        })}
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => create(suggestion)}
            className="rounded-full border border-dashed border-[#7a5c2e]/40 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-brass hover:text-foreground"
          >
            + {suggestion}
          </button>
        ))}
        {typing ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              create(name);
            }}
            className="flex items-center gap-1"
          >
            <input
              autoFocus
              value={name}
              maxLength={20}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => (name.trim() ? create(name) : setTyping(false))}
              placeholder="Name"
              aria-label="Name of the person this is for"
              className="h-8 w-28 rounded-full border border-input bg-card px-3 text-xs outline-none focus:border-ring"
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setTyping(true)}
            className="flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium text-brass-ink hover:underline"
          >
            <Plus className="h-3 w-3" /> Someone else
          </button>
        )}
      </div>
    </div>
  );
}
