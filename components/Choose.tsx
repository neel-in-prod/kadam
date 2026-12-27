"use client";

import { useEffect, useRef } from "react";

export type Option = { label: string; hint?: string; run: () => void };
type Props = { title: string; options: Option[]; cancel: string; onClose: () => void };

/** Asks what to do, or if they are sure. Closing it does nothing. */
export function Choose({ title, options, cancel, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="choose" aria-labelledby="choose-title" onClose={onClose}>
      <h2 id="choose-title">{title}</h2>
      {options.map(({ label, hint, run }) => (
        <button
          key={label}
          className="quiet"
          onClick={() => {
            dialog.current?.close();
            run();
          }}
        >
          {label}
          {hint && <small>{hint}</small>}
        </button>
      ))}
      <button className="link" autoFocus onClick={() => dialog.current?.close()}>
        {cancel}
      </button>
    </dialog>
  );
}
