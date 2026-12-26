import { usePreference } from "./usePreference";

export const RELAY_STEPS = "iguess_relay_steps";

export function RelayRevealChoice() {
  const [steps, setSteps] = usePreference(RELAY_STEPS, false);
  return (
    <label className="relay-choice">
      <input
        type="checkbox"
        checked={steps}
        onChange={(event) => setSteps(event.target.checked)}
      />
      Reveal one pass at a time
    </label>
  );
}
