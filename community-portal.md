# CNW 2203 — Cloud Computing Project Examination (September – December 2026)
## Model answers — rewritten against the actual project source at `Desktop/portal-clean`

**Redaction note:** the GitHub email, GitHub password/token, and any AWS access keys were
redacted as `[REDACTED]`. No credentials are included below.

**Corrections to the earlier draft (based on the actual source):**
- The application is a **React 18 + Vite** frontend (static site published to an S3 website
  bucket) plus a **FastAPI backend** (Mangum adapter) running on **AWS Lambda** behind an
  **API Gateway HTTP API (v2)**.
- The deployment branch is **`main`** (not `design`).
- Terraform state is stored in a **remote S3 backend** (bucket/key/region supplied via
  `-backend-config`), created by the one-time bootstrap stack in `terraform/bootstrap/`.
- Build/version identifier = the **commit SHA** (`github.sha`), injected as `build_id` into
  Terraform/Lambda and as `VITE_BUILD_ID` into the frontend; shown in the footer and via
  `GET /api/version`.

---

## Item One — PROJECT REQUIREMENTS AND CLOUD ARCHITECTURE (10 marks)

### (a) Five functional or non-functional requirements

1. **Functional — publish information, announcements and resources, and collect member feedback.**
   The portal shows announcements (with category filtering), searchable resources, and a
   feedback form that submits to the API.
2. **Functional — usable navigation and responsive presentation.**
   The React app has a header with a nav (`Announcements`, `Resources`, `Feedback`) and
   sections; Vite/React setup plus CSS provides responsive behaviour.
3. **Non-functional — availability and reachability.**
   The frontend is served from the S3 static-website endpoint; the API is exposed through
   the API Gateway HTTP API endpoint.
4. **Security — no permanent AWS keys; least-privilege roles.**
   GitHub Actions assume an IAM role via OIDC; the deploy role's policy is limited to
   `community-portal-*` resources; Terraform state is stored in an encrypted, access-blocked
   S3 bucket.
5. **Non-functional — maintainability and consistent updates.**
   All source, Terraform, and workflow files live in the GitHub repository; every merge to
   `main` triggers CI and an automated deployment with build/version identifiers.

### (b) Cloud architecture diagram

```
+----------------+   push / merge to main   +---------------------+
|                | -------------------------> | GitHub repository   |
|  Developer     |                          | (portal-clean)       |
|                |                          +----------+----------+
+----------------+                                     |
                                                 | GitHub Actions
                                                 |  ci.yml (reusable: pytest,
                                                 |         vitest, build,
                                                 |         terraform fmt/validate)
                                                 |  deploy.yml (push to main)
                                                 |   1. CI must pass
                                                 |   2. assume AWS role via OIDC
                                                 |   3. terraform init/plan/apply
                                                 |   4. build React app
                                                 |   5. aws s3 sync -> website
                                                 v
+----------------+   terraform plan/apply    +---------------------+
| Terraform      | ---------------------> | AWS infrastructure  |
| (terraform/)   |                          | - S3 bucket "community-portal-web-*"
| - S3 backend   |                          |   (static website +  |
|   (state)      |                          |   public-read policy)|
| - web bucket   |                          | - Lambda (FastAPI/  |
| - Lambda       |                          |   Mangum, python3.12)|
| - API Gateway  |                          | - API Gateway HTTP  |
| - IAM role     |                          |   API (v2)         |
+----------------+                          +----------+----------+
        \                                          |
         \  website_url = http://...s3-website... |  api_url = https://...execute-api...
          \                                         |
           \                                        v
            \                              +---------------------+
             \                              | React app (Vite      |
              \                             | build, deployed to  |
               \                            | S3 website bucket)  |
                \                            +---------------------+
                 \                              |
                  \  /api/* proxied at build time (VITE_API_URL)
                   \                              v
                    \                     +---------------------+
                     \                     | FastAPI (Mangum)    |
                      \                    | Lambda (community-  |
                       \                   |  portal-api)        |
                        \                  +---------------------+
```

