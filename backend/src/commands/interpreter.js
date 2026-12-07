import { analyzeRuleBasedCommand } from './intents.js'
import { recognizeDashboardCustomization } from '../../../shared/dashboardPreferences.mjs'

/** Provider-independent contract: interpret({ command, role }) -> intent | null. */
export class RuleBasedCommandInterpreter {
  async interpret({ command, role }) {
    const customization = recognizeDashboardCustomization(command, role)
    if (customization) return customization
    return analyzeRuleBasedCommand(command, role)
  }
}

// Future interpreters (including Gemini) can implement the same contract. The
// rule-based interpreter remains the active safe fallback until then.
export function createCommandInterpreter({ primary = null, fallback = new RuleBasedCommandInterpreter() } = {}) {
  return {
    async interpret(input) {
      if (primary) {
        try {
          const candidate = await primary.interpret(input)
          if (candidate && candidate.status !== 'unsupported') return candidate
        } catch { /* Fall back to the deterministic allowlisted interpreter. */ }
      }
      return fallback.interpret(input)
    },
  }
}

export const commandInterpreter = createCommandInterpreter()
