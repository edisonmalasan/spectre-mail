/**
 * A small domain picker for the Change flow.
 *
 * The list is never authored here: it is the catalog's current answer, i.e. domains
 * a provider actually reported and can create a mailbox on. With no domains the
 * picker offers automatic selection and says why no list is available, rather than
 * inventing names or hinting at a provider this build cannot reach.
 *
 * ## Inline expansion, not a dialog (UI audit D4(b))
 *
 * The picker renders in normal flow under the Change toggle and pushes the content
 * below it down, following the extension popup's `DomainChoices` pattern. DESIGN.md's
 * No Overlap Rule admits no popover, so there is no `role="dialog"`, no absolute panel
 * and no overlay: the container is a labelled `group`, the toggle carries
 * `aria-expanded`/`aria-controls`, and opening moves focus to the first option
 * (Automatic, which stays first) so the keyboard path is toggle -> first option.
 * Closing — by choosing, by Cancel, by Escape, or by pressing the toggle again — is
 * the caller's to focus back onto the toggle, which never unmounts.
 *
 * @module
 */

import { useEffect, useRef } from "react";

import type { Domain } from "@spectre-mail/core";

export interface DomainPickerProps {
  readonly domains: readonly Domain[];
  readonly onAutomatic: () => void;
  readonly onSelect: (domain: Domain) => void;
  readonly onClose: () => void;
}

export function DomainPicker({ domains, onAutomatic, onSelect, onClose }: DomainPickerProps) {
  /** The first option: Automatic, mounted first in every shape of this list. */
  const firstOptionRef = useRef<HTMLButtonElement | null>(null);

  // **Focus lands on the first option when the expansion mounts.** This component is
  // only mounted while open, so an empty-deps effect is exactly "on open": the toggle
  // keeps focus until the render commits, then the first option takes it, and Tab
  // walks the options and Cancel in DOM order from there.
  useEffect(() => {
    firstOptionRef.current?.focus();
  }, []);

  return (
    <div
      className="domain-picker"
      id="domain-picker"
      role="group"
      aria-label="Choose an address domain"
    >
      <p className="domain-picker__title">New address</p>
      <button
        type="button"
        className="domain-picker__option"
        ref={firstOptionRef}
        onClick={onAutomatic}
      >
        Automatic — let the provider choose
      </button>
      {domains.length === 0 ? (
        <p className="domain-picker__empty">
          No provider reachable from this browser exposes a domain list, so only automatic addresses
          are available here.
        </p>
      ) : (
        <ul className="domain-picker__list">
          {domains.map((domain) => (
            <li key={`${domain.provider}:${domain.id}`}>
              <button
                type="button"
                className="domain-picker__option"
                onClick={() => onSelect(domain)}
              >
                @{domain.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="domain-picker__cancel" onClick={onClose}>
        Cancel
      </button>
    </div>
  );
}
