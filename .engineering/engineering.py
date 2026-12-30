#!/usr/bin/env python3
"""Bootstrap and verify a single project against the PowerThomas engineering policy."""
import argparse
import datetime
import hashlib
import os
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

VERSION = "1.4.0"
REPO = "PowerThomas/engineering-standards"
PROFILES = ("typescript", "pcf", "powershell")
NODE_FILES = ("node-tools/package.json", "node-tools/package-lock.json")
NODE_DIGESTS = {'node-tools/package.json': '527b9fcd7a0d3e77fa2919471c8b9441880fa0063bb3ba971e9ca0227fef101c', 'node-tools/package-lock.json': 'e60649fd1c2342dd61d7ccda5f543a335465028b313d63575ee937c6f08a54b5'}
EXCEPTIONS_FILE = "exceptions.json"
EXCEPTIONS_DIGEST = "9d5f97854170bb9572d92f3f96d26e3e62d05dd3ca0d69eadeff571b2dd0e9ae"
EXCEPTION_FIELDS = {"id", "repository", "profile", "rule", "path", "rationale", "risk", "compensating_check", "approver", "approved", "expires"}
# Only rules listed here can ever be excepted; everything else stays mandatory for every project.
EXCEPTABLE_RULES = ("no-restricted-syntax", "no-restricted-properties", "npm-audit")
AUDIT_LEVELS = ("moderate", "high", "critical")
MAX_EXCEPTION_DAYS = 366
IGNORE = ["node_modules", ".git", "out", "dist", "build", "coverage", "generated", "obj", "bin", ".astro", ".engineering"]
ESLINT = """import { resolve } from 'node:path';
import js from '@eslint/js';
import { fixupConfigRules } from '@eslint/compat';
import ts from 'typescript-eslint';
import security from 'eslint-plugin-security';

export default [
  { ignores: ['**/node_modules/**', '**/out/**', '**/dist/**', '**/build/**', '**/coverage/**', '**/generated/**', '**/obj/**', '**/bin/**', '**/.astro/**', '**/.engineering/**'] },
  js.configs.recommended,
  ...ts.configs.strict,
  // Rules that need type information: deprecated code, forgotten promises and unsafe values.
  ...ts.configs.strictTypeChecked.map((config) => ({ ...config, files: ['**/*.{ts,tsx}'] })),
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: resolve(import.meta.dirname, '../..') } },
    rules: {
      // The test runner of Node waits for its own tests. Every other promise needs an answer.
      '@typescript-eslint/no-floating-promises': ['error', { allowForKnownSafeCalls: [{ from: 'package', name: ['describe', 'it', 'suite', 'test'], package: 'node:test' }] }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }]
    }
  },
  ...fixupConfigRules(security.configs.recommended),
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      globals: { AbortSignal: 'readonly', Buffer: 'readonly', URL: 'readonly', clearTimeout: 'readonly', console: 'readonly', fetch: 'readonly', process: 'readonly', setTimeout: 'readonly' }
    }
  },
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx}'],
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 4],
      'no-restricted-syntax': ['error', { selector: "Identifier[name='Xrm']", message: 'Use the PCF context instead of the global Client API.' }],
      'no-restricted-properties': ['error', { object: 'window', property: 'parent' }, { object: 'window', property: 'top' }],
      'no-eval': 'error',
      'no-implied-eval': 'error'
    }
  }
];
"""
PRETTIER = '{"printWidth":100,"tabWidth":2,"semi":true,"singleQuote":true,"trailingComma":"all"}\n'
GITLEAKS = """[extend]
useDefault = true

[[allowlists]]
description = "Generated and dependency directories"
paths = ['(?:^|/)(?:node_modules|coverage|out|dist|build|obj|bin)/']
"""
PRETTIER_IGNORE = "\n".join(f"**/{name}/**" for name in IGNORE) + "\npackage-lock.json\n"
PS = r"""$ErrorActionPreference = 'Stop'
Import-Module PSScriptAnalyzer -RequiredVersion 1.25.0 -ErrorAction Stop
Import-Module Pester -RequiredVersion 5.9.2 -ErrorAction Stop
$files = @(Get-ChildItem -Path . -Recurse -File -Include '*.ps1','*.psm1','*.psd1' | Where-Object { $_.FullName -notmatch '[\\/](\.git|\.engineering|out|build|dist|coverage|node_modules)[\\/]' })
if ($files.Count -eq 0) { throw 'No PowerShell source files' }
$findings = @($files | ForEach-Object { Invoke-ScriptAnalyzer -Path $_.FullName -EnableExit:$false -Severity Error,Warning })
$findings | Format-Table -AutoSize
if ($findings.Count -ne 0) { throw 'PSScriptAnalyzer findings' }
$config = New-PesterConfiguration
$config.Run.Path = '.'
$config.Run.PassThru = $true
$config.Output.Verbosity = 'Detailed'
$result = Invoke-Pester -Configuration $config
if ($result.TotalCount -eq 0 -or $result.FailedCount -ne 0 -or $result.Result -ne 'Passed') { throw 'Pester tests missing or failed' }
"""
BLOCK = """<!-- engineering-standards:begin -->
## Engineering standards

Use the versioned profile in `.engineering/policy.json`. Run `python .engineering/engineering.py verify` before proposing a change or release. For TypeScript and PCF, format only with `python .engineering/engineering.py format`; running Prettier over the whole repository also rewrites managed files. Do not edit the generated files, weaken analyzers, mute warnings, skip tests, add inline suppressions or fake passing output. Prefer simple supported APIs, minimal dependencies, small cohesive functions and meaningful failure-case tests. Review new dependencies and resource usage. Fix findings; centrally approved exceptions require a separate policy change. A successful check is not a substitute for review or host testing.
<!-- engineering-standards:end -->
"""

