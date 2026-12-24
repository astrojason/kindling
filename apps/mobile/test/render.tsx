import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

const mounted: { root: Root; container: HTMLElement }[] = [];

export async function unmountAll() {
  for (const { root, container } of mounted.splice(0)) {
    await act(async () => root.unmount());
    container.remove();
  }
}

/** Lets pending promises and the renders they cause finish. */
export async function flush() {
  await act(async () => {
    for (let i = 0; i < 10; i++) await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const textOf = (element: Element) => (element.textContent ?? "").trim();

export async function render(node: ReactNode) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  mounted.push({ root, container });
  await act(async () => root.render(node));
  await flush();

  const all = () => [...container.querySelectorAll<HTMLElement>("*")];

  /** The control with this accessibility label, or showing exactly (else containing) this text. */
  function find(name: string): HTMLElement | undefined {
    const controls = all().filter((el) => el.dataset.press !== undefined || el.tagName === "BUTTON" || el.tagName === "INPUT");
    return (
      controls.find((el) => el.getAttribute("aria-label") === name) ??
      controls.find((el) => textOf(el) === name) ??
      controls.find((el) => textOf(el).includes(name))
    );
  }

  function get(name: string): HTMLElement {
    const element = find(name);
    if (!element) throw new Error(`No control named “${name}” in: ${textOf(container)}`);
    return element;
  }

  return {
    container,
    find,
    get,
    text: () => textOf(container),
    rerender: async (next: ReactNode) => {
      await act(async () => root.render(next));
      await flush();
    },
    press: async (name: string) => {
      const element = get(name);
      await act(async () => element.click());
      await flush();
    },
    type: async (label: string, value: string) => {
      const input = get(label) as HTMLInputElement;
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value")?.set;
      await act(async () => {
        setter?.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    },
  };
}
