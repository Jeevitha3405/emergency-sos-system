// Indian helpline numbers. Shown on the helpline cards and given to the chatbot.
// Checked December 2026 against india.gov.in/directory/helpline and
// ncw.gov.in/other-useful-helplines. 108 is run by individual states.
// 1033, 139, 14416, 1906, 1554 and 14567 were checked against pages of the
// ministries and services that run them (PIB, NHAI, Indian Railways, MoHFW,
// MoPNG, Indian Coast Guard and DoSJE).
export const MAIN_HELPLINE = {
  number: "112",
  name: "All emergencies",
  note: "Police, fire, medical and rescue",
  icon: "phone",
};

export const HELPLINES = [
  { number: "100", name: "Police", note: "Crime or threat", icon: "shield" },
  { number: "101", name: "Fire", note: "Fire and rescue", icon: "flame" },
  { number: "108", name: "Ambulance", note: "Many states", icon: "medical" },
  { number: "102", name: "Ambulance", note: "National service", icon: "medical" },
  { number: "181", name: "Women helpline", note: "Abuse or violence", icon: "person" },
  { number: "1098", name: "Child helpline", note: "Children in need", icon: "child" },
  { number: "1930", name: "Cyber crime", note: "Online fraud", icon: "lock" },
  { number: "1033", name: "Highway help", note: "National highways", icon: "road" },
  { number: "139", name: "Railway help", note: "Security or medical", icon: "train" },
  { number: "14416", name: "Mental health", note: "Tele-MANAS, 24 hours", icon: "heart" },
  { number: "1906", name: "Gas leak", note: "LPG cylinders", icon: "flame" },
  { number: "1554", name: "Coast Guard", note: "Danger at sea", icon: "anchor" },
  { number: "14567", name: "Senior citizens", note: "8 AM to 8 PM", icon: "person" },
];
