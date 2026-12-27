// Details that help in an emergency. Shared by the server and the browser.

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const GENDERS = ["Female", "Male", "Other"];

const TEXT_LIMITS = {
  address: 300,
  allergies: 500,
  medical_conditions: 500,
  medicines: 500,
  notes: 500,
};

export const EMPTY_DETAILS = {
  date_of_birth: "",
  gender: "",
  address: "",
  blood_group: "",
  allergies: "",
  medical_conditions: "",
  medicines: "",
  notes: "",
};

export const DETAIL_LABELS = {
  date_of_birth: "Date of birth",
  gender: "Gender",
  address: "Home address",
  blood_group: "Blood group",
  allergies: "Allergies",
  medical_conditions: "Medical conditions",
  medicines: "Regular medicines",
  notes: "Other notes",
};

export const PERSONAL_DETAILS = ["date_of_birth", "gender", "address"];

export const MEDICAL_DETAILS = [
  "blood_group",
  "allergies",
  "medical_conditions",
  "medicines",
  "notes",
];

function isPastDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;

  const date = new Date(`${text}T00:00:00Z`);

  // The second check rejects days that do not exist, such as 31 February. One
  // extra day is allowed, because the user's time zone may be ahead.
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(text) &&
    text >= "1900-01-01" &&
    date.getTime() <= Date.now() + 24 * 60 * 60 * 1000
  );
}

// Checks the details sent with a profile. Empty fields are saved as NULL.
// Returns { details } ready to save, or { message } saying what is wrong.
export function readDetails(input) {
  const details = {};

  for (const field of Object.keys(EMPTY_DETAILS)) {
    const value = input?.[field];
    details[field] = (typeof value === "string" && value.trim()) || null;
  }

  if (details.date_of_birth && !isPastDate(details.date_of_birth)) {
    return { message: "Please enter a valid date of birth" };
  }

  if (details.gender && !GENDERS.includes(details.gender)) {
    return { message: "Please choose a gender from the list" };
  }

  if (details.blood_group && !BLOOD_GROUPS.includes(details.blood_group)) {
    return { message: "Please choose a blood group from the list" };
  }

  for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
    if (details[field]?.length > limit) {
      return {
        message: `${DETAIL_LABELS[field]} can have at most ${limit} characters`,
      };
    }
  }

  return { details };
}
