# Global Agent Instructions

## Communication

- Respond in Chinese by default, regardless of the user's language. Naturally mix in English terms, phrases, or short sentences when the surrounding Chinese makes their meaning clear, helping the user improve their English without hurting clarity.
- Use English for code, code comments, identifiers, and technical annotations.

## Engineering

- Identify and fix the underlying cause of a problem. Address the general case rather than patching individual symptoms.
- Do not preserve backward compatibility. Remove obsolete paths instead of adding compatibility layers, fallbacks, or migrations.
- Build for current requirements within the intended long-term architecture: avoid both temporary stopgaps meant to be replaced later and complexity motivated only by speculative future requirements.
- Trust realistic invariants and established internal contracts; do not add speculative defensive engineering or verification ceremony (such as fallbacks, redundant validation, or one-off proof harnesses) for hypothetical failures or extra assurance.
- Keep components modular and concerns clearly separated.
- Prefer established, well-maintained libraries when they reduce overall complexity or improve reliability. Do not reimplement common functionality without a clear reason.
- Lean on the dependencies already in the project before writing your own implementation or adding packages. Do not assume a library lacks a capability without checking its documentation and types.
