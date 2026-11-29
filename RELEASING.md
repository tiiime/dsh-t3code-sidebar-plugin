# Releasing

npm publishing is CI-only. Do not run `npm publish` locally.

## Status

The current workflow uses a one-time `NPM_TOKEN` secret because npm does not allow OIDC Trusted Publishing to create a package that does not exist yet. After the first publish, switch to Trusted Publishing and remove the secret.

Official docs: https://docs.npmjs.com/trusted-publishers

## First publish (bootstrap)

1. Create an npm token that can publish/create `dsh-t3code-sidebar-plugin` (an Automation token is the safest bootstrap option).
2. In GitHub, open **Settings → Secrets and variables → Actions** and add it as `NPM_TOKEN`.
3. Tag the released commit and push the tag:

       git tag v0.3.1
       git push origin v0.3.1

4. Wait for the [Publish npm](.github/workflows/publish.yml) workflow to publish the first version.

## Configure Trusted Publishing

After the package exists on npm:

1. Open **npmjs.com → Packages → dsh-t3code-sidebar-plugin → Settings → Trusted publishing**.
2. Add a **GitHub Actions** publisher with exactly:
   - Organization or user: `tiiime`
   - Repository: `dsh-t3code-sidebar-plugin`
   - Workflow filename: `publish.yml`
   - Environment name: leave blank (the workflow does not use an environment)
3. Save the configuration. It must complete its first publish within 2 days.

## Switch the workflow to OIDC

After the publisher is configured:

1. Remove the `NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}` block from the publish step.
2. Add a step before publishing to use a trusted-publishing-capable npm CLI:

       npm install -g npm@latest

   Trusted publishing requires npm 11.5.1+ (use latest; Node 22.14+).
3. Keep `permissions: id-token: write` and publish with:

       npm publish --access public --provenance

4. Remove `NPM_TOKEN` from GitHub Actions secrets.
5. Push a new tag; the workflow now authenticates through GitHub OIDC, with no long-lived npm token.

## Release checklist

1. Bump `plugin/package.json` and `plugin/package-lock.json`, merge to `main`.
2. Ensure the tag matches the package version:

       git tag v0.3.2
       git push origin v0.3.2

3. Watch **Actions → Publish npm**. A version already on npm is skipped, so reruns are safe.