def die(message):
    raise SystemExit(message)

def run(args, cwd):
    exe = shutil.which(args[0])
    if not exe:
        die(f"Required tool missing: {args[0]}")
    if args[0] == "gitleaks":
        actual = subprocess.check_output([exe, "version"], text=True).strip()
        if actual != "8.30.1":
            die("Gitleaks 8.30.1 required; found " + actual)
    print("+", " ".join(args), flush=True)
    subprocess.run([exe, *args[1:]], cwd=cwd, check=True)

def read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        die(f"Cannot read {path.name}: {error}")

def source_files(root):
    for folder, dirs, names in os.walk(root, followlinks=False):
        dirs[:] = [name for name in dirs if name not in IGNORE and not (Path(folder) / name).is_symlink()]
        for name in names:
            path = Path(folder) / name
            if not path.is_symlink():
                yield path

def detect(root):
    npm = (root / "package.json").is_file()
    pcf = any(p.name == "ControlManifest.Input.xml" for p in source_files(root))
    ps = any(p.suffix.lower() in {".ps1", ".psm1", ".psd1"} for p in source_files(root))
    if (npm or pcf) and ps:
        die("Mixed project: onboard one project directory at a time; no silent profile selection.")
    if pcf and npm:
        return "pcf"
    if npm and (root / "tsconfig.json").is_file():
        return "typescript"
    if ps:
        return "powershell"
    die("No supported existing project found. Scaffold PCF/TypeScript or PowerShell first.")

def repository(root):
    """The owner/name identity; CI supplies it, locally it comes from the origin remote."""
    name = os.environ.get("GITHUB_REPOSITORY")
    if name:
        return name
    result = subprocess.run(["git", "-C", str(root), "remote", "get-url", "origin"], capture_output=True, text=True, check=False)
    match = re.search(r"github\.com[:/]([\w.-]+/[\w.-]+?)(?:\.git)?/?$", result.stdout.strip())
    return match.group(1) if match else ""

def check_exception(entry, today):
    if set(entry) != EXCEPTION_FIELDS or not all(isinstance(v, str) and v.strip() for v in entry.values()):
        die(f"Incomplete exception: {entry.get('id', 'unknown')}")
    if entry["profile"] not in ("typescript", "pcf") or entry["rule"] not in EXCEPTABLE_RULES:
        die(f"Exception {entry['id']} targets a rule or profile that cannot be excepted")
    if entry["rule"] == "npm-audit":
        if not re.fullmatch(r"GHSA(?:-[a-z0-9]{4}){3}", entry["path"]):
            die(f"Exception {entry['id']} must name exactly one advisory (GHSA)")
    elif not re.fullmatch(r"(?:[\w-]+/)*[\w-]+\.tsx?", entry["path"]):
        die(f"Exception {entry['id']} must name exactly one TypeScript file")
    approved = datetime.date.fromisoformat(entry["approved"])
    expires = datetime.date.fromisoformat(entry["expires"])
    if not approved <= expires <= approved + datetime.timedelta(days=MAX_EXCEPTION_DAYS):
        die(f"Exception {entry['id']} has an invalid approval period")
    if today > expires:
        die(f"Exception {entry['id']} expired on {expires}; review it centrally")

