---
name: Object storage uploads (photos + chat media)
description: How file uploads work in QRX — presigned flow, path/serving convention, and required server-side validation
---

# Object storage uploads

Upload flow (presigned, two-step):
1. `POST /api/storage/uploads/request-url` with JSON `{name, size, contentType}` → returns `{uploadURL, objectPath, metadata}`. `objectPath` is `/objects/<id>`.
2. Client `PUT`s raw bytes directly to `uploadURL` (GCS signed URL).
3. Store `objectPath` in the DB (doctors.photoUrl, chatMessages.attachmentUrl).
4. Serve via `GET /api/storage/objects/<id>` (route `/storage/objects/*path`).

Frontend serving helper: `artifacts/rxmanager/src/lib/storage.ts` → `storageUrl(path)` maps `/objects/...` → `/api/storage/objects/...`. Reuse it everywhere a stored object is displayed/downloaded.

`useUpload` from `@workspace/object-storage-web` does steps 1-2 and returns `{objectPath}`. It uses raw `fetch`, so it does NOT inherit the api-client-react `setAuthTokenGetter` plumbing — pass `getAuthToken: () => localStorage.getItem("auth_token")` to its options or the request-url call hits the now-authenticated endpoint with no token and 401s. The token goes only on request-url, never on the presigned PUT (that's a direct GCS URL).

**Why server-side validation is required:** client-side size/type checks are bypassable.
- `request-url` enforces 5MB max + a content-type allowlist (images jpg/png/webp + pdf/doc/docx/txt for chat). Reject with 400.
- Chat POST must validate `attachmentUrl` starts with `/objects/` (reject external URLs — they'd be rendered as `<img src>`/`<a href>` directly), and length-clamp attachmentType/name.

**Chat conversation membership:** `GET`/`POST /chat/:conversationId/messages` MUST verify the authed doctor is `doctor1Id` or `doctor2Id` of the conversation, else 403 (IDOR otherwise). Use `getConversationForDoctor()`.

**Private objects can't be rendered with plain `<img src>`/`<a href>`.** Auth here is a localStorage bearer token, which the browser does NOT attach to image/link/navigation requests — so private chat media served behind the auth check 403s in those tags. Fetch them via `fetch()` with the `Authorization` header → `URL.createObjectURL(blob)` (see `lib/storage.ts` `fetchObjectBlobUrl`/`downloadObject` + the `AuthedImage` component). Public objects (doctor photos) are fine in a plain `<img src>` because their serving branch needs no auth.

**Storage endpoints are NOT public by default.** The copied skill scaffold leaves upload + object-serving open; both need explicit authz in this app:
- `POST /storage/uploads/request-url` requires an authenticated uploader (else 401) — otherwise anyone can mint signed upload URLs (storage-abuse). Allowed = users with a `doctorId` (doctors/assistants) OR `role === "admin"`. **Gotcha:** admins have NO `doctorId`, so a doctor-only check (`getDoctorFromAuth`) silently 401s every admin upload — any admin-facing upload (e.g. homepage hero image) MUST also accept admins.
- `GET /storage/objects/*` is authorized by DB reference, not ACL metadata: an object is public only if it is referenced as a public asset — a `doctors.photoUrl` (profile photos for anonymous patients) OR the `app_settings.heroImageUrl` (homepage hero, rendered to anonymous visitors); otherwise it is private chat media, served only to a participant of the conversation whose `chatMessages.attachmentUrl` matches. Unreferenced objects are denied (403). **Any new publicly-displayed object type must add its own whitelist branch in `canReadObject`, or the anonymous `<img>` 403s.**
- **Why DB-driven, not the skill's ACL metadata:** ACL must be set after the object exists (extra finalize round-trip), and chat membership can't be expressed as a static object owner. Reusing the existing booking-token auth + a membership query is simpler and keeps profile-photo publicity correct.
- **Consequence for the client:** an object isn't readable until it's referenced in the DB, so the chat "pending attachment" preview (uploaded but not yet sent) must render from a local `URL.createObjectURL(file)`, not `storageUrl(objectPath)`.

Copied infra files (`lib/objectStorage.ts`, `lib/objectAcl.ts`, `routes/storage.ts`) are from the object-storage skill — don't rewrite. The skill's `objectStorage.ts` needs a `(await response.json()) as {signed_url: string}` cast to pass strict TS.

Project is React 19, so Uppy v5 (peer react>=19) installs cleanly — no pnpm react override needed (the `$react` override broke install; removed).

**Public read = DB-referenced whitelist:** `routes/storage.ts` `canReadObject()` only serves an object to anonymous users if its objectPath is referenced by a column whitelisted there (doctor photoUrl, app_settings.heroImageUrl, blog_posts.coverImageUrl). Any NEW feature with publicly-shown uploaded media MUST add its column to this whitelist or the image 403s for logged-out visitors.
