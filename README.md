# Uptime Monitor MVP

A lightweight, full-stack uptime monitoring application. This application periodically pings a user-registered list of URLs in the background and displays whether they are active ("Up" or "Down") along with their latest response times on a clean, real-time dashboard.

## 🚀 1-Line Setup

Spin up the entire local multi-container network (frontend UI + backend API + SQLite database) with a single command:

```bash
docker compose up --build
```

*Note: Once started, the frontend dashboard is accessible at [http://localhost:3000](http://localhost:3000) and the backend API runs on [http://localhost:3001](http://localhost:3001).*

---

## 🧪 Testing Steps

To verify that the uptime monitor correctly detects, logs, and renders both "Up" and "Down" states, follow these steps:

1. **Open the Dashboard**: Navigate to [http://localhost:3000](http://localhost:3000) in your web browser.
2. **Add a Healthy URL**:
   - In the input field, type: `https://example.com`
   - Click **Add URL** (or press `Enter`).
   - *Expected Behavior*: The URL will immediately display in the list as `Checking...`. Within a couple of seconds, the backend triggers an immediate ping, and the status updates to a green **Up** badge with the response time in milliseconds (e.g., `124ms`).
3. **Add an Unreachable/Invalid URL**:
   - In the input field, type: `https://this-domain-does-not-exist-12345.com`
   - Click **Add URL** (or press `Enter`).
   - *Expected Behavior*: The URL appears in the list. The background ping fails/times out, and the status badge updates to a red **Down (Network Error)** badge.
4. **Add a URL returning an HTTP Error Code**:
   - In the input field, type: `https://httpbin.org/status/404`
   - Click **Add URL** (or press `Enter`).
   - *Expected Behavior*: The URL is registered, pinged, and the status badge updates to a red **Down (404)** badge, reflecting the specific HTTP status code returned.
5. **Real-time Updates**: Leave the page open; the frontend polls the backend status API every 5 seconds to show live updates.

---

## ☁️ Deployment Sketch

This MVP application can be deployed to a cloud provider using containerized services. Below is a deployment topology for **Amazon Web Services (AWS)** using **ECS Fargate**, an **Application Load Balancer (ALB)**, and **RDS PostgreSQL**.

### Architecture
- **Frontend**: Deployed on AWS ECS Fargate, exposed publicly through an Application Load Balancer (ALB) over HTTPS.
- **Backend API**: Deployed on AWS ECS Fargate in a private subnet, accessible by the frontend container via internal DNS or direct route through the ALB.
- **Database**: Replaced SQLite with an Amazon RDS PostgreSQL instance for robust concurrent access and persistence.
- **Background Pinger**: Runs as a background task within the backend container, firing concurrent ping requests.

### Infrastructure as Code (Terraform)

Below is a hypothetical Terraform snippet mapping out the key resources for this architecture:

```hcl
# VPC and Subnets
resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
}

# ECS Cluster
resource "aws_ecs_cluster" "app_cluster" {
  name = "uptime-monitor-cluster"
}

# RDS PostgreSQL Database for status and metrics persistence
resource "aws_db_instance" "postgres" {
  allocated_storage    = 20
  engine               = "postgres"
  engine_version       = "15.3"
  instance_class       = "db.t4g.micro"
  db_name              = "uptimemonitor"
  username             = "monitor_admin"
  password             = var.db_password
  skip_final_snapshot  = true
}

# ECS Task Definition (Backend & Pinger)
resource "aws_ecs_task_definition" "backend" {
  family                   = "backend-task"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "256"
  memory                   = "512"

  container_definitions = jsonencode([{
    name      = "backend"
    image     = "123456789012.dkr.ecr.us-east-1.amazonaws.com/uptime-backend:latest"
    essential = true
    portMappings = [{
      containerPort = 3001
      hostPort      = 3001
    }]
    environment = [
      { name = "PORT", value = "3001" },
      { name = "DATABASE_URL", value = "postgresql://${aws_db_instance.postgres.endpoint}/uptimemonitor" }
    ]
  }])
}

# ECS Task Definition (Frontend UI)
resource "aws_ecs_task_definition" "frontend" {
  family                   = "frontend-task"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "256"
  memory                   = "512"

  container_definitions = jsonencode([{
    name      = "frontend"
    image     = "123456789012.dkr.ecr.us-east-1.amazonaws.com/uptime-frontend:latest"
    essential = true
    portMappings = [{
      containerPort = 3000
      hostPort      = 3000
    }]
    environment = [
      { name = "BACKEND_URL", value = "http://backend.internal:3001" }
    ]
  }])
}

# Application Load Balancer
resource "aws_lb" "alb" {
  name               = "uptime-monitor-alb"
  internal           = false
  load_balancer_type = "application"
  subnets            = [aws_subnet.public_a.id, aws_subnet.public_b.id]
}
```