def load_exceptions(path, repo, profile, today=None):
    text = path.read_text(encoding="utf-8")
    if hashlib.sha256(text.encode()).hexdigest() != EXCEPTIONS_DIGEST:
        die("Exception registry does not match this policy version")
    entries = [e for e in json.loads(text)["exceptions"] if e.get("repository", "").lower() == repo.lower() and e.get("profile") == profile]
    for entry in entries:
        check_exception(entry, today or datetime.date.today())
    return entries

def eslint_config(profile, exceptions):
    cfg = ESLINT
    if profile != "pcf":
        cfg = re.sub(r"      'no-restricted-(?:syntax|properties)': .*\n", "", cfg)
    blocks = "".join(f",\n  // {e['id']}, expires {e['expires']}\n  {{ files: ['{e['path']}'], rules: {{ '{e['rule']}': 'off' }} }}" for e in exceptions if e["rule"] != "npm-audit")
    return cfg.removesuffix("\n];\n") + blocks + "\n];\n"

def policy(profile):
    return {"version": VERSION, "profile": profile, "pcf_bundle_max_bytes": 1048576 if profile == "pcf" else None}

def expected_files(profile, exceptions=()):
    files = {"policy.json": json.dumps(policy(profile), indent=2) + "\n", "gitleaks.toml": GITLEAKS, ".gitleaksignore": "", ".gitignore": "node-tools/node_modules/\n__pycache__/\n"}
    if profile in ("typescript", "pcf"):
        files.update({"node-tools/eslint.config.mjs": eslint_config(profile, exceptions), "prettier.json": PRETTIER, "prettier.ignore": PRETTIER_IGNORE})
    else:
        files["verify-powershell.ps1"] = PS
    return files

def caller(ref, profile):
    # ref and profile have already been validated; no untrusted expression interpolation.
    return f"""name: Engineering
on:
  pull_request:
  push:
    branches: [main, master]
    tags: ['v*']
  schedule:
    - cron: '0 7 * * 1'
  workflow_dispatch:
permissions:
  contents: read
jobs:
  quality:
    uses: {REPO}/.github/workflows/quality.yml@{ref}
    with:
      profile: {profile}
"""

def upgraded_files(root, files, ref):
    """Moves the agent block and every other caller of the central workflow to the new release."""
    agent = root / "AGENTS.md"
    pattern = r"<!-- engineering-standards:begin -->.*?<!-- engineering-standards:end -->\n?"
    if agent.exists():
        files[agent] = re.sub(pattern, lambda _: BLOCK, files.get(agent, agent.read_text(encoding="utf-8")), flags=re.S)
    pinned = re.escape(REPO) + r"(/\.github/workflows/quality\.yml@)[a-f0-9]{40}"
    for path in sorted((root / ".github/workflows").glob("*.yml")):
        text = path.read_text(encoding="utf-8")
        if path not in files and re.search(pinned, text):
            files[path] = re.sub(pinned, lambda m: REPO + m.group(1) + ref, text)

