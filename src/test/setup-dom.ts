import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Runs before every component test file (jsdom environment).
// - jest-dom adds DOM matchers: toBeInTheDocument, toHaveAccessibleDescription...
// - cleanup unmounts what each test rendered, so tests do not see each
//   other's DOM. (Testing Library only does it automatically with globals.)
afterEach(() => {
  cleanup();
});
