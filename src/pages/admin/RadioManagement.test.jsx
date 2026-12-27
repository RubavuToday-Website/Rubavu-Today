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

  it("accepts a YouTube playlist URL without requiring an audio stream URL", async () => {
    render(
      <MemoryRouter>
        <RadioManagement />
      </MemoryRouter>
    );

    const audioUrl = await screen.findByLabelText("Audio Stream URL");
    const youtubeUrl = screen.getByLabelText("YouTube URL");
    expect(audioUrl).toBeInTheDocument();
    expect(audioUrl).not.toBeRequired();
    expect(youtubeUrl).not.toBeRequired();

    fireEvent.click(screen.getByLabelText("Radio ON AIR"));
    expect(audioUrl).not.toBeRequired();
    expect(youtubeUrl).toBeRequired();
    fireEvent.change(youtubeUrl, {
      target: { value: "https://www.youtube.com/watch?v=aooeDr13d9g&list=RDhLQl3WQQoQ0&index=3" },
    });
    fireEvent.change(audioUrl, {
      target: { value: "https://radio.example.org/live.mp3" },
    });
    updateAdminRadioSettings.mockResolvedValue({
      station_name: "Rubavu Today Radio",
      is_enabled: 1,
      active_source: "youtube",
      youtube_live_url: "https://www.youtube.com/watch?v=aooeDr13d9g&list=RDhLQl3WQQoQ0&index=3",
      audio_stream_url: "https://radio.example.org/live.mp3",
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Radio Settings" }));

    await waitFor(() => expect(updateAdminRadioSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        active_source: "youtube",
        youtube_live_url: "https://www.youtube.com/watch?v=aooeDr13d9g&list=RDhLQl3WQQoQ0&index=3",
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

  it("accepts an HTTP audio stream URL and rejects an invalid YouTube URL", async () => {
    render(
      <MemoryRouter>
        <RadioManagement />
      </MemoryRouter>
    );

    const youtubeUrl = await screen.findByLabelText("YouTube URL");
    const audioUrl = screen.getByLabelText("Audio Stream URL");

    fireEvent.click(screen.getByRole("radio", { name: /Audio Stream/ }));
    fireEvent.click(screen.getByLabelText("Radio ON AIR"));
    fireEvent.change(audioUrl, {
      target: { value: "http://radio.example.org/live.mp3" },
    });
    updateAdminRadioSettings.mockResolvedValue({
      station_name: "Rubavu Today Radio",
      is_enabled: 1,
      active_source: "audio",
      youtube_live_url: "",
      audio_stream_url: "http://radio.example.org/live.mp3",
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Radio Settings" }));

    await waitFor(() => expect(updateAdminRadioSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        active_source: "audio",
        audio_stream_url: "http://radio.example.org/live.mp3",
      })
    ));

    fireEvent.change(youtubeUrl, {
      target: { value: "https://example.com/watch?v=abcdefghijk" },
    });
    fireEvent.click(screen.getByRole("radio", { name: /YouTube/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save Radio Settings" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Enter a supported YouTube video or live-stream URL."
    );
  });
});
