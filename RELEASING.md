# Releasing

npm publishing is CI-only. Do not run `npm publish` locally.

## Status

Trusted Publishing is configured and active for `dsh-t3code-sidebar-plugin`. Releases authenticate through GitHub Actions OIDC; there is no `NPM_TOKEN` secret and no local npm login required.

Trusted publisher settings:

| Field | Value |
|---|---|
| Provider | GitHub Actions |
| Organization or user | `tiiime` |
| Repository | `dsh-t3code-sidebar-plugin` |
| Workflow filename | `publish.yml` |
| Environment | blank |
| Allowed action | npm publish |

Official docs: https://docs.npmjs.com/trusted-publishers

## Release a version

1. Bump `plugin/package.json` and `plugin/package-lock.json`, then merge to `main`.
2. Tag the merged commit and push the tag:

       git tag v0.3.3
       git push origin v0.3.3

3. The [Publish npm](.github/workflows/publish.yml) workflow validates that `v<version>` matches `package.json`, builds, tests, and publishes with provenance.

A tag whose version is already on npm is skipped, so reruns are safe. The workflow can also be started from **Actions → Publish npm → Run workflow** after the version is ready.

The workflow uses OIDC and `npm publish --access public --provenance`; do not add an npm token back to the repository.