Key relationships: developer → GitHub repo; GitHub Actions run CI and, on merge to `main`,
deployment; OIDC lets the workflow assume the deploy IAM role (bootstrap, `terraform/bootstrap/`);
Terraform provisions and manages the infrastructure with remote state in S3; the React app
is built and synced to the S3 website bucket; the built frontend points at the API Gateway
URL (injected via `VITE_API_URL` at build time).

### (c) Justification of selected AWS services and development tools

- **Amazon S3 (static website hosting)** — chosen because the frontend is a static React
  build; S3 website hosting gives a simple URL and low cost, and the bucket policy grants
  public read only for `s3:GetObject` (required for website hosting; see
  `data.aws_iam_policy_document.web_public_read` / `aws_s3_bucket_policy.web`).
- **AWS Lambda + API Gateway HTTP API (v2)** — chosen because the FastAPI backend is a
  container image/package (`scripts/build_lambda.sh` → `lambda.zip`) and needs no server;
  the HTTP API provides an invoke URL with CORS allowed to the website origin.
- **Terraform** — chosen because all infrastructure (including the bootstrap state bucket,
  OIDC provider lookup, deploy role, web bucket, Lambda, API Gateway) is defined in code
  (`terraform/` and `terraform/bootstrap/`), satisfying the IaC requirement.
- **GitHub Actions** — chosen because the project must use GitHub and GitHub Actions; CI
  (pytest, vitest, build, terraform fmt/validate) gates deployment, and deployment runs on
  merge to `main`.
- **React 18 + Vite** — chosen for the frontend: component-based, fast dev server with a
  `/api` proxy in local development, and Vitest + Testing Library for tests.
- **FastAPI + Mangum + Pydantic** — chosen for the backend: minimal API, automatic Lambda
  adapter, validation of request bodies.

---

## Item Two — WEB APPLICATION DEVELOPMENT (15 marks)

### (a) Functional web application with a homepage

The homepage (`frontend/src/App.jsx`) clearly communicates the purpose:

> "News, notices and resources for our members, in one place."

It also links to the sections via the nav and the "See what's new" button.

### (b) At least three functional sections or features

1. **Announcements** (`GET /api/announcements`) — list of announcements with title, date,
   body, and category; category filter chips (`All`, `Events`, `Membership`, `Notices`).
2. **Resources** (`GET /api/resources`) — list of resources (title, type, description) with a
   search box that filters by title/description.
3. **Feedback form** (`POST /api/feedback`) — name/email/message with client-side validation
   (`validateFeedback`) and submission to the API.
4. **Build/version display** — footer shows the frontend build ID and the API build ID.

(Any three satisfy the requirement; all four are implemented.)

### (c) Appropriate programming language, usable navigation, responsive presentation, basic interactivity

- **Language:** JavaScript (React 18 with JSX) for the frontend; Python (FastAPI) for the
  backend.
- **Navigation:** header with `<nav aria-label="Main">` linking to `#announcements`,
  `#resources`, `#feedback`; sections use `aria-labelledby`.
- **Responsive presentation:** Vite + CSS (`frontend/src/styles.css`) with a viewport meta
  tag and responsive styles.
- **Basic interactivity:** category filter chips, resource search input, and client-side
  feedback form validation (error messages under each field).

### (d) Application version / build identifier

- Frontend: `VITE_BUILD_ID` (set to the commit SHA by the deploy workflow) → `BUILD_ID` in
  `frontend/src/lib.js`, shown in the footer via `data-testid="web-build"`.
- Backend: `BUILD_ID` environment variable (set from Terraform variable `build_id`, which
  the deploy workflow sets to `github.sha`) → reported by `GET /api/version`.
- Evidence: the deployed site's footer shows the merged commit SHA, and
  `GET <api_url>/api/version` returns the same build ID; the deploy workflow's smoke test
  asserts the live API reports the merged commit SHA.

---

## Item Three — INFRASTRUCTURE AS CODE USING TERRAFORM (20 marks)

### (a) Use Terraform to define and manage the AWS infrastructure required to host the application

Terraform (in `terraform/`) defines:

