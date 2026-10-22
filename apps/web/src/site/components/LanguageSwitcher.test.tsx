import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import LanguageSwitcher from "./LanguageSwitcher";
import { SITE_LANGS } from "../languages";

const { push, pathname } = vi.hoisted(() => ({
  push: vi.fn(),
  pathname: { value: "/ne/projects" },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.value,
  useRouter: () => ({ push }),
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  push.mockClear();
});

describe("site language switcher", () => {
  it("offers every site language and navigates to the equivalent localized page", async () => {
    const user = userEvent.setup();
    render(<LanguageSwitcher lang="ne" label="Language" />);

    const selector = screen.getByRole("combobox", { name: "Language" });
    expect(selector.querySelectorAll("option")).toHaveLength(SITE_LANGS.length);

    await user.selectOptions(selector, "de");

    expect(push).toHaveBeenCalledWith("/de/projects");
    expect(window.localStorage.getItem("site-lang")).toBe("de");
  });
});
