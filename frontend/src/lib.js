// Base URL of the API. Empty in local dev (Vite proxy); set at build time in the pipeline.
export const API_URL = import.meta.env.VITE_API_URL ?? "";
// Build identifier stamped by CI (commit SHA), shown in the footer to verify deployments.
export const BUILD_ID = import.meta.env.VITE_BUILD_ID ?? "local-dev";

export function filterResources(resources, query) {
  const q = query.trim().toLowerCase();
  if (!q) return resources;
  return resources.filter(
    (r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
  );
}

export function filterAnnouncements(items, category) {
  if (category === "all") return items;
  return items.filter((a) => a.category === category);
}

export function validateFeedback({ name, email, message }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = "Enter your name (at least 2 characters).";
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Enter a valid email address.";
  if (message.trim().length < 5) errors.message = "Write a message of at least 5 characters.";
  return errors;
}
