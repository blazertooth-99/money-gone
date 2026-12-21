---
name: antislop
description: Ban placeholder code, dummy functions, and unnecessary boilerplate.
---

# Antislop Rules

- **Strictly banned:** `// TODO`, `// FIXME`, `// ... existing code`, mock/dummy implementations, unused imports, or dead variables.
- Write **complete, production-ready** logic with strict TypeScript types (no `any` unless unavoidable and explicitly justified).
- Handle real edge cases inline (null/empty values, `try/catch`, offline state, revoked permissions, 401 token expiry).
- Do NOT create wrapper abstractions or helper files for single-use 2-line logic.
- Follow existing repo conventions and `AGENTS.md` schema/audit gates without inventing duplicate dependencies.