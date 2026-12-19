#!/bin/bash
# ==============================================================================
# Arenova Cloud VM Setup Script (Ubuntu 22.04 / 24.04 LTS / AWS EC2 / Oracle Cloud)
# Usage:
#   chmod +x setup-server.sh
#   ./setup-server.sh
# ==============================================================================

set -e

echo "=========================================="
echo "🚀 Setting up Docker environment for Arenova"
echo "=========================================="

# 1. Update system packages
echo "📦 Updating apt packages..."
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl gnupg lsb-release ufw

# 2. Add Docker's official GPG key & repository
echo "🔑 Adding Docker GPG key..."
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg --yes
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo "📝 Adding Docker repository..."
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 3. Install Docker Engine and Docker Compose
echo "🐳 Installing Docker & Docker Compose..."
sudo apt-get update -y
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# 4. Enable and start Docker service
sudo systemctl enable docker
sudo systemctl start docker

# 5. Allow current user to run Docker without sudo
sudo usermod -aG docker $USER

# 6. Configure basic firewall (allow SSH, HTTP, and API Gateway)
echo "🛡️ Configuring Firewall (UFW)..."
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # Frontend Nginx
sudo ufw allow 443/tcp   # HTTPS
sudo ufw allow 8080/tcp  # API Gateway
sudo ufw allow 8761/tcp  # Eureka Dashboard (optional)
sudo ufw --force enable || true

# 7. Create application directory
mkdir -p ~/arenova-deploy/services/mysql-init

echo "=========================================="
echo "✅ Server setup complete!"
echo "👉 Note: Log out and log back in (or run 'newgrp docker') for docker group permissions to take effect."
echo "=========================================="
