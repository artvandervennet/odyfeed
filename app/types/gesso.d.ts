// Gesso ships plain JavaScript modules without type declarations.
declare module '@vandervennet/gesso/components/brush.js' {
  /** The colour a token has on an element, as the browser works it out there: "rgb(…)" or "oklch(…)". */
  export function colourOf(el: Element, token: string): string
}

declare module '@vandervennet/gesso/components/header.js' {
  /** Paints a sticky `.header` as the page scrolls under it. Returns the function that stops it. */
  export function paintHeader(header: HTMLElement, options?: { nodrip?: boolean }): () => void
}

declare module '@vandervennet/gesso/components/vcard-paint.js' {
  /** Repaints every <solid-vcard-card> in the container, now and when one is added. Returns a stop function. */
  export function paintVcards(container?: HTMLElement): () => void
}
