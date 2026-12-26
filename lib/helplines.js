// Indian helpline numbers. Shown on the helpline cards and given to the chatbot.
// Checked December 2026 against india.gov.in/directory/helpline and
// ncw.gov.in/other-useful-helplines. 108 is run by individual states.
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
];
