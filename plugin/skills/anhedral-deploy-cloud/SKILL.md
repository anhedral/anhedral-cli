---
name: anhedral-deploy-cloud
description: Deploy an Anhedral CLI application directly to Cloudflare Workers and Neon Postgres. Use for staging, production promotion, private R2 bindings, and verification in the owner's cloud accounts.
---

# Cloud deployment

Inspect the project's manifests, Wrangler configurations, migrations and existing release workflow. Preserve the owner's infrastructure-as-code, regions, domains and promotion policy. For a new web project, run `anhedral init <directory>`, enter it, then select additions such as `anhedral add web api db auth storage`. For existing projects, inspect with `anhedral stack doctor` and preserve customized source. Direct provider deployment uses the owner's Cloudflare and Neon access.

1. Identify the requested environments and destinations. Reuse designated resources or provision those requested. The generated web Worker reaches the Hono API Worker through its service binding. Match each environment's binding to its own API Worker. Expose the app at its intended origin. Inspect the generated auth proxy and configure the enabled Better Auth methods, public origin and secret accordingly.
2. Isolate staging and production credentials and data. Configure the API with the environment's Neon connection as a secret. When storage is selected, bind that environment's private R2 bucket to the API as `FILES`. Declare the service and R2 bindings for each Wrangler environment. The generated file routes scope keys to a user. Implement project sharing or roles only when the app requires them, including authorization for reads, writes and deletes.
3. Use the generated toolchain and lockfile. Run the project's checks/build and dependency audit. Review generated SQL and apply migrations explicitly to the intended database. Deploy staging using the project's release workflow, then exercise its public URL, sign-in and the app's main workflow. Test allowed and denied access for protected features.
4. Promote the tested revision according to the owner's release process. If the production target or promotion authorization is missing, report the verified staging result and the remaining release step. Record Worker versions and URLs, database migration state, and the previous compatible application version. A Worker rollback does not reverse a database migration.
