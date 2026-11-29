# Releasing

npm publishing is CI-only. Do not run `npm publish` locally.

## One-time setup

1. Create an npm **Granular Access Token** with publish access for `dsh-t3code-sidebar-plugin`.
2. In GitHub, open **Settings → Secrets and variables → Actions** and add the token as `NPM_TOKEN`.
3. Keep 2FA enabled on the npm account; the automation token is used by CI.

## Publish a release

1. Bump the version in `plugin/package.json` (and `plugin/package-lock.json`), then merge to `main`.
2. Tag the merged commit and push the tag:

       git tag v0.3.1
       git push origin v0.3.1

3. The [Publish npm](.github/workflows/publish.yml) workflow validates that `v<version>` matches `package.json`, builds, tests, and publishes with provenance.

A tag whose version is already on npm is skipped, so reruns are safe. The workflow can also be started from **Actions → Publish npm → Run workflow** after the version is ready.

## Optional: publish on merge

The default trigger is tag-only. To publish on every merge to `main`, add a `push.branches: [main]` trigger to the workflow; the existing "already published" check prevents duplicate releases, but every merge with an unpublished version will publish automatically.