- `data "aws_caller_identity" "current"` — current account ID (used for resource names).
- Frontend: `aws_s3_bucket` `web` (name `${var.project_name}-web-${data.aws_caller_identity.current.account_id}`), 
  `aws_s3_bucket_website_configuration` `web` (index document `index.html`, error document
  `index.html`), `aws_s3_bucket_public_access_block` `web`, 
  `data.aws_iam_policy_document.web_public_read` + `aws_s3_bucket_policy.web`
  (public-read `s3:GetObject` policy required for S3 website hosting).
- Backend: `aws_lambda_function` `api` (runtime `python3.12`, handler `app.main.handler`,
  zip from `var.lambda_zip_path`, environment `BUILD_ID = var.build_id`), 
  `aws_iam_role` + `AWSLambdaBasicExecutionRole` attachment, 
  `aws_cloudwatch_log_group` (14-day retention).
- API: `aws_apigatewayv2_api` (HTTP protocol, CORS allowing the website origin), 
  `aws_apigatewayv2_integration` (Lambda proxy, payload format 2.0), route/stage (`$default`),
  and `aws_lambda_permission.apigw` (invoke permission).

The bootstrap stack (`terraform/bootstrap/`) defines the state bucket, the GitHub OIDC
provider lookup, and the deploy IAM role (see (d)/(f)).

### (b) Configure the Terraform AWS provider, region, variables and relevant resource settings

`terraform/providers.tf`:

```hcl
terraform {
  required_version = ">= 1.10.0"
  required_providers {
    aws = { source = "hashicorp/aws", version = ">= 5.81, < 6.0" }
  }
  backend "s3" { use_lockfile = true, encrypt = true }
}
provider "aws" {
  region = var.aws_region
  default_tags { tags = { Project = var.project_name, Environment = var.environment,
                           ManagedBy = "terraform", Repository = "community-portal-aws" } }
}
```

`terraform/variables.tf`: `aws_region` (default `eu-west-1`), `project_name` (default
`community-portal`), `environment` (default `prod`), `build_id` (default `local-dev`),
`lambda_zip_path` (default `../backend/lambda.zip`).

### (c) Define the required Amazon S3 bucket and appropriate website hosting configuration using Terraform

```hcl
resource "aws_s3_bucket" "web" { bucket = local.web_bucket_name ... }
resource "aws_s3_bucket_website_configuration" "web" {
  bucket = aws_s3_bucket.web.id
  index_document { suffix = "index.html" }
  error_document  { key = "index.html" }
}
```

This produces the public website URL output (`website_url`) under the regional S3
website endpoint (e.g., `http://community-portal-web-029207717539.s3-website-eu-west-1.amazonaws.com/`).

### (d) Implement suitable Terraform outputs and resource tags where supported

Outputs (`terraform/outputs.tf`):

```hcl
output "website_url"    { value = "http://${aws_s3_bucket_website_configuration.web.website_endpoint}" }
output "website_bucket" { value = aws_s3_bucket.web.bucket }
output "api_url"        { value = aws_apigatewayv2_api.api.api_endpoint }
output "lambda_function_name" { value = aws_lambda_function.api.function_name }
```

Tags: `default_tags` in the provider block (Project, Environment, ManagedBy, Repository)
applied to all resources.

### (e) Demonstrate the use of Terraform formatting, initialisation, validation, planning and application commands; explain the purpose of each

Evidence to attach (commands as used in the workflows):

| Command | Purpose |
|---|---|
| `terraform fmt` / `terraform fmt -check -recursive` | Canonicalises/verifies `.tf` formatting (CI step "Format check"). |
| `terraform init -backend=false` | Installs the AWS provider plugin without configuring the remote state (used in CI validation). |
| `terraform init -input=false -backend-config="bucket=..." -backend-config="key=community-portal/terraform.tfstate" -backend-config="region=..."` | Configures the remote S3 state backend (used in deploy). |
| `terraform validate` | Validates configuration syntax/consistency without AWS calls. |
| `terraform plan -input=false -var="build_id=<sha>" -out=tfplan` | Shows the planned changes and saves a plan file; `build_id` is the version identifier. |
| `terraform apply -input=false -auto-approve tfplan` | Applies the saved plan. |
| `terraform output -raw <name>` | Reads the outputs (api_url, bucket, site). |

### (f) Explain Terraform state management, including why state files must be protected and excluded from public source-code repositories

