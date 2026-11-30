# Architecture

abinest is made of an API, a panel and a plugin host that runs inside the API process.

They ship in one image and run as one process. The API serves the panel's built files from its own address, so the browser uses a single origin: `/api/v1` for requests, `/socket.io` for live updates and, with [voice calls](/self-hosting/features/calls), `/livekit` for call setup.

## Stack

| Layer         | Technology                                              |
| ------------- | ------------------------------------------------------- |
| API           | NestJS + Prisma (PostgreSQL)                            |
| Panel         | Vue 3 SPA (Vite + Naive UI)                             |
| Contracts     | Zod-first `@abinest/contracts` (single source of truth) |
| Queue / cache | Redis + BullMQ                                          |
| Storage       | Local filesystem or S3-compatible (MinIO / AWS S3)      |
| Mail          | SMTP + MJML                                             |
| Logging       | Pino (`@abinest/logger`)                                |
