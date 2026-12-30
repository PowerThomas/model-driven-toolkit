# Contributing

Open an issue before you build something larger. The main rule decides what fits: if Power Fx can do it, it does not belong in this toolkit.

The toolkit consists of [modules](docs/modules.md). Read their rules before you add or rename something.

## Development

You need Node.js, Python 3.10 or later and [Gitleaks](https://github.com/gitleaks/gitleaks).

```sh
npm ci
npm run test:ci
python .engineering/engineering.py format
python .engineering/engineering.py verify
```

The [Engineering Standards](https://github.com/PowerThomas/engineering-standards) govern this repository, and every pull request runs the same checks. Two exceptions are approved there, for `core/host/platform-access.ts` only and with an expiry date: `EXC-0001` for the global Client API and `EXC-0002` for `window.parent` in Form Blocks.

A green check does not prove that a control works in the app. Test changes in a published model-driven app and describe what you tested in the pull request.

### Form Actions, Command Actions, Form Blocks and the skill

`form-actions/catalog.json`, `command-actions/catalog.json` and `form-blocks/catalog.json` describe every action and block. The reference files of the skill are generated from these files and from the control manifests. The badges and the copies of the page templates in the skill are generated too. After a change, run:

```sh
npm run write:skill
```

The tests fail when these files are out of date, or when an action is missing in the catalog. Never change how an existing action behaves, or the order of its parameters: makers have rules that depend on it. Add a new action instead.

An action that sets the value of a column also calls `fireOnChange` on it, but only when the value really changed. A script that sets a value does not start On Change by itself, so other rules and the Stepper would miss it. The maker should not have to know this.

`npm run build:scripts` writes the scripts to `out`. The **Package modules** workflow puts them in their solutions. Never rename the script or the solution: every rule on a form points to them.

### Form Controls

`form-controls` has the controls for columns on a form. They are virtual controls, so React and Fluent come from Power Apps and are not in the package. `npm run build` builds every control in the repository. `Controls.pcfproj` and `FormControls.pcfproj` each keep only the controls of their own solution. Add a new control to both files, to the check in `package.yml` and to `readFormControls` in `scripts/skill-references.mjs`.

## Release

Every module has its own version, workflow and release. Run the workflow on `main` with the release option. It builds the packages, sets the tag and creates the release.

| Module               | Set the version in                                                                                                       | Release notes                                      | Workflow                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | -------------------------------- |
| Custom Page Controls | `package.json`, `package-lock.json`, the control manifests and `solution/src/Other/Solution.xml`                         | `docs/releases/custom-page-controls-v<version>.md` | **Package Custom Page Controls** |
| Form Actions         | `form-actions/solution/src/Other/Solution.xml`                                                                           | `docs/releases/form-actions-v<version>.md`         | **Package modules**              |
| Command Actions      | `command-actions/solution/src/Other/Solution.xml`                                                                        | `docs/releases/command-actions-v<version>.md`      | **Package modules**              |
| Form Blocks          | `form-blocks/solution/src/Other/Solution.xml`                                                                            | `docs/releases/form-blocks-v<version>.md`          | **Package modules**              |
| Page Templates       | `page-templates/solution/src/Other/Solution.xml`                                                                         | `docs/releases/page-templates-v<version>.md`       | **Package modules**              |
| Form Controls        | `form-controls/solution/src/Other/Solution.xml` and the control manifests                                                | `docs/releases/form-controls-v<version>.md`        | **Package modules**              |

A version below 1.0.0 is published as a pre-release. Custom Page Controls stays the latest release, because the guides link to it.

Before you release a module, import the new version over the last released one in a development environment. Check that existing forms, buttons and pages still work.

## Change a page template

A template is an exported page, so change it in Power Apps Studio and not in the file.

1. Import the unmanaged solution in a development environment, change the page, publish it and export the solution.
2. Replace the `.msapp` in `page-templates/solution/src/CanvasApps`.
3. Update the texts of the template in `page-templates` and run `npm run write:skill`. A test checks that they match the page.
4. Is the list in `References/NamedValues.json` of the `.msapp` not empty? It has the names of the pages in your environment. Replace the list with `[]`.
5. Does `Properties.json` in the `.msapp` contain the address of your environment? Replace it with `contoso.crm.dynamics.com`. A test checks this.

A template that uses a control also needs a line in `MissingDependencies` of the solution.
