import { filterAnnouncements, filterResources, validateFeedback } from "./lib.js";

const resources = [
  { id: 1, title: "Member handbook", description: "Rules and rights" },
  { id: 2, title: "Event calendar", description: "Upcoming workshops" },
];

describe("filterResources", () => {
  it("returns everything for an empty query", () => {
    expect(filterResources(resources, "  ")).toHaveLength(2);
  });
  it("matches title or description, ignoring case", () => {
    expect(filterResources(resources, "HANDBOOK")).toHaveLength(1);
    expect(filterResources(resources, "workshops")[0].id).toBe(2);
  });
});

describe("filterAnnouncements", () => {
  const items = [{ category: "events" }, { category: "notices" }];
  it("keeps all items for 'all'", () => expect(filterAnnouncements(items, "all")).toHaveLength(2));
  it("filters by category", () => expect(filterAnnouncements(items, "events")).toHaveLength(1));
});

describe("validateFeedback", () => {
  it("accepts a valid form", () => {
    expect(validateFeedback({ name: "Amina", email: "a@b.co", message: "Hello there" })).toEqual({});
  });
  it("reports every invalid field", () => {
    const errors = validateFeedback({ name: "A", email: "nope", message: "hi" });
    expect(Object.keys(errors)).toEqual(["name", "email", "message"]);
  });
});
