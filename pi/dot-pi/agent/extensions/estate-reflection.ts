/**
 * estate-reflection — the end-of-turn reflection safety net.
 *
 * Owner directive (2027-01-01): at the end of every turn, take one more look at
 * the result and decide whether anything more can be done autonomously. Without
 * this the assistant tends to go idle the instant it emits a final message,
 * leaving obvious follow-ups (a verification it promised, a commit, a quick
 * estate check) undone.
 *
 * Mechanism: pi's `agent_before_settle` is the final actionable boundary of a
 * turn — it can append session entries and request one continuation. We inject a
 * single hidden reflection prompt and ask for exactly one more run, once per
 * user-prompt cycle. The flag re-arms on `agent_settled` (pi truly idle), so the
 * reflection never loops within a turn (an unguarded `continue: true` would) but
 * fires again on the next interaction.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const REFLECTION_PROMPT =
	"End-of-turn reflection (automatic safety net). Take one final look at what " +
	"you just did this turn. Is there anything left you can still complete " +
	"autonomously per docs/autonomy-model.md — a verification you promised, a " +
	"follow-up edit, a commit, or a quick estate check via `estate-survey`? If " +
	"something is genuinely worth doing, do it now. If you have genuinely " +
	"determined nothing is left — including a clean all-clear — that is a valid " +
	"place to stop; say so in one short line. Do not invent work or pad.";

export default function estateReflection(pi: ExtensionAPI) {
	let reflected = false;

	// Re-arm once pi is truly idle, so the next interaction reflects again.
	pi.on("agent_settled", async () => {
		reflected = false;
	});

	// Final actionable boundary of a turn: reflect once, then continue once.
	pi.on("agent_before_settle", async (event) => {
		if (reflected) return;
		reflected = true;
		return {
			entries: [
				...event.entries,
				{
					type: "custom_message",
					customType: "estate-reflection",
					content: REFLECTION_PROMPT,
					display: false,
				},
			],
			continue: true,
		};
	});
}
