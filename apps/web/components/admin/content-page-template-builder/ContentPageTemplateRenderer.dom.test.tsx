// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import type { CpGeoWidget } from "@/lib/content-page-template/bindings";
import { createContentPageTemplateBlock } from "@/lib/content-page-template/types";
import type { Block } from "@/lib/page-builder/types";
import ContentPageTemplateRenderer from "./ContentPageTemplateRenderer";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: unknown;
    children?: React.ReactNode;
  } & Record<string, unknown>) => (
    <a href={typeof href === "string" ? href : "#"} {...rest}>
      {children}
    </a>
  ),
}));

const GEO: CpGeoWidget = {
  title: "Wilderness Therapy Programs",
  slug: "wilderness-therapy",
  description: null,
  url: "/g/wilderness-therapy/",
  states: [
    {
      slug: "Louisiana-LA",
      stateFull: "Louisiana",
      url: "/g/wilderness-therapy/Louisiana-LA/",
      cities: [
        {
          slug: "New-Orleans-LA",
          name: "New Orleans",
          url: "/g/wilderness-therapy/New-Orleans-LA/",
        },
        {
          slug: "Baton-Rouge-LA",
          name: "Baton Rouge",
          url: "/g/wilderness-therapy/Baton-Rouge-LA/",
        },
      ],
    },
    {
      slug: "Texas-TX",
      stateFull: "Texas",
      url: "/g/wilderness-therapy/Texas-TX/",
      cities: [],
    },
  ],
};

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function cleanup() {
  act(() => root?.unmount());
  root = null;
  container?.remove();
  container = null;
}

function render(geo: CpGeoWidget) {
  cleanup();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  const block = createContentPageTemplateBlock("topicGeoWidget", "topic") as unknown as Block;
  act(() => {
    root?.render(
      <ContentPageTemplateRenderer
        blocks={[block]}
        kind="topic"
        geo={geo}
      />,
    );
  });
}

describe("ContentPageTemplateRenderer topic geo widget", () => {
  afterEach(cleanup);

  it("renders each state as an accordion with city child-page links", () => {
    render(GEO);

    const accordions = container?.querySelectorAll("details[data-lp-el='stateAccordion']") ?? [];
    expect(accordions).toHaveLength(2);

    const louisiana = accordions[0];
    expect(louisiana.querySelector("summary")?.textContent).toContain("Louisiana");
    const hrefs = Array.from(louisiana.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/g/wilderness-therapy/Louisiana-LA/");
    expect(hrefs).toContain("/g/wilderness-therapy/New-Orleans-LA/");
    expect(hrefs).toContain("/g/wilderness-therapy/Baton-Rouge-LA/");
    expect(louisiana.textContent).toContain("New Orleans");
    expect(louisiana.textContent).toContain("Baton Rouge");

    const texas = accordions[1];
    const texasHrefs = Array.from(texas.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(texasHrefs).toEqual(["/g/wilderness-therapy/Texas-TX/"]);
    expect(texas.textContent).toContain("No city pages yet");
  });
});
