// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AddSongModal } from "./AddSongModal";

afterEach(cleanup);

const songs = [
  { id: "a", title: "Santo", tags: ["adoracion"] },
  { id: "b", title: "Aleluya", tags: ["jubilo"] },
];

describe("AddSongModal", () => {
  it("filtra por adoración o júbilo", () => {
    render(
      <AddSongModal open onClose={() => {}} setlistName="L" songs={songs} inListIds={new Set()} notation="american" onAdd={() => {}} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Júbilo" }));
    expect(screen.queryByText("Santo")).toBeNull();
    expect(screen.getByText("Aleluya")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Adoración" }));
    expect(screen.getByText("Santo")).toBeTruthy();
    expect(screen.queryByText("Aleluya")).toBeNull();
  });
});
