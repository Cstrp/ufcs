# ufcs

[Read this in Russian — README.ru.md](README.ru.md)

ufcs is a file storage backend. Files are split into chunks that are stored in a
Telegram chat through bot accounts ("workers"), while file metadata lives in a
SQLite database. It exposes an HTTP REST API, serves interactive API
documentation, and localizes error messages in English and Russian.

There is no authentication. The service is meant to run behind a trusted
network or reverse proxy; whoever can reach the API can use it.

## How it works

1. A storage is created with a name and a Telegram chat id. Both are unique.
2. One or more storage workers (Telegram bot tokens) are registered and
   assigned to the storage.
3. An upload is streamed to a temporary local disk, split into chunks
   (20 MiB by default) and sent to the chat as documents named
   `file.ext.part1`, `file.ext.part2`, and so on. Chunk requests are rotated
   across worker tokens to stay within Telegram's rate limits.
4. A download fetches every chunk in order and reassembles the file.
5. Deleting a file or folder removes its rows and, when possible, also deletes
   the chunk messages from the chat. Bots can delete their own messages within
   48 hours; older messages are left in place.

Folders are derived from file paths and exist only in the API, not in Telegram.
Deleting a path with a trailing slash (`/files/docs/`) removes the folder and
everything under it.

## Requirements

- Node.js 24+
- pnpm
- One Telegram bot token per worker, added to the storage chat

## Getting started

```bash
pnpm install
cp .env.example .env
pnpm db:setup
pnpm start:dev
```

The API listens on `http://localhost:3000/api/v1`. Interactive documentation:

- English: http://localhost:3000/api/v1/docs
- Russian: http://localhost:3000/api/v1/docs/ru

OpenAPI documents: `/api/v1/openapi.json` and `/api/v1/openapi.ru.json`.

## Configuration

All variables are optional except `DATABASE_URL`.

| Variable                      | Default                    | Description                          |
| ----------------------------- | -------------------------- | ------------------------------------ |
| `DATABASE_URL`                | `file:./dev.db`            | SQLite connection URL                |
| `PORT`                        | `3000`                     | HTTP port                            |
| `TELEGRAM_API_BASE_URL`       | `https://api.telegram.org` | Telegram Bot API base URL            |
| `TELEGRAM_RATE_LIMIT`         | `18`                       | Requests per worker token per minute |
| `TELEGRAM_CHUNK_SIZE_BYTES`   | `20971520`                 | Upload chunk size                    |
| `TELEGRAM_REQUEST_TIMEOUT_MS` | `60000`                    | Telegram request timeout             |
| `CACHE_TTL_MS`                | `60000`                    | Default cache TTL                    |
| `CACHE_MAX_KEYS`              | `5000`                     | Maximum tracked cache keys           |
| `MAX_UPLOAD_SIZE_BYTES`       | `2147483648`               | Multipart upload limit               |
| `UPLOAD_TEMP_DIR`             | `./.uploads`               | Temporary disk for incoming uploads  |
| `CORS_ORIGINS`                | `*`                        | Comma-separated allowed origins      |
| `DEFAULT_LOCALE`              | `en`                       | Locale used when the request has none|
| `SUPPORTED_LOCALES`           | `en,ru`                    | Locales served to requests           |

## API

Every route is public. Clients are throttled to 120 requests per minute.

### Storages

```bash
curl -X POST http://localhost:3000/api/v1/storages \
  -H 'Content-Type: application/json' \
  -d '{ "name": "my-storage", "chat_id": -1001234567890 }'
```

| Method | Path                    | Description                        |
| ------ | ----------------------- | ---------------------------------- |
| `GET`  | `/api/v1/storages`      | List storages with usage statistics|
| `POST` | `/api/v1/storages`      | Create a storage                   |
| `GET`  | `/storages/:storageId`  | Get one storage                    |
| `DELETE` | `/storages/:storageId`| Delete a storage and its contents  |

### Storage workers

```bash
curl -X POST http://localhost:3000/api/v1/storage_workers \
  -H 'Content-Type: application/json' \
  -d '{ "name": "worker-1", "token": "123456:AAH...", "storage_id": "3f0a..." }'
```

| Method | Path                                          | Description                             |
| ------ | --------------------------------------------- | --------------------------------------- |
| `GET`  | `/api/v1/storage_workers`                     | List workers                            |
| `POST` | `/api/v1/storage_workers`                     | Register a worker (`storage_id` optional)|
| `GET`  | `/storage_workers/has_workers?storage_id=...` | Whether a storage has any workers       |

A storage rejects uploads until it has at least one assigned worker.

### Files

| Method   | Path                                            | Description                              |
| -------- | ----------------------------------------------- | ---------------------------------------- |
| `GET`    | `/storages/:id/files/tree[/:path]`              | List a directory                         |
| `GET`    | `/storages/:id/files/search/:path?search_path=` | Search by case-insensitive path fragment |
| `GET`    | `/storages/:id/files/download/:path`            | Download a file                          |
| `POST`   | `/storages/:id/files/create_folder`             | Create a folder                          |
| `POST`   | `/storages/:id/files/upload`                    | Upload; renames conflicts (`file (1).ext`)|
| `POST`   | `/storages/:id/files/upload_to`                 | Upload to an exact path (409 if taken)   |
| `DELETE` | `/storages/:id/files/:path`                     | Delete a file or a folder recursively    |

```bash
curl -X POST http://localhost:3000/api/v1/storages/$SID/files/upload_to \
  -F 'path=docs/hello.txt' -F 'file=@hello.txt'
```

### Errors

Errors are returned as plain text in the request locale, selected by the
`Accept-Language` header or a `?lang=` query parameter; responses carry a
`Content-Language` header. Status codes: `400` malformed request, `404` missing
entity, `409` name/chat id/token conflict, `413` upload too large, `422`
invalid path or folder name, `429` throttled, `502` Telegram request failed.

## Project layout

```
src/
  common/       cache, domain events, localized errors, pipes, utilities
  config/       environment validation and typed configuration
  database/     Prisma client and repositories
  docs/         OpenAPI documents (EN/RU) and Scalar references
  i18n/         typed EN/RU catalogs
  modules/
    files/            tree, upload, download, search, delete
    health/           database health check
    storage-manager/  Telegram API and chunk transfer
    storage-workers/  worker CRUD and availability
    storages/         storage CRUD
```

## Development

```bash
pnpm start        # start once
pnpm start:dev    # watch mode
pnpm build        # prisma generate + nest build
pnpm lint         # oxlint
pnpm test         # unit tests
pnpm test:e2e     # end-to-end tests on an isolated SQLite database
```

The e2e suite overrides the Telegram client with an in-memory stub, so it runs
without network access.

## Limitations

- Telegram-side messages from uploads made before chunk message ids were
  tracked cannot be deleted through the API.
- A bot can only delete its own messages, and only within 48 hours; older
  chunks stay in the chat when a file is removed.
- The database is a single SQLite file; concurrent writes are serialized by
  better-sqlite3.

## License

[MIT](LICENSE)
