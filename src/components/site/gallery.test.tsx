import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Gallery, Photo } from "./gallery";

const photos = { pool: { src: "/pool.jpg", alt: "La piscine" }, room: { src: "/room.jpg", alt: "La chambre" } };

const open = async () => {
  render(
    <Gallery photos={photos}>
      <Photo photo={photos.pool} eager />
      <Photo photo={photos.room} />
    </Gallery>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Agrandir la photo : La chambre" }));
  return { user, shown: () => within(screen.getByRole("dialog", { name: "Photos" })).getByRole("img") };
};

describe("Gallery", () => {
  it("opens the photo clicked, and goes round the others", async () => {
    const { user, shown } = await open();
    expect(shown()).toHaveAttribute("src", "/room.jpg");
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Photo suivante" }));
    expect(shown()).toHaveAttribute("src", "/pool.jpg");
    await user.click(screen.getByRole("button", { name: "Photo précédente" }));
    expect(shown()).toHaveAttribute("src", "/room.jpg");
  });

  it("follows the arrow keys, and closes", async () => {
    const { user, shown } = await open();
    screen.getByRole("button", { name: "Fermer" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(shown()).toHaveAttribute("src", "/pool.jpg");
    await user.keyboard("{ArrowLeft}");
    expect(shown()).toHaveAttribute("src", "/room.jpg");
    await user.click(screen.getByRole("button", { name: "Fermer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leaves a photo outside any gallery as it is", async () => {
    render(<Photo photo={photos.pool} />);
    await userEvent.setup().click(screen.getByRole("button"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
