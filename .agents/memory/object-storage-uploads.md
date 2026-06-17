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

`useUpload` from `@workspace/object-storage-web` does steps 1-2 and returns `{objectPath}`.

**Why server-side validation is required:** client-side size/type checks are bypassable.
- `request-url` enforces 5MB max + a content-type allowlist (images jpg/png/webp + pdf/doc/docx/txt for chat). Reject with 400.
- Chat POST must validate `attachmentUrl` starts with `/objects/` (reject external URLs — they'd be rendered as `<img src>`/`<a href>` directly), and length-clamp attachmentType/name.

**Chat conversation membership:** `GET`/`POST /chat/:conversationId/messages` MUST verify the authed doctor is `doctor1Id` or `doctor2Id` of the conversation, else 403 (IDOR otherwise). Use `getConversationForDoctor()`.

Copied infra files (`lib/objectStorage.ts`, `lib/objectAcl.ts`, `routes/storage.ts`) are from the object-storage skill — don't rewrite. The skill's `objectStorage.ts` needs a `(await response.json()) as {signed_url: string}` cast to pass strict TS.

Project is React 19, so Uppy v5 (peer react>=19) installs cleanly — no pnpm react override needed (the `$react` override broke install; removed).
