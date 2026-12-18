import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import RadioPlayer from "./RadioPlayer";
import { getPublicRadio } from "../../services/api";

jest.mock("../../services/api", () => ({
  getPublicRadio: jest.fn(),
}));

describe("RadioPlayer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("hides the player while the station is off air", async () => {
    getPublicRadio.mockResolvedValue({
      is_enabled: false,
      station_name: "Rubavu Today Radio",
      status: "off_air",
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <RadioPlayer />
      </MemoryRouter>
    );

    await waitFor(() => expect(getPublicRadio).toHaveBeenCalledTimes(1));
    expect(screen.queryByLabelText("Rubavu Today Radio live radio")).not.toBeInTheDocument();
  });

  it("shows a visible YouTube embed and keeps it mounted during public navigation", async () => {
    getPublicRadio.mockResolvedValue({
      is_enabled: true,
      station_name: "Rubavu Today Radio",
      status: "on_air",
      active_source: "youtube",
      youtube_live_url: "https://youtu.be/abcdefghijk",
    });

    render(
      <MemoryRouter initialEntries={["/first"]}>
        <RadioPlayer />
        <Link to="/second">Read another article</Link>
        <Routes>
          <Route path="/first" element={<p>First article</p>} />
          <Route path="/second" element={<p>Second article</p>} />
        </Routes>
      </MemoryRouter>
    );

    const player = await screen.findByTitle("Rubavu Today Radio YouTube Live player");
    expect(player).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/abcdefghijk?rel=0&modestbranding=1&color=white"
    );
    expect(player).toHaveAttribute("allowFullScreen");

    fireEvent.click(screen.getByRole("link", { name: "Read another article" }));
    expect(await screen.findByText("Second article")).toBeInTheDocument();
    expect(screen.getByTitle("Rubavu Today Radio YouTube Live player")).toBe(player);
    expect(getPublicRadio).toHaveBeenCalledTimes(1);
  });

  it("uses native audio controls and reports an unavailable stream", async () => {
    getPublicRadio.mockResolvedValue({
      is_enabled: true,
      station_name: "Rubavu Today Radio",
      status: "on_air",
      active_source: "audio",
      audio_stream_url: "https://radio.example.org/live.mp3",
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <RadioPlayer />
      </MemoryRouter>
    );

    const audio = await screen.findByLabelText("Rubavu Today Radio audio controls");
    expect(audio).toHaveAttribute("controls");
    expect(audio).toHaveAttribute("src", "https://radio.example.org/live.mp3");

    fireEvent.error(audio);
    expect(await screen.findByText(/stream is unavailable right now/i)).toBeInTheDocument();
  });
});
