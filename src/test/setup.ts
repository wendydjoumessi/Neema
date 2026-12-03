import "@testing-library/jest-dom";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// Never call the real leaked-password service from tests: by default it is "unreachable".
import { beforeEach as __beforeEach, vi as __vi } from 'vitest';
__beforeEach(() => {
  __vi.stubGlobal('fetch', __vi.fn(async () => new Response('', { status: 503 })));
});
