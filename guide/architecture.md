# Architecture

abinest is made of an API, a panel and a plugin host that runs inside the API process.

## Stack

| Layer         | Technology                                              |
| ------------- | ------------------------------------------------------- |
| API           | NestJS + Prisma (PostgreSQL)                            |
| Panel         | Vue 3 SPA (Vite + Naive UI)                             |
| Contracts     | Zod-first `@abinest/contracts` (single source of truth) |
| Queue / cache | Redis + BullMQ                                          |
| Storage       | S3-compatible (MinIO / AWS S3)                          |
| Mail          | SMTP + MJML                                             |
| Logging       | Pino (`@abinest/logger`)                                |