def init(root, profile, ref, install, upgrade=False):
    if not re.fullmatch(r"[a-f0-9]{40}", ref):
        die("--ref must be the full reviewed standards commit SHA")
    if detect(root) != profile:
        die("Selected profile does not match detected project.")
    managed = root / ".engineering"
    registry = Path(__file__).parent / EXCEPTIONS_FILE
    exceptions = load_exceptions(registry, repository(root), profile)
    files = {managed / name: content for name, content in expected_files(profile, exceptions).items()}
    files[managed / EXCEPTIONS_FILE] = registry.read_text(encoding="utf-8")
    if profile in ("typescript", "pcf"):
        for name in NODE_FILES:
            path = Path(__file__).parent / name
            text = path.read_text(encoding="utf-8")
            if hashlib.sha256(text.encode()).hexdigest() != NODE_DIGESTS[name]:
                die(f"Toolchain hash mismatch: {name}")
            files[managed / name] = text
    files[managed / "engineering.py"] = Path(__file__).read_text(encoding="utf-8")
    files[root / ".github/workflows/engineering.yml"] = caller(ref, profile)
    agent = root / "AGENTS.md"
    old = agent.read_text(encoding="utf-8") if agent.exists() else ""
    if upgrade and not (managed / "policy.json").is_file():
        die("Nothing to upgrade; run init without --upgrade first.")
    if "<!-- engineering-standards:begin -->" in old:
        if not upgrade and BLOCK.strip() not in old:
            die("Existing agent standards block differs; review before changing.")
    else:
        files[agent] = old.rstrip() + ("\n\n" if old else "") + BLOCK
    if upgrade:
        upgraded_files(root, files, ref)
    # Preflight all managed destinations before writing any file.
    for path, content in files.items():
        if not path.resolve().is_relative_to(root) or any(p.is_symlink() for p in [path, *path.parents] if p != root.parent):
            die(f"Unsafe destination: {path}")
        if not upgrade and path.exists() and path != agent and path.read_text(encoding="utf-8") != content:
            die(f"Refusing to overwrite {path.relative_to(root)}; review the migration first.")
    for path, content in files.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
    if install and profile in ("typescript", "pcf"):
        run(["npm", "ci", "--ignore-scripts"], managed / "node-tools")
    print(f"Initialized {profile}, policy {VERSION}. Check .engineering/policy.json and AGENTS.md.")
    if profile in ("typescript", "pcf"):
        print("Lint tools are isolated in .engineering/node-tools; project dependencies are unchanged.")
        print("Provide meaningful npm test:ci and build scripts, TypeScript, and a lockfile.")
    else:
        print("Install PSScriptAnalyzer 1.25.0, Pester 5.9.2; provide a project-specific dependency audit.")
    print("Run python .engineering/engineering.py verify")

def prettier(root, mode):
    """Checks or formats project files only; managed and generated files are never touched."""
    suffixes = {".js", ".ts", ".tsx", ".jsx", ".mjs", ".cjs", ".css", ".html", ".json"}
    paths = sorted("./" + p.relative_to(root).as_posix() for p in source_files(root) if p.suffix.lower() in suffixes and p.name != "package-lock.json")
    if not paths:
        die("No files to format-check")
    for offset in range(0, len(paths), 100):
        run(["node", ".engineering/node-tools/node_modules/prettier/bin/prettier.cjs", "--config", ".engineering/prettier.json", "--ignore-path", ".engineering/prettier.ignore", mode, *paths[offset:offset+100]], root)

def format_project(root):
    if read_json(root / ".engineering/policy.json").get("profile") not in ("typescript", "pcf"):
        die("The format command supports TypeScript and PCF projects")
    prettier(root, "--write")

def audit_packages(root, approved=()):
    """Fails on every known vulnerability from moderate up, except an advisory with an approved exception."""
    exe = shutil.which("npm")
    if not exe:
        die("Required tool missing: npm")
    print("+ npm audit --json", flush=True)
    result = subprocess.run([exe, "audit", "--json"], cwd=root, capture_output=True, text=True, check=False)
    try:
        packages = json.loads(result.stdout)["vulnerabilities"].values()
    except (ValueError, KeyError, TypeError):
        die("npm audit gave no result: " + (result.stderr.strip() or result.stdout.strip())[:500])
    advisories = [via for package in packages for via in package["via"] if isinstance(via, dict) and via["severity"] in AUDIT_LEVELS]
    found = {via["url"].rsplit("/", 1)[-1]: f"{via['severity']}, {via['name']}: {via['title']}" for via in advisories}
    for advisory, text in sorted(found.items()):
        print(f"{'Approved' if advisory in approved else 'Vulnerable'}: {advisory}, {text}")
    if set(found) - set(approved):
        die("Known vulnerabilities found. Update the package, or request an exception with an end date.")

