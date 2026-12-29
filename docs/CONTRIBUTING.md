# Contributing Guidelines

1. **Branch Convention**: Branch exclusively from `main` using assigned workstreams:
   - `ws1/detection-engine` (Detectors, ML, FSM, Baseline Profiler)
   - `ws2/ingestion-testbed` (PCAP Ingestion, Parsers, Traffic Generator)
   - `ws3/backend-api-mitigation` (FastAPI, WebSockets, Inline Proxy Isolation)
   - `ws4/soc-dashboard` (React + TypeScript Dark SOC UI)
2. **Never Commit Raw Data**: Keep `.pcap`, `data/raw/`, `models/`, and `Base Doc` ignored.
3. **Automated Verification**: Every Pull Request must pass the full test suite (`pytest`).
4. **Contract Changes**: Changes to `backend/schemas/` and `docs/API_CONTRACT.md` go in their own small PR to `main` and must be announced to the team.
5. **No Direct Pushes**: Direct commits to `main` are disallowed; merge via reviewed PRs.
