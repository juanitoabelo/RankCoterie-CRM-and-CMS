// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import FaqEditor, { type GeoFaqItemInput } from "./FaqEditor";

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function render(items: GeoFaqItemInput[]) {
  cleanup();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(<FaqEditor prefix="altFaq_0" items={items} onChange={vi.fn()} />);
  });
  return container;
}

function cleanup() {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
}

afterEach(() => {
  cleanup();
});

describe("FaqEditor", () => {
  it("submits saved FAQ fields while collapsed", () => {
    const el = render([{ q: "What?", a: "Answer." }]);

    expect((el.querySelector('input[name="altFaq_0_count"]') as HTMLInputElement).value).toBe("1");
    expect((el.querySelector('input[name="altFaq_0_q_0"]') as HTMLInputElement).value).toBe("What?");
    expect((el.querySelector('textarea[name="altFaq_0_a_0"]') as HTMLTextAreaElement).value).toBe("Answer.");
  });
});
