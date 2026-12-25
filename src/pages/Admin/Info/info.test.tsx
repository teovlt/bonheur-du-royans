import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { json, mockApi } from "@/test/api";
import { renderPage } from "@/test/render";
import { filledSite } from "@/test/site";
import { toast } from "@/test/sonner";
import { AdminInfo } from ".";

vi.mock("sonner", () => import("@/test/sonner"));

describe("Practical details page", () => {
  it("saves the details", async () => {
    let saved: unknown;
    mockApi({
      "GET /api/site": json(200, filledSite()),
      "PUT /api/admin/info": (body) => {
        saved = body;
        return json(200, body);
      },
    });
    renderPage(<AdminInfo />);
    const user = userEvent.setup();
    const arrival = await screen.findByLabelText("Arrivée à partir de");
    await user.clear(arrival);
    await user.type(arrival, "17 h");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(saved).toEqual({ ...filledSite().info, arrivalFrom: "17 h" });
    expect(toast.success).toHaveBeenCalled();
  });

  it("says when saving or loading failed", async () => {
    mockApi({ "GET /api/site": json(200, filledSite()), "PUT /api/admin/info": json(400) });
    const { unmount } = renderPage(<AdminInfo />);
    await userEvent.setup().click(await screen.findByRole("button", { name: "Enregistrer" }));
    expect(toast.error).toHaveBeenCalled();
    unmount();
    mockApi({ "GET /api/site": json(500) });
    renderPage(<AdminInfo />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Impossible de charger");
  });
});