def verify(root, required_profile=None):
    managed = root / ".engineering"
    cfg = read_json(managed / "policy.json")
    profile = cfg.get("profile")
    if profile not in PROFILES or (required_profile and required_profile != profile):
        die("Unknown or unexpected profile")
    if detect(root) != profile:
        die("Project no longer matches profile")
    exceptions = load_exceptions(managed / EXCEPTIONS_FILE, repository(root), profile)
    for entry in exceptions:
        print(f"Approved exception {entry['id']}: {entry['rule']} in {entry['path']} until {entry['expires']}")
    for name, expected in expected_files(profile, exceptions).items():
        if (managed / name).read_text(encoding="utf-8") != expected:
            die(f"Managed policy file changed: {name}")
    if profile in ("typescript", "pcf"):
        for name in NODE_FILES:
            text = (managed / name).read_text(encoding="utf-8")
            if hashlib.sha256(text.encode()).hexdigest() != NODE_DIGESTS[name]:
                die(f"Managed toolchain changed: {name}")
    for path in source_files(root):
        if path.suffix.lower() not in {".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".ps1", ".psm1", ".psd1"}:
            continue
        if re.search(r"eslint-disable|prettier-ignore|@ts-(?:ignore|nocheck)|SuppressMessage\s*\(", path.read_text(encoding="utf-8", errors="replace"), re.I):
            die(f"Unapproved suppression in {path.relative_to(root)}")
    if profile in ("typescript", "pcf"):
        manifest = read_json(root / "package.json")
        for script in ("test:ci", "build"):
            if not manifest.get("scripts", {}).get(script):
                die(f"Missing required npm script: {script}")
        if not (root / "package-lock.json").is_file():
            die("Missing npm lockfile")
        run(["npm", "ci", "--ignore-scripts"], managed / "node-tools")
        audit_packages(managed / "node-tools")
        run(["npm", "ci"], root)
        run(["node", ".engineering/node-tools/node_modules/eslint/bin/eslint.js", "--config", ".engineering/node-tools/eslint.config.mjs", "--max-warnings", "0", "--no-inline-config", "."], root)
        prettier(root, "--check")
        run(["node", "node_modules/typescript/bin/tsc", "--noEmit"], root)
        audit_packages(root, [e["path"] for e in exceptions if e["rule"] == "npm-audit"])
        run(["npm", "run", "test:ci"], root)
        run(["npm", "run", "build", *(["--", "--buildMode", "production"] if profile == "pcf" else [])], root)
        if profile == "pcf":
            bundles = list((root / "out" / "controls").rglob("bundle.js"))
            if not bundles:
                die("PCF production bundle missing")
            for bundle in bundles:
                size = bundle.stat().st_size
                print(f"{bundle.relative_to(root)}: {size} bytes")
                if size > policy(profile)["pcf_bundle_max_bytes"]:
                    die("PCF bundle exceeds the 1 MiB budget")
    else:
        run(["pwsh", "-NoProfile", "-File", ".engineering/verify-powershell.ps1"], root)
        audit = root / "engineering-dependency-audit.ps1"
        if not audit.is_file():
            die("Missing PowerShell project-specific dependency audit; no silent skip")
        run(["pwsh", "-NoProfile", "-File", str(audit)], root)
    # Same secret scanner locally and in CI. The runner must provide the pinned version.
    run(["gitleaks", "dir", "--config", ".engineering/gitleaks.toml", "--gitleaks-ignore-path", ".engineering/.gitleaksignore", "--ignore-gitleaks-allow", "--redact", "--exit-code", "1", "."], root)
    run(["gitleaks", "git", "--config", ".engineering/gitleaks.toml", "--gitleaks-ignore-path", ".engineering/.gitleaksignore", "--ignore-gitleaks-allow", "--redact", "--exit-code", "1", "."], root)
    print("Engineering checks passed. Review architecture, security and host behavior separately.")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    start = sub.add_parser("init")
    start.add_argument("--project", type=Path, default=Path.cwd())
    start.add_argument("--profile", choices=PROFILES)
    start.add_argument("--ref", help="Reviewed standards commit (defaults to the clean standards checkout's HEAD)")
    start.add_argument("--install", action="store_true")
    start.add_argument("--upgrade", action="store_true", help="Replace the managed files of an earlier release")
    style = sub.add_parser("format")
    style.add_argument("--project", type=Path, default=Path.cwd())
    check = sub.add_parser("verify")
    check.add_argument("--project", type=Path, default=Path.cwd())
    check.add_argument("--required-profile", choices=PROFILES)
    args = parser.parse_args()
    root = args.project.resolve(strict=True)
    if args.action == "init":
        ref = args.ref
        if not ref:
            standards = Path(__file__).parent
            paths = ["engineering.py", EXCEPTIONS_FILE, *NODE_FILES, ".github/workflows/quality.yml"]
            status = subprocess.check_output(["git", "-C", str(standards), "status", "--porcelain", "--", *paths], text=True)
            if status.strip():
                die("Standards checkout has uncommitted policy files; use a reviewed clean commit.")
            ref = subprocess.check_output(["git", "-C", str(standards), "rev-parse", "HEAD"], text=True).strip()
        init(root, args.profile or detect(root), ref, args.install, args.upgrade)
    elif args.action == "format":
        format_project(root)
    else:
        verify(root, args.required_profile)

if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as e:
        sys.exit(e.returncode)
    except (OSError, ValueError) as e:
        die(str(e))
