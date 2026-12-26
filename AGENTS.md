<!-- engineering-standards:begin -->
## Engineering standards

Use the versioned profile in `.engineering/policy.json`. Run `python .engineering/engineering.py verify` before proposing a change or release. For TypeScript and PCF, format only with `python .engineering/engineering.py format`; running Prettier over the whole repository also rewrites managed files. Do not edit the generated files, weaken analyzers, mute warnings, skip tests, add inline suppressions or fake passing output. Prefer simple supported APIs, minimal dependencies, small cohesive functions and meaningful failure-case tests. Review new dependencies and resource usage. Fix findings; centrally approved exceptions require a separate policy change. A successful check is not a substitute for review or host testing.
<!-- engineering-standards:end -->
