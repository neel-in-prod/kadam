"use client";

import { useEffect, useRef, useState } from "react";
import { type Place, type Position } from "@/lib/community";
import { call, type Trouble } from "@/lib/communityClient";
import { locate } from "@/lib/near";
import type { Lang } from "@/lib/types";
import { community } from "@/messages/community";
import { troubleText } from "./Community";
import { Icon } from "./Icon";

type Props = {
  id: string;
  lang: Lang;
  /** What the location button says. */
  button: string;
  onPick: (place: Place) => void;
  /** Takes the phone's position as it is. Without this, its neighbourhood is looked up and offered. */
  onPosition?: (position: Position) => void;
  invalid?: boolean;
};

/** Shares the phone's location, or finds a place on the map by name. Suggestions while typing come from our own list. Find asks the map service, which knows every village and landmark, but forbids search while typing. */
export function PlacePicker({ id, lang, button, onPick, onPosition, invalid }: Props) {
  const [text, setText] = useState("");
  const [places, setPlaces] = useState<Place[]>();
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | "off">();
  const input = useRef<HTMLInputElement>(null);
  /** Counts what was asked for, so a late answer never replaces a newer one. */
  const latest = useRef(0);
  const w = community[lang];

  // While typing, the keyboard covers half the screen, so the suggestions need the other half.
  const suggesting = Boolean(places?.length);
  useEffect(() => {
    if (suggesting && document.activeElement === input.current) input.current?.labels?.[0].scrollIntoView({ block: "start" });
  }, [suggesting]);

  async function run(work: () => Promise<Place[] | undefined>) {
    if (busy) return;
    const mine = ++latest.current;
    setBusy(true);
    setTrouble(undefined);
    setPlaces(undefined);
    try {
      const found = await work();
      if (mine === latest.current) setPlaces(found);
    } catch (error) {
      if (mine === latest.current) setTrouble(error as Trouble | "off");
    }
    setBusy(false);
  }

  async function type(value: string) {
    setText(value);
    setTrouble(undefined);
    const mine = ++latest.current;
    if (!value.trim()) return setPlaces(undefined);
    await new Promise((done) => setTimeout(done, 200)); // until the person stops typing for a moment
    if (mine !== latest.current) return;
    const found = await call<Place[]>("places", { text: value, lang, typing: true }).catch(() => []); // Find still works
    if (mine !== latest.current) return;
    setPlaces(found.length ? found : undefined);
  }

  const share = () =>
    run(async () => {
      const position = await locate().catch(() => Promise.reject("off"));
      if (!onPosition) return call<Place[]>("places", { ...position, lang });
      onPosition(position);
    });

  function find() {
    if (!text.trim()) return input.current?.focus();
    input.current?.blur(); // closes the keyboard, so the places can be seen
    void run(() => call<Place[]>("places", { text, lang }));
  }

  return (
    <div className="picker">
      <button type="button" className="quiet" aria-disabled={busy} onClick={share}>
        <Icon name="location" size={32} />
        {button}
      </button>
      <label htmlFor={id}>{w.orSearch}</label>
      <div className="find">
        <input
          ref={input}
          id={id}
          maxLength={80}
          placeholder={w.areaExample}
          autoComplete="off"
          enterKeyHint="search"
          value={text}
          onChange={(e) => void type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault(); // it may be inside a form
            find();
          }}
          aria-invalid={invalid}
        />
        <button type="button" className="quiet" aria-disabled={busy} onClick={find}>
          {w.find}
        </button>
      </div>
      <p role="status">
        {busy ? w.loading : trouble === "off" ? w.locationOff : trouble ? troubleText(trouble, w) : places && (places.length ? w.choosePlace : w.noPlace)}
      </p>
      {places && places.length > 0 && (
        <ul className="places">
          {places.map((p) => (
            <li key={`${p.lat} ${p.lon}`}>
              <button type="button" onClick={() => onPick(p)}>
                <Icon name="location" size={28} />
                <span>
                  {p.area}
                  {p.detail && <small>{p.detail}</small>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <a className="credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
        © OpenStreetMap
      </a>
    </div>
  );
}
