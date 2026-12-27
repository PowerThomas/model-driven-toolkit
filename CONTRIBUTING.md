# Contributing

Open an issue before you build something larger. The main rule decides what fits: if Power Fx can do it, it does not belong in this toolkit.

## Development

You need Node.js, Python 3.10 or later and [Gitleaks](https://github.com/gitleaks/gitleaks).

```sh
npm ci
npm run test:ci
python .engineering/engineering.py format
python .engineering/engineering.py verify
```

The [Engineering Standards](https://github.com/PowerThomas/engineering-standards) govern this repository, and every pull request runs the same checks. Access to the global Client API is approved there as `EXC-0001`, for `core/host/platform-access.ts` only and with an expiry date.

A green check does not prove that a control works in the app. Test changes in a published model-driven app and describe what you tested in the pull request.

## Release

1. Set the new version in `package.json`, `package-lock.json`, the control manifests and `Solution.xml`.
2. Add `docs/releases/v<version>.md` and merge to `main`.
3. Run the **Package solution** workflow on `main` with **Publish a release** checked. It builds the managed and unmanaged packages, sets the tag and creates the release.
