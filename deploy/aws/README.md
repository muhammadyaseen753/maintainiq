# Deploying MaintainIQ to AWS

MaintainIQ ships two deployment paths. Pick whichever matches your time budget.

---
## Option A (recommended for hackathon bonus points): ECS Fargate + ECR + ALB

This is what `.github/workflows/cd.yml` targets out of the box.

### 1. One-time infrastructure setup
```bash
# Create ECR repositories
aws ecr create-repository --repository-name maintainiq-backend
aws ecr create-repository --repository-name maintainiq-frontend

# Create ECS cluster
aws ecs create-cluster --cluster-name maintainiq-cluster
```

### 2. Task definitions
Register two Fargate task definitions (`maintainiq-backend`, `maintainiq-frontend`) pointing at
the ECR images. See `deploy/aws/backend-task-def.json` and `deploy/aws/frontend-task-def.json`
for ready-to-edit templates (fill in your AWS account ID, subnets, and secrets ARNs).

### 3. Application Load Balancer
- Create an ALB with two target groups: `maintainiq-frontend-tg` (port 80) and
  `maintainiq-backend-tg` (port 5000).
- Route `/api/*` to the backend target group, everything else to the frontend target group.

### 4. ECS Services
```bash
aws ecs create-service --cluster maintainiq-cluster \
  --service-name maintainiq-backend-service \
  --task-definition maintainiq-backend \
  --desired-count 2 --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}" \
  --load-balancers targetGroupArn=<backend-tg-arn>,containerName=maintainiq-backend,containerPort=5000

aws ecs create-service --cluster maintainiq-cluster \
  --service-name maintainiq-frontend-service \
  --task-definition maintainiq-frontend \
  --desired-count 2 --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}" \
  --load-balancers targetGroupArn=<frontend-tg-arn>,containerName=maintainiq-frontend,containerPort=80
```

### 5. Secrets
Store `MONGO_URI`, `JWT_SECRET`, and `GROQ_API_KEY` in AWS Secrets Manager or SSM Parameter
Store, and reference them in the task definition's `secrets` block (already wired in the
templates under `deploy/aws/`).

### 6. GitHub Actions secrets required
Set these in your repo's Settings → Secrets → Actions:
| Secret | Description |
|---|---|
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | IAM user with ECR + ECS deploy permissions |
| `AWS_REGION` | e.g. `us-east-1` |
| `ECR_REGISTRY` | e.g. `123456789012.dkr.ecr.us-east-1.amazonaws.com` |
| `VITE_API_URL` | Public API URL baked into the frontend build (e.g. `https://api.yourdomain.com/api`) |

Every push to `main` will lint, test, build, push images to ECR, and roll out new ECS task
definitions with zero-downtime deployment.

---
## Option B (fastest to demo): single EC2 instance + Docker Compose

Good if you don't want to set up ECS/ALB during the hackathon window.

```bash
# On a fresh Ubuntu EC2 instance (t3.small or larger):
sudo apt update && sudo apt install -y docker.io docker-compose-plugin git
sudo usermod -aG docker $USER && newgrp docker

git clone <your-repo-url> maintainiq && cd maintainiq

cp backend/.env.example backend/.env.production
# edit backend/.env.production: set MONGO_URI (Atlas), JWT_SECRET, GROQ_API_KEY, CLIENT_URL

export BACKEND_IMAGE=<ecr-or-dockerhub>/maintainiq-backend
export FRONTEND_IMAGE=<ecr-or-dockerhub>/maintainiq-frontend
export IMAGE_TAG=latest

docker compose -f docker-compose.prod.yml up -d
```
Open port 80 (and 443 if you add TLS via a reverse proxy/Certbot) in the EC2 security group.

### Optional: TLS with Caddy/Certbot
Put a lightweight reverse proxy (Caddy is simplest) in front of the frontend container on
port 80/443 for automatic HTTPS if you attach a domain name.

---
## MongoDB
Use **MongoDB Atlas** (free M0 tier is enough for a demo) rather than self-hosting Mongo in
production — it removes a stateful container from your deploy and gives you backups for free.
Whitelist your ECS task's/EC2's outbound IP (or `0.0.0.0/0` for a hackathon demo) in Atlas
Network Access.
