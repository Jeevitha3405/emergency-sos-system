import {
  BLOOD_GROUPS,
  DETAIL_LABELS,
  GENDERS,
} from "@/lib/emergency-details";

const NONE = "None known";

const splitItems = (text) =>
  text.split(",").map((item) => item.trim()).filter(Boolean);

// Buttons where one can be chosen. Pressing it again clears the choice.
function ChoiceField({ field, choices, value, onChange }) {
  return (
    <div className="field" role="group" aria-label={DETAIL_LABELS[field]}>
      <span className="field-label">{DETAIL_LABELS[field]}</span>

      <div className="chips">
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            className="chip"
            aria-pressed={value === choice}
            onClick={() => onChange(field, value === choice ? "" : choice)}
          >
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}

// A text box with common answers that can be added or removed with one tap.
function ListField({
  field,
  prefix,
  suggestions,
  placeholder,
  value,
  onChange,
}) {
  const items = splitItems(value);
  const has = (item) =>
    items.some((entry) => entry.toLowerCase() === item.toLowerCase());

  function toggle(item) {
    let next;

    if (has(item)) {
      next = items.filter(
        (entry) => entry.toLowerCase() !== item.toLowerCase()
      );
    } else if (item === NONE) {
      next = [NONE];
    } else {
      next = [...items.filter((entry) => entry !== NONE), item];
    }

    onChange(field, next.join(", "));
  }

  return (
    <div className="field">
      <label htmlFor={`${prefix}-${field}`}>{DETAIL_LABELS[field]}</label>

      <div className="chips">
        {[NONE, ...suggestions].map((item) => (
          <button
            key={item}
            type="button"
            className="chip"
            aria-pressed={has(item)}
            onClick={() => toggle(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <input
        id={`${prefix}-${field}`}
        type="text"
        maxLength={500}
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(field, e.target.value)}
      />
    </div>
  );
}

// `prefix` keeps the ids unique when two forms are on one page.
export function PersonalFields({ values, onChange, prefix }) {
  // Today in the user's own time zone, as YYYY-MM-DD.
  const today = new Date().toLocaleDateString("en-CA");

  return (
    <>
      <div className="field">
        <label htmlFor={`${prefix}-date_of_birth`}>Date of birth</label>
        <input
          id={`${prefix}-date_of_birth`}
          type="date"
          autoComplete="bday"
          min="1900-01-01"
          max={today}
          value={values.date_of_birth}
          onChange={(e) => onChange("date_of_birth", e.target.value)}
        />
      </div>

      <ChoiceField
        field="gender"
        choices={GENDERS}
        value={values.gender}
        onChange={onChange}
      />

      <div className="field">
        <label htmlFor={`${prefix}-address`}>Home address</label>
        <textarea
          id={`${prefix}-address`}
          rows={2}
          maxLength={300}
          autoComplete="street-address"
          placeholder="House, street, area, city"
          value={values.address}
          onChange={(e) => onChange("address", e.target.value)}
        />
      </div>
    </>
  );
}

export function MedicalFields({ values, onChange, prefix }) {
  return (
    <>
      <ChoiceField
        field="blood_group"
        choices={BLOOD_GROUPS}
        value={values.blood_group}
        onChange={onChange}
      />

      <ListField
        field="allergies"
        prefix={prefix}
        suggestions={["Penicillin", "Peanuts", "Insect stings"]}
        placeholder="Tap above or type your own"
        value={values.allergies}
        onChange={onChange}
      />

      <ListField
        field="medical_conditions"
        prefix={prefix}
        suggestions={[
          "Diabetes",
          "Asthma",
          "High blood pressure",
          "Heart disease",
          "Epilepsy",
        ]}
        placeholder="Tap above or type your own"
        value={values.medical_conditions}
        onChange={onChange}
      />

      <ListField
        field="medicines"
        prefix={prefix}
        suggestions={["Insulin", "Inhaler", "Blood thinner"]}
        placeholder="Names and doses, if you know them"
        value={values.medicines}
        onChange={onChange}
      />

      <div className="field">
        <label htmlFor={`${prefix}-notes`}>Other notes</label>
        <textarea
          id={`${prefix}-notes`}
          rows={2}
          maxLength={500}
          placeholder="For example pregnancy, disability, doctor, languages"
          value={values.notes}
          onChange={(e) => onChange("notes", e.target.value)}
        />
      </div>
    </>
  );
}
