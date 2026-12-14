// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { parseMediaLink } from "@/lib/media";
import type { MediaLink } from "@/lib/types";
import { MediaPanel } from "./MediaPanel";

const yt = parseMediaLink("youtube", "https://youtu.be/dQw4w9WgXcQ") as MediaLink;
const sp = parseMediaLink("spotify", "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC") as MediaLink;

describe("MediaPanel (DOM)", () => {
  it("muestra los videos y los reproductores de Spotify con título accesible", () => {
    render(<MediaPanel media={[yt, sp]} />);

    expect(screen.getByRole("complementary", { name: "Videos y música" })).toBeInTheDocument();
    expect(screen.getByTitle("Video de YouTube")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
    expect(screen.getByTitle("Spotify")).toHaveAttribute(
      "src",
      "https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC",
    );
  });

  it("numera los videos cuando hay varios", () => {
    const other = parseMediaLink("youtube", "https://youtu.be/aaaaaaaaaaa") as MediaLink;
    render(<MediaPanel media={[yt, other]} />);
    expect(screen.getByTitle("Video de YouTube 1")).toBeInTheDocument();
    expect(screen.getByTitle("Video de YouTube 2")).toBeInTheDocument();
  });

  it("sin enlaces no pinta nada", () => {
    const { container } = render(<MediaPanel media={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
