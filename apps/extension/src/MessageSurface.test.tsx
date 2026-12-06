/**
 * The message surface's delivery controls, in jsdom — busy versus quiet (UI audit D7).
 *
 * The fill and clipboard controls are disabled in exactly one circumstance each:
 * a request they started is still outstanding (`fill.kind === "sending"`, a
 * per-code or per-link `busyOf`). Those render `aria-busy` bound to the same
 * state that disables them, so neither the cursor rule nor assistive technology
 * has to guess. Out of that state the same controls render enabled and not busy —
 * the quiet half of the classification — and these cases read both halves off the
 * rendered attribute rather than the sort of state a stub was handed, so binding
 * `aria-busy` to anything else than the disabling state fails here.
 *
 * @vitest-environment jsdom
 */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Codes, Links } from "./MessageSurface";
import type { CodeClipboardActions, LinkCopyLabels } from "./MessageSurface";

/** The one code both cases carry, so a per-code busy answer can name it. */
const CODE = "493028";

/** The fill control's busy reader: the `disabled` property and the `aria-busy` attribute, together. */
function busyReading(button: HTMLElement): { disabled: boolean; ariaBusy: string | null } {
  return {
    disabled: (button as HTMLButtonElement).disabled,
    ariaBusy: button.getAttribute("aria-busy"),
  };
}

afterEach(() => {
  cleanup();
});

describe("the message surface's controls while work is outstanding", () => {
  it("marks the fill control busy while a fill is sending, and quiet when it is not", () => {
    const sending = render(
      <Codes codes={[{ value: CODE }]} fill={{ kind: "sending" }} onFill={vi.fn()} />,
    );
    const [fillButton] = screen.getAllByRole("button");
    expect(fillButton, "the fill control renders").toBeDefined();
    expect(busyReading(fillButton as HTMLElement)).toEqual({ disabled: true, ariaBusy: "true" });
    sending.unmount();

    render(<Codes codes={[{ value: CODE }]} fill={{ kind: "idle" }} onFill={vi.fn()} />);
    const [idleFillButton] = screen.getAllByRole("button");
    expect(idleFillButton, "the fill control renders at rest").toBeDefined();
    expect(busyReading(idleFillButton as HTMLElement).disabled).toBe(false);
    expect(busyReading(idleFillButton as HTMLElement).ariaBusy).not.toBe("true");
  });

  it("marks only the working code's clipboard control busy", () => {
    const clipboard: CodeClipboardActions = {
      onCopy: vi.fn(),
      labelOf: (code) => `Copy ${code}`,
      busyOf: (code) => code === CODE,
    };
    render(
      <Codes
        codes={[{ value: CODE }, { value: "111111" }]}
        fill={{ kind: "idle" }}
        onFill={vi.fn()}
        clipboard={clipboard}
      />,
    );

    const copyButtons = screen.getAllByRole("button", { name: /^Copy / });
    expect(copyButtons).toHaveLength(2);
    expect(busyReading(copyButtons[0] as HTMLElement)).toEqual({
      disabled: true,
      ariaBusy: "true",
    });
    expect(busyReading(copyButtons[1] as HTMLElement).disabled).toBe(false);
    expect(busyReading(copyButtons[1] as HTMLElement).ariaBusy).not.toBe("true");
  });

  it("marks the working link's clipboard control busy, and no other control on the row", () => {
    const url = "https://verify.example.invalid/confirm?t=example-token";
    const labels: LinkCopyLabels = {
      heading: "Verification links",
      none: "No verification link was found in this message.",
      open: "Open",
      copyOf: (link) => `Copy link ${link}`,
      busyOf: (link) => link === url,
    };
    render(
      <Links
        links={[{ url, hostname: "verify.example.invalid", confidence: 1 }]}
        labels={labels}
        onCopy={vi.fn()}
      />,
    );

    const copyButton = screen.getByRole("button", { name: `Copy link ${url}` });
    expect(busyReading(copyButton)).toEqual({ disabled: true, ariaBusy: "true" });

    // The open control is an anchor, not a button, and carries no busy state: opening
    // a link starts no request this surface waits on.
    expect(screen.getByRole("link", { name: "Open" }).getAttribute("aria-busy")).toBeNull();
  });
});
