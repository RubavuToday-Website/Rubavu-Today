import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RadioManagement from "./RadioManagement";
import { getAdminRadioSettings, updateAdminRadioSettings } from "../../services/api";

jest.mock("../../services/api", () => ({
  logout: jest.fn(),
  getAdminRadioSettings: jest.fn(),
  updateAdminRadioSettings: jest.fn(),
}));

jest.mock("../../components/dashboard", () => ({
  DashboardLayout: ({ children }) => children,
}));

describe("RadioManagement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getAdminRadioSettings.mockResolvedValue({
      station_name: "Rubavu Today Radio",
      is_enabled: 0,
      active_source: "youtube",
      youtube_live_url: "",
      audio_stream_url: "",
    });
  });

  it("keeps the future audio URL available without requiring it for YouTube", async () => {
    render(
      <MemoryRouter>
        <RadioManagement />
      </MemoryRouter>
    );

    const audioUrl = await screen.findByLabelText("Audio Stream URL");
    const youtubeUrl = screen.getByLabelText("YouTube Live URL");
    expect(audioUrl).toBeInTheDocument();
    expect(audioUrl).not.toBeRequired();
    expect(youtubeUrl).not.toBeRequired();

    fireEvent.click(screen.getByLabelText("Radio ON AIR"));
    expect(audioUrl).not.toBeRequired();
    expect(youtubeUrl).toBeRequired();
    fireEvent.change(youtubeUrl, {
      target: { value: "https://www.youtube.com/watch?v=abcdefghijk" },
    });
    fireEvent.change(audioUrl, {
      target: { value: "https://radio.example.org/live.mp3" },
    });
    updateAdminRadioSettings.mockResolvedValue({
      station_name: "Rubavu Today Radio",
      is_enabled: 1,
      active_source: "youtube",
      youtube_live_url: "https://www.youtube.com/watch?v=abcdefghijk",
      audio_stream_url: "https://radio.example.org/live.mp3",
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Radio Settings" }));

    await waitFor(() => expect(updateAdminRadioSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        active_source: "youtube",
        audio_stream_url: "https://radio.example.org/live.mp3",
      })
    ));
  });

  it("requires the selected source URL when switching that source on air", async () => {
    render(
      <MemoryRouter>
        <RadioManagement />
      </MemoryRouter>
    );

    const audioUrl = await screen.findByLabelText("Audio Stream URL");
    fireEvent.click(screen.getByLabelText("Radio ON AIR"));
    fireEvent.click(screen.getByRole("radio", { name: /Audio Stream/ }));
    expect(audioUrl).toBeRequired();
  });
});
