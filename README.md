# Community Portal (AWS, Terraform, GitHub Actions)

A small online portal where an organisation publishes announcements and resources and collects member feedback.
Built for the UTAMU CNW 2203 Cloud Computing project examination.

## Architecture

```
Developer -> GitHub repo -> GitHub Actions (CI: tests + terraform validate)
                                   |  merge to main
                                   v
                 OIDC token -> AWS STS -> temporary credentials (IAM role)
                                   |
                  Terraform (state in S3) provisions:
                    S3 static website  <- React build (aws s3 sync)
                    API Gateway (HTTP) -> Lambda (FastAPI via Mangum)
                    IAM role, CloudWatch log group
```

## Technologies
React 18 + Vite (frontend), FastAPI + Mangum (backend), pytest, Vitest, Terraform >= 1.10, AWS (S3, Lambda,
API Gateway, IAM, CloudWatch), GitHub Actions with OIDC.

## Repository layout
```
backend/     FastAPI app and pytest tests
frontend/    React app and Vitest tests
terraform/   Infrastructure for the app (S3 backend, website, Lambda, API Gateway)
terraform/bootstrap/  One-time setup: state bucket, GitHub OIDC provider, deploy role
.github/workflows/    ci.yml (verify) and deploy.yml (deploy on merge to main)
scripts/     build_lambda.sh packages the backend for Lambda
```

## Run locally
```bash
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
pytest && uvicorn app.main:app --reload        # API on :8000

cd frontend && npm install && npm test && npm run dev   # site on :5173, /api proxied to :8000
```

## Deploy / reproduce
1. **Bootstrap (once, with your own AWS credentials):**
   ```bash
   cd terraform/bootstrap
   terraform fmt && terraform init && terraform validate && terraform plan && terraform apply
   ```
   Note the outputs `state_bucket`, `deploy_role_arn`, `aws_region`.
2. **Add GitHub repository variables** (Settings > Secrets and variables > Actions > Variables):
   `AWS_ROLE_ARN`, `AWS_REGION`, `TF_STATE_BUCKET`. These are identifiers, not credentials. No AWS keys are stored.
3. **Protect `main`** (Settings > Branches): require pull requests and the CI checks to pass.
4. **Deploy:** merge a pull request into `main`. The Deploy workflow runs CI, then `terraform apply`, builds the
   React app with the API URL and commit SHA, syncs it to S3 and smoke-tests the live site.
5. Open the `website_url` shown in the workflow summary. The footer shows the frontend and API build IDs, which
   must equal the commit SHA that was merged.

Tear down: `cd terraform && terraform destroy`, then destroy the bootstrap stack.

## Security notes
- GitHub authenticates to AWS with OIDC. The role trust policy only accepts tokens from this repository's `main` branch.
- The deploy role is limited to resources prefixed `community-portal-*`.
- Terraform state is stored in a private, versioned, encrypted S3 bucket and is excluded by `.gitignore`.
- The website bucket is public-read by design (static website hosting); it holds only the built site.

## AI assistance declaration
Claude (Anthropic) was used to help generate the initial application code, Terraform configuration and workflow
files, and to explain concepts. All output was reviewed, run and adapted by the author, who is responsible for it.
Libraries used: React, Vite, Vitest, Testing Library, FastAPI, Mangum, Pydantic, pytest, HTTPX (see lock files).
