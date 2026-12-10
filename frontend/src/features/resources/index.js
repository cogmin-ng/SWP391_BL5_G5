import { lazy } from "react";

export { CreditsPage } from "./pages/CreditsPage.jsx";
export { ResourcesPage } from "./pages/ResourcesPage.jsx";

export const PronunciationPage = lazy(async () => {
  const { PronunciationPage: Page } = await import("./pages/PronunciationPage.jsx");
  return { default: Page };
});

export const KanaGamePage = lazy(async () => {
  const { KanaGamePage: Page } = await import("./pages/KanaGamePage.jsx");
  return { default: Page };
});