- The remote state backend (S3, `use_lockfile = true`, `encrypt = true`) stores the state in
  a dedicated bucket (`community-portal-tfstate-<account>` created by the bootstrap stack,
  with versioning and SSE `AES256`, and all public access blocked).
- State must be protected because it contains resource IDs and is the source of truth for
  `plan`/`apply`; it must not be committed to Git.
- `.gitignore` excludes `*.tfstate`, `*.tfstate.*`, `.terraform/` (see `.gitignore`),
  so state never enters the public repository.

---

## Item Four — CI/CD PIPELINE USING GITHUB ACTIONS (20 marks)

### (a) Configure GitHub Actions to automate application verification and deployment

Two workflow files:

- `.github/workflows/ci.yml` — **reusable** (`workflow_call`), also triggered directly on
  `pull_request` and `push` (branches-ignore: `main`). It contains three jobs:
  `backend-tests` (pytest), `frontend-tests` (npm ci, npm test, npm run build), and
  `terraform-validate` (setup-terraform@v3 with terraform 1.10.5, package Lambda via
  `scripts/build_lambda.sh`, `terraform fmt -check -recursive`, `terraform init -backend=false`
  + `terraform validate` for both `terraform/` and `terraform/bootstrap/`).
- `.github/workflows/deploy.yml` — triggered on `push` to `main`; calls the CI workflow
  (`ci` job uses `uses: ./.github/workflows/ci.yml`), then a `deploy` job that `needs: ci`.

### (b) Continuous Integration workflow: checkout source, validate application and Terraform configuration, run appropriate tests

Steps (as in `ci.yml`): `actions/checkout@v4`; Python 3.12 setup (backend tests: `pip install -r backend/requirements-dev.txt`, `pytest -q`); Node 20 setup (frontend tests: `npm ci`, `npm test`, `npm run build`); Terraform setup (`hashicorp/setup-terraform@v3`, `terraform_version: 1.10.5`), Lambda packaging (`./scripts/build_lambda.sh`), `terraform fmt -check -recursive`, and `terraform init -backend=false` + `terraform validate` in `terraform/` and in `terraform/bootstrap/`.

### (c) Automated deployment to AWS when changes are merged into the designated deployment branch

`deploy.yml` runs on push to `main`. The `deploy` job: checks out; sets up Python/Node;
sets up Terraform (1.10.5, wrapper false); (temporary debug step printing OIDC claims
`sub`/`aud`/`iss` only); configures AWS credentials via OIDC; packages the Lambda;
`terraform init` with backend config (`bucket`, `key=community-portal/terraform.tfstate`,
`region` from repository variables); `terraform plan -var="build_id=${{ github.sha }}" -out=tfplan`;
`terraform apply -auto-approve tfplan`; reads outputs (`api_url`, `website_bucket`,
`website_url`); builds the React app with `VITE_API_URL=<api_url>` and
`VITE_BUILD_ID=${{ github.sha }}`; publishes with `aws s3 sync frontend/dist <bucket> --delete`;
smoke-tests the live site and the live API's `/api/version` (asserting the build ID equals
the merged commit SHA).

### (d) Secure GitHub-to-AWS authentication using IAM and OIDC, without permanent AWS access keys

- Bootstrap (`terraform/bootstrap/main.tf`) creates an IAM role whose trust policy only
  allows `sts:AssumeRoleWithWebIdentity` for the GitHub OIDC provider
  (`https://token.actions.githubusercontent.com`) and restricts the `sub` claim to
  `repo:<owner>@<owner-id>/<repo>@<repo-id>:ref:refs/heads/main`.
- The deploy role's permissions are least-privilege (inline policy `deploy-permissions`):
  S3 on `community-portal-*`, Lambda on `community-portal-*` functions, API Gateway
  operations, logs for Lambda log groups, and IAM actions limited to the Lambda
  execution role.
- The workflow's deploy job has `permissions: id-token: write` and uses
  `aws-actions/configure-aws-credentials@v4` with `role-to-assume: ${{ vars.AWS_ROLE_ARN }}`
  and `aws-region: ${{ vars.AWS_REGION }}` (repository variables, not secrets).
