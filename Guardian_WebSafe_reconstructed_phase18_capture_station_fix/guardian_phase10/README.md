# Guardian WebSafe reconstructed source — Phases 1–4

This project reconstructs Guardian WebSafe 1.0.30 into named, typed and
maintainable TypeScript modules while retaining an exact-behavior compatibility
build.

## Current deliverables

- `dist/` — loadable compatibility extension using the original runtime bundles.
- `src/` — clean reconstructed TypeScript source.
- `reconstructed-source/` — compiled clean source with declarations and maps.
- `docs/WIRE_PROTOCOL.md` — confirmed protocol inventory.
- `docs/RECONSTRUCTION_STATUS.md` — migration boundary and validation status.

## Implemented clean modules

Phases 1–2:

- lifecycle, alarms and runtime routing
- screenshot/MHTML capture and QR capture port
- storage/configuration and known tab commands

Phases 3–4:

- endpoint catalog and protocol mapping
- password login, refresh-token and registration fallback
- single-flight authentication operations
- authenticated HTTP and GraphQL clients
- HTTP 401 and GraphQL authorization recovery
- multipart media uploads

## Commands

```bash
npm ci
npm run typecheck
npm run build:source
npm run build
npm run check
```

Load `dist/` through Chrome's **Load unpacked** flow for the exact-compatibility
runtime. The clean source is not switched into production execution until the
libsodium-compatible key provider and encrypted WebSocket protocol are complete
in Phase 5.

## Reconstruction progress
Phase 7 adds the readable content runtime architecture. See `README_PHASE7.md`.

## Phase 8 popup build

Run `npm run build:popup` to create the clean React popup in
`reconstructed-popup/`. See `README_PHASE8.md` for the reconstructed screens and
compatibility boundary.

## Phase 10

Phase 10 adds compatibility validation, fixes popup/background ping alignment, prevents duplicate route-change messages, and documents remaining live-test requirements. See `README_PHASE10.md` and `docs/COMPATIBILITY_REPORT.md`.
