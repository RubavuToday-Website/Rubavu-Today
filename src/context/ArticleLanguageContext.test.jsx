import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ArticleLanguageProvider } from "./ArticleLanguageContext";

const CurrentLocation = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="location">{`${pathname}${search}`}</output>;
};

const renderWithLocation = (initialEntry) =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ArticleLanguageProvider>
        <CurrentLocation />
      </ArticleLanguageProvider>
    </MemoryRouter>
  );

beforeEach(() => {
  window.localStorage.clear();
});

test("adds Kinyarwanda to the homepage URL when no language is selected", async () => {
  renderWithLocation("/");

  await waitFor(() => {
    expect(screen.getByTestId("location")).toHaveTextContent("/?lang=rw");
  });
});

test("preserves an explicit English homepage selection", async () => {
  renderWithLocation("/?lang=en");

  expect(screen.getByTestId("location")).toHaveTextContent("/?lang=en");
});
