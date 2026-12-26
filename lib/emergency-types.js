// `opening` is the first thing an emergency contact reads. It is written here,
// not by Gemini, so it always appears even if Gemini is unavailable.
export const EMERGENCY_TYPES = [
  {
    id: "medical",
    label: "Medical emergency",
    opening: "Call them now. If they do not answer or sound unwell, call 112 and give their location.",
  },
  {
    id: "accident",
    label: "Accident or injury",
    opening: "Call them now. If they are hurt or do not answer, call 112 and give their location.",
  },
  {
    id: "fire",
    label: "Fire",
    opening: "Call 112 or 101 now and give their location. Do not enter a burning building yourself.",
  },
  {
    id: "violence",
    label: "Attack or violence",
    opening: "Call 112 now and give their location. Be careful about calling them: a ringing phone could give them away if they are hiding.",
  },
  {
    id: "unsafe",
    label: "Feeling unsafe or followed",
    opening: "Send a short text first, because a ringing phone could draw attention. If they do not reply quickly or say they are in danger, call 112 and give their location.",
  },
  {
    id: "disaster",
    label: "Flood or natural disaster",
    opening: "Try to reach them by text or call. If they are in danger or do not answer, call 112 and give their location. Do not travel into the danger area.",
  },
  {
    id: "other",
    label: "Other or not sure",
    opening: "We do not know what is wrong. Try to reach them now. If they do not answer or say they are in danger, call 112 and give their location.",
  },
];

// Unknown values become "other": an SOS must never fail because of its type.
export function getEmergencyType(id) {
  return (
    EMERGENCY_TYPES.find((type) => type.id === id) ||
    EMERGENCY_TYPES[EMERGENCY_TYPES.length - 1]
  );
}
