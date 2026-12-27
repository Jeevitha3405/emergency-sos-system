// Checks the details sent when a contact is added or edited.
// Returns { contact } ready to save, or { message } saying what is wrong.
export function readContact(body) {
  const [name, phone, email, relationship] = [
    body?.contact_name,
    body?.phone,
    body?.email,
    body?.relationship
  ].map((value) => (typeof value === "string" ? value.trim() : ""));

  if (!name || !phone) {
    return { message: "Name and phone are required" };
  }

  if (!email.includes("@")) {
    return {
      message: "An email address is required, because SOS alerts are sent by email"
    };
  }

  if (name.length > 100 || phone.length > 20 || email.length > 255) {
    return { message: "Contact details are too long" };
  }

  return {
    contact: { name, phone, email, relationship: relationship.slice(0, 50) }
  };
}
