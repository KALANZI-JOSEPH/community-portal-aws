import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "./App.jsx";

const data = {
  "/api/announcements": [
    { id: 1, title: "AGM", category: "events", date: "2026-12-20", body: "Come along" },
    { id: 2, title: "Office closed", category: "notices", date: "2026-12-15", body: "Holidays" },
  ],
  "/api/resources": [{ id: 1, title: "Member handbook", type: "PDF", description: "Rules" }],
  "/api/version": { build_id: "abc123" },
};

beforeEach(() => {
  globalThis.fetch = vi.fn((url) =>
    Promise.resolve({ ok: true, json: () => Promise.resolve(data[url]) })
  );
});

it("shows the homepage purpose and loads content from the API", async () => {
  render(<App />);
  expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  expect(await screen.findByText("AGM")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByTestId("api-build")).toHaveTextContent("abc123"));
});

it("filters announcements by category", async () => {
  render(<App />);
  await screen.findByText("AGM");
  fireEvent.click(screen.getByRole("button", { name: "Notices" }));
  expect(screen.queryByText("AGM")).not.toBeInTheDocument();
  expect(screen.getByText("Office closed")).toBeInTheDocument();
});

it("shows validation errors when the feedback form is empty", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Send feedback" }));
  expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
});
