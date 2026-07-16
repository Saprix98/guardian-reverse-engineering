# Phase 18 — Capture Commands and Station Identity Fix

- Implemented k13 REQUEST_SCREEN_CAPTURE.
- Implemented k14 REQUEST_SCREEN_CAPTURE_AS_MEDIA.
- k1/k13/k14 now carry stationId in media query and multipart fields.
- Media uploads include tabId, commandId and capturedAt.
- Fixed STATION_HTML_CAPTURE spelling.
- Command status now posts to /api/public/extension/command-event with both commandId and stationId.
- Removed misuse of /api/Stations/Symptoms/{commandId} for command reporting.
