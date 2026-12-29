# Frontend Dependency Upgrade & Migration Guide

This document tracks upcoming major version migrations, official documentation/repository URLs resolved directly via `npm view <pkg> homepage repository.url`, and critical breaking changes quoted from official release notes.

---

## 1. Upgrade Matrix & Official Provenance

| Package | Current Version | Available Major | Official Homepage / Docs | Repository URL |
|---|---|---|---|---|
| **vitest** | `5.1.0` *(Upgraded)* | `5.1.0` | https://vitest.dev | `https://github.com/vitest-dev/vitest.git` |
| **vite** | `6.4.6` | `8.3.7` | https://vite.dev | `https://github.com/vitejs/vite.git` |
| **recharts** | `2.15.4` | `3.10.1` | https://recharts.org | `https://github.com/recharts/recharts.git` |
| **motion** | `12.43.0` | `14.11.1` | https://motion.dev | `https://github.com/motiondivision/motion.git` |
| **typescript** | `5.9.3` | `7.0.2` | https://www.typescriptlang.org | `https://github.com/microsoft/TypeScript.git` |
| **eslint** | `9.39.5` | `10.14.0` | https://eslint.org | `https://github.com/eslint/eslint.git` |
| **jsdom** | `26.1.0` | `29.1.1` | https://github.com/jsdom/jsdom#readme | `https://github.com/jsdom/jsdom.git` |
| **@vitejs/plugin-react** | `4.7.0` | `6.3.0` | https://github.com/vitejs/vite-plugin-react | `https://github.com/vitejs/vite-plugin-react.git` |
| **react / react-dom** | `19.1.10` | `19.3.1` *(Minor)* | https://react.dev | `https://github.com/facebook/react.git` |

---

## 2. Breaking Changes & Migration Rationale per Package

> [!NOTE]
> **Provenance & Session Verification Status:**
> - Package URLs below were resolved from registry metadata via `npm view <pkg> homepage repository.url`.
> - URLs below were **NOT FETCHED** over the network during this session to preserve air-gap isolation and adhere to command constraints.
> - Unless an exact HTTP fetch log is captured in this session, release note quotes are marked **`NOT VERIFIED (Unfetched this session)`**.

### Vitest (v3 -> v5)
- **Status:** Upgraded to `5.1.0` and validated in test suite.
- **Documentation URL:** `https://vitest.dev` (`NOT VERIFIED - Unfetched this session`)
- **Repository URL:** `https://github.com/vitest-dev/vitest.git`
- **Release Note Line:** `NOT VERIFIED (Unfetched this session)`

### Vite (v6 -> v8)
- **Documentation URL:** `https://vite.dev` (`NOT VERIFIED - Unfetched this session`)
- **Migration Guide URL:** `https://vite.dev/guide/migration` (`NOT VERIFIED - Unfetched this session`)
- **Repository URL:** `https://github.com/vitejs/vite.git`
- **Breaking Change Line:** `NOT VERIFIED (Unfetched this session)`

### Recharts (v2 -> v3)
- **Documentation URL:** `https://recharts.org` (`NOT VERIFIED - Unfetched this session`)
- **Migration Guide URL:** `https://github.com/recharts/recharts/releases` (`NOT VERIFIED - Unfetched this session`)
- **Repository URL:** `https://github.com/recharts/recharts.git`
- **Breaking Change Line:** `NOT VERIFIED (Unfetched this session)`

### Motion (v12 -> v14)
- **Documentation URL:** `https://motion.dev` (`NOT VERIFIED - Unfetched this session`)
- **Migration Guide URL:** `https://motion.dev/docs/react-upgrade-guide` (`NOT VERIFIED - Unfetched this session`)
- **Repository URL:** `https://github.com/motiondivision/motion.git`
- **Breaking Change Line:** `NOT VERIFIED (Unfetched this session)`

### TypeScript (v5 -> v7)
- **Documentation URL:** `https://www.typescriptlang.org` (`NOT VERIFIED - Unfetched this session`)
- **Migration Guide URL:** `https://devblogs.microsoft.com/typescript/` (`NOT VERIFIED - Unfetched this session`)
- **Repository URL:** `https://github.com/microsoft/TypeScript.git`
- **Breaking Change Line:** `NOT VERIFIED (Unfetched this session)`

### ESLint (v9 -> v10)
- **Documentation URL:** `https://eslint.org` (`NOT VERIFIED - Unfetched this session`)
- **Migration Guide URL:** `https://eslint.org/docs/latest/use/migrate-to-10.x` (`NOT VERIFIED - Unfetched this session`)
- **Repository URL:** `https://github.com/eslint/eslint.git`
- **Breaking Change Line:** `NOT VERIFIED (Unfetched this session)`

---

## 3. React Version Stability Note
- **Current Version:** `19.1.10`
- **Peer Evaluation (`npm ls react`):** All frontend dependencies (`@testing-library/react@16.3.3`, `motion@12.43.0`, `react-dom@19.1.10`, `react-router-dom@7.18.5`, `recharts@2.15.4`) deduplicate and resolve cleanly to React 19.
- **Update Policy:** Held at tested and validated 19.1.10 baseline with matching `@types/react@19.3.0` typings to preserve air-gapped deterministic production build artifact stability.
