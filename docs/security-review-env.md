# Security Review: `.env.enc` (Phase 0)

This review does not change the file and does not print decrypted values. It records facts so Thomas can decide item 9 in `docs/adoption-plan.md`.

## Facts

- `.env.enc` is **tracked in git** at the repo root. Last content commit: `d464651` ("Refactor tests and implementations across various modules").
- Format: SOPS-style encrypted environment file (values look like `ENC[AES256_GCM,...]`).
- One variable name is visible in the encrypted header: `SONAR_TOKEN`. The value is encrypted. No other credential values were read.
- A local decrypted copy `.env.dec` exists on this machine. It is **not tracked** (`.gitignore` has `*.dec*`) and was not read.
- No script in the repo decrypts or uses `.env.enc`. CI uses `secrets.SONAR_TOKEN` instead, so the encrypted file is not needed by CI.
- No workflow prints `.env.enc` or `.env.dec` contents.

## Risk

- The encrypted token is public in git history. If the encryption key or passphrase ever leaked, the token is exposed.
- The local `.env.dec` holds a readable token on disk.

## Recommendation (for Thomas)

- If the `SONAR_TOKEN` in `.env.enc` is still active, **rotate it** in SonarCloud and update the GitHub secret.
- Then remove `.env.enc` from the repo (and history if desired) and delete `.env.dec` locally.
- Do not change or delete either file until Thomas agrees. Both are left untouched in this work.