- Evidence: bootstrap outputs (`state_bucket`, `deploy_role_arn`, `aws_region`), workflow
  logs showing OIDC token exchange, and AWS IAM/OIDC console showing the provider and role.

### (e) Demonstrate that a change committed to GitHub triggers the workflow and updates the deployed application

A commit merged into `main` triggers `deploy.yml`: CI (backend/frontend tests, terraform
validate) must pass; then Terraform applies with the new `build_id` (commit SHA), the
frontend is rebuilt with the new `VITE_BUILD_ID`, synced to the S3 website bucket, and the
live site shows the new build IDs (footer) and the live API reports the new build ID.

### (f) Provide evidence of workflow execution and explain how the pipeline handles a failed validation or test

Evidence: GitHub Actions run history (screenshots/logs) for `ci.yml` and `deploy.yml`.

Failure handling: every CI job must pass before the `deploy` job starts (`needs: ci`); if
any CI step fails (e.g., a pytest/vitest failure, `terraform fmt -check` failure, or
`terraform validate` failure), the workflow stops and **no deployment occurs** — resources
and the website remain unchanged.

---

## Item Five — TESTING AND VERIFICATION (20 marks)

### (a) Develop and execute tests that verify important application functionality

Backend tests (`backend/tests/test_api.py`, pytest + FastAPI TestClient): health endpoint;
version reports `build_id`; announcements sorted newest first; announcements filter by
category; resources search (`q=handbook`); feedback accepts a valid payload (201);
feedback rejects a bad email (422).

Frontend tests: `frontend/src/lib.test.js` (Vitest: `filterResources` empty query, case-insensitive
match; `filterAnnouncements` "all" and category filter) and `frontend/src/App.test.jsx`
(Vitest + Testing Library: homepage loads and shows API data; announcements filter by
category; feedback form shows validation errors when empty).

CI runs both suites on every PR/push (non-main).

### (b) Verify the deployed application's accessibility and demonstrate that an automated deployment successfully publishes a code change

- Accessibility: the app uses semantic HTML landmarks (`header`, `nav`, `main`, `section`
  with `aria-labelledby`), ARIA labels/roles (`nav aria-label`, `role="alert"`, `role="status"`,
  `aria-pressed`, `role="group"` for filter chips), and keyboard-focusable form controls.
  Verify with an automated tool (e.g., Lighthouse/axe) against the deployed URL.
- Automated deployment of a change: commit a change to `main`; the deploy workflow rebuilds
  the frontend (new `VITE_BUILD_ID` = new commit SHA), syncs to the S3 website bucket, and
  the deployed site/footer shows the new build ID; the live API `/api/version` reports the
  same new build ID.

### (c) Conduct and document a controlled failure test, such as introducing an invalid configuration or a failing test, and demonstrate that the pipeline detects the problem

Controlled failure test: temporarily introduce an invalid Terraform configuration (e.g., a
syntax error in `terraform/main.tf`) or a deliberately failing test, then push/merge to
`main` (or open a PR).

Expected result: the CI job fails (`terraform validate` error, or the failing test), the
`deploy` job is skipped (it `needs: ci`), no deployment happens, and the deployed site
remains unchanged. Document: what was broken, which check failed, the error message, and
the fix (correct the configuration/test); then re-run to show green.

### (d) Document the observed results and explain how identified failures can be corrected

Document the failure (e.g., `terraform validate` reports a syntax error in `main.tf`), the
failing step/job, and the correction (fix the HCL, re-run CI). Also record test results
(passed/failed counts) and the accessibility check outcome.

---

## Item Six — TECHNICAL REPORT AND PROJECT DEMONSTRATION (15 marks)

### (a) Technical report (~8–12 pages, excluding references and appendices)

The report must cover: project background; requirements (Item One a) and how each was met;
architecture (diagram from Item One b) and component explanation; implementation (React
frontend features, FastAPI endpoints, Terraform resources); testing (pytest/vitest suites,
accessibility check, controlled failure test); security (OIDC-based auth, least-privilege
deploy role, encrypted remote state, gitignore of state files); cost considerations (S3
website hosting, Lambda on demand, API Gateway HTTP API, no always-on servers); conclusions.

