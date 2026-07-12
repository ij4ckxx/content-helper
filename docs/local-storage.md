# Local storage

Small workspace preferences are persisted through Zustand to localStorage. Projects use an IndexedDB database named `frameforge`, schema version 1, with a `projects` object store keyed by project ID.

Every loaded project passes the shared Zod schema. JSON imports require schema version 1 and reject malformed fields and duplicate project/scene/image IDs. Normal JSON exports contain metadata and filenames, not base64 image bodies.

The version 2 database migration adds an `images` object store. Scene image blobs are keyed by project and image ID and indexed by project, allowing project deletion to remove its image data in one transaction. The storyboard JSON continues to reference lightweight image metadata only.

IndexedDB can be unavailable in private or restricted browsing contexts. The interface reports storage failures and keeps source image processing independent of project persistence.
