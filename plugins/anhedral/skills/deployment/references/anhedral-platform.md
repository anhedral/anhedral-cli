# Anhedral Platform

Use the matching CLI’s command help for supported flags.

## Connect the project

Use the matching Anhedral CLI and the owner's trusted Platform origin. Run `anhedral login`, then `anhedral whoami --context --human` and `anhedral projects list --human`. For existing source, register a new project with `anhedral projects create --name <name> --link --human` or link an existing project with `anhedral link --project <uuid> --team <uuid>`. Confirm live access and the intended project before writes. After an interrupted creation, repeat the same command to recover its request.

## Host on Anhedral

1. Inspect the source and preview packaging with `anhedral source upload --dry-run`. Upload the reviewed source with `anhedral source upload` and inspect its receipt with `anhedral source status`. Preserve the request identity across retries.
2. Configure private values separately for staging and production with `anhedral env list`, `env import` or `env set`. Preview imports with `--dry-run`; supply values on stdin or through an owner-only file. Keep secrets out of chat, command arguments and source archives.
3. Run `anhedral deploy plan --manifest <file>` against the sealed upload. Review source, runtime, dependency and admission results. Run `anhedral deploy prepare`, then `anhedral deploy status`. Proceed to staging only with a ready candidate. Report any admission or configuration blocker with the receipt.
4. Check `anhedral staging status`, deploy with `anhedral staging deploy --candidate <uuid>`, then check status and logs. Exercise the staging endpoint, sign-in and the requested app workflow before promotion.
5. Read `anhedral production status` for current release state and approval policy. With production authorization, promote the tested candidate using `anhedral production deploy --candidate <uuid> --name <slug>`. Verify the receipt, public endpoint and `anhedral logs --environment production`. Report the candidate, environment, deployment state and checks performed.
