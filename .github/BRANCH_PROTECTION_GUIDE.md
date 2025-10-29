# Branch Protection Configuration Guide

This guide outlines the recommended branch protection rules for the Synapse repository.

## Recommended Settings for `main` Branch

### 1. Require Pull Request Reviews
- **Setting**: Require pull request reviews before merging
- **Configuration**:
  - Required approvals: 1
  - Dismiss stale pull request approvals when new commits are pushed: ✅
  - Require review from Code Owners: ✅ (if CODEOWNERS file exists)

### 2. Require Status Checks
- **Setting**: Require status checks to pass before merging
- **Required checks**:
  - `Test & Lint` (from CI workflow)
  - `Build Check` (from CI workflow)
- **Configuration**:
  - Require branches to be up to date before merging: ✅

### 3. Require Linear History
- **Setting**: Require linear history
- **Purpose**: Keeps git history clean and easy to follow

### 4. Additional Rules
- **Do not allow bypassing the above settings**: ✅
- **Restrict who can push to matching branches**: Configure based on team structure
- **Allow force pushes**: ❌
- **Allow deletions**: ❌

## How to Configure

1. Navigate to repository **Settings** → **Branches**
2. Click **Add rule** or edit existing rule
3. Enter `main` in **Branch name pattern**
4. Enable the settings listed above
5. Click **Create** or **Save changes**

## Development Workflow

With these protections in place:

1. **Create feature branch**: `git checkout -b feat/your-feature`
2. **Make changes and commit**: `git commit -m "feat: description"`
3. **Push branch**: `git push origin feat/your-feature`
4. **Create Pull Request** on GitHub
5. **Wait for CI checks** to pass (Test & Lint, Build Check)
6. **Request review** from team member
7. **Merge** after approval and passing checks

## CI/CD Optimization for GitHub Free Tier

### Current Setup
- **Tier**: GitHub Free (2,000 minutes/month for private repos)
- **Average CI run**: ~5-7 minutes per run
- **Estimated capacity**: ~285-400 runs/month

### Optimizations Implemented
1. **Aggressive caching**: node_modules cached (279MB)
2. **Path ignoring**: Skips CI for docs/markdown changes
3. **Concurrency control**: Cancels outdated runs
4. **Job timeouts**: Prevents hanging jobs (max 10 minutes)
5. **Selective coverage**: Only on main branch
6. **Fast failure**: Lint runs before tests

### Monitoring Usage
Check Actions usage at: **Settings** → **Billing and plans** → **Plans and usage**

## Troubleshooting

### CI Failing on Tests
- Check the test logs in the Actions tab
- Run `npm run test:ci` locally to reproduce
- Ensure all tests pass with `npm test`

### Cache Issues
- Old cache can cause issues
- Delete cache: **Actions** → **Caches** → Delete stale caches

### Timeout Issues
- Individual step timeouts set to prevent hanging
- If legitimate tests take longer, update timeout in `.github/workflows/ci.yml`

## Best Practices

1. **Keep PRs small**: Easier to review, faster CI runs
2. **Run tests locally first**: `npm test` before pushing
3. **Use conventional commits**: Makes history readable
4. **Update tests with code**: Maintain test coverage
5. **Monitor CI minutes**: Keep track of monthly usage
