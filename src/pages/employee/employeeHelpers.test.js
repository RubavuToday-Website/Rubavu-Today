import { errorMessage } from "./employeeHelpers";

describe("errorMessage", () => {
  it("shows a user-facing API validation error", () => {
    expect(
      errorMessage(
        {
          message: "Choose an article language before submitting.",
          response: {
            status: 400,
            data: { error: "Choose an article language before submitting." },
          },
        },
        "Unable to create the article."
      )
    ).toBe("Choose an article language before submitting.");
  });

  it("shows a safe server status without exposing internal details", () => {
    expect(
      errorMessage(
        {
          message: "Database connection details",
          response: {
            status: 500,
            data: { error: "Database connection details" },
          },
        },
        "Unable to create the article."
      )
    ).toBe("Unable to create the article. (server error 500).");
  });

  it("explains network failures without exposing unclassified errors", () => {
    expect(
      errorMessage(
        new TypeError("Failed to fetch"),
        "Unable to create the article."
      )
    ).toBe("Could not reach the server. Check your connection and try again.");

    expect(
      errorMessage(new Error("Unknown failure"), "Unable to create the article.")
    ).toBe("Unable to create the article.");
  });
});