### (b) Well-organised GitHub repository containing application source code, tests, Terraform configuration, workflow files and README

Repository layout (actual):

```
portal-clean/
├── README.md                  (project overview, architecture, run/deploy instructions,
│                               security notes, AI assistance declaration)
├── backend/
│   ├── app/main.py            (FastAPI app: /api/health, /api/version,
│   │                          /api/announcements, /api/resources, /api/feedback)
│   ├── tests/test_api.py      (pytest suite)
│   ├── requirements.txt, requirements-dev.txt, pytest.ini
├── frontend/
│   ├── index.html, vite.config.js, package.json
│   └── src/ (App.jsx, lib.js, styles.css, main.jsx, tests: lib.test.js, App.test.jsx, setupTests.js)
├── terraform/                 (providers.tf, variables.tf, main.tf, outputs.tf)
├── terraform/bootstrap/       (one-time setup: state bucket, GitHub OIDC provider data
│                               lookup, deploy role + trust policy)
├── scripts/build_lambda.sh     (packages backend as lambda.zip)
└── .github/workflows/ ci.yml, deploy.yml
```

README must explain the project, technologies, deployment process and how to reproduce
(the README already does; extend with the exam-required evidence descriptions).

### (c) Demonstrate the working application, infrastructure configuration, CI/CD pipeline and an automated application update

Demonstration steps (via screenshots/logs):

1. Open the deployed site (S3 website URL) — homepage, announcements (filterable),
   resources (searchable), feedback form visible.
2. Show the GitHub repository structure and workflow files.
3. Show Terraform outputs (`website_url`, `website_bucket`, `api_url`,
   `lambda_function_name`) and AWS resources (S3 web bucket with website config, Lambda,
   API Gateway HTTP API, log group).
4. Show a CI workflow run (pytest + vitest pass; terraform fmt/validate pass) and a
   deploy workflow run.
5. Commit a change to `main`; show the deploy workflow triggering, the frontend rebuild
   with the new commit SHA, the S3 sync, and the deployed site/footer plus live API
   version reflecting the new SHA.

### (d) Explain major technical decisions, challenges encountered and lessons learned

Example: decisions — React+Vite static frontend on S3 (cost/simplicity); FastAPI on Lambda
via Mangum behind API Gateway HTTP API (no server); Terraform for all infra including a
bootstrap stack for OIDC role and state bucket; reusable CI workflow gating deployment;
OIDC instead of access keys (security); commit SHA as build ID (version verification).
Challenges — packaging the Python backend for Lambda (`build_lambda.sh`), wiring the
frontend to the API URL at build time (`VITE_API_URL`), restricting the deploy role's
trust policy to the repository/branch, and making the pipeline fail safely.
Lessons learned — IaC catches configuration errors before deployment; automated tests
gate deployments; version/build IDs make deployed updates verifiable.

---

## REQUIRED SUBMISSION ITEMS (checklist)

1. GitHub repository URL — the `portal-clean` repository (provide the URL).
2. Deployed application URL — the S3 website URL output (`website_url`).
3. Technical report (~8–12 pages, excluding references and appendices).
4. Cloud architecture diagram + explanation.
5. Evidence of Terraform fmt/init/validate/plan and successful provisioning.
6. Screenshots of account profile and AWS resources created.
7. Evidence of successful and failed GitHub Actions executions.
8. Evidence of secure GitHub-to-AWS authentication using OIDC.
9. Evidence that a source-code change was automatically deployed (build ID = commit SHA).
10. README file (project, technologies, deployment process, reproduction).

---

## Notes on evidence visible in the pasted chat (to be attached as screenshots/logs)

- `terraform plan` output: reads of `data.aws_iam_openid_connect_provider.github`,
  `data.aws_caller_identity.current`, and `data.aws_iam_policy_document.deploy`
  (bootstrap), then completion after ~1s with account id `029207717539`.
- Workflow step: `Run hashicorp/setup-terraform@v3` with `terraform_version: 1.10.5`
  and (in deploy.yml) `terraform_wrapper: false`.
- Git: branch `main`; the source is at `Desktop/portal-clean`; state files are gitignored
  (`*.tfstate`, `*.tfstate.*`, `.terraform/`).
