---
name: deployment
description: "Choose and deploy to Cloudflare Workers and Neon, self-host on Linux with Docker Compose, or use Anhedral Platform for managed hosting and release promotion."
---

# Deployment

Identify the requested outcome and who operates the infrastructure. If the user asks for advice, compare the applicable options and explain the tradeoffs before making changes. For a deployment, use the owner’s selected destination and environments. If the destination is unclear after inspecting the project and its release configuration, ask which hosting model they want.

| Destination | Choose it when | Follow |
| --- | --- | --- |
| Cloudflare and Neon | The owner wants Workers, managed Postgres and optional private R2 in their own provider accounts. | [Cloudflare and Neon](references/cloudflare-and-neon.md) |
| Self-hosted Linux | The operator wants control of the host and data location and will maintain ingress, persistence, backups and restores. | [Self-hosted Linux](references/self-hosted-linux.md) |
| Anhedral Platform | The owner wants Anhedral to manage release candidates, hosting and promotion for a linked project. | [Anhedral Platform](references/anhedral-platform.md) |

Read the reference for the selected destination and follow its staging, verification and promotion steps.
