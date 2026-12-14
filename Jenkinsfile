// LinkShrink – Universal URL Shortener CI Pipeline (Windows)
// Builds and verifies the backend, frontend, and Docker images without deploying or stopping running containers.

pipeline {
    agent any

    options {
        // Keep only the most recent 10 build logs and artifacts to conserve disk space.
        buildDiscarder(logRotator(numToKeepStr: '10'))
        // Prevent hung builds from blocking the Jenkins executor indefinitely.
        timeout(time: 15, unit: 'MINUTES')
        // Prevent overlapping builds on the same workspace.
        disableConcurrentBuilds()
        // Run SCM checkout explicitly in the "Checkout Source Code" stage below.
        skipDefaultCheckout(true)
    }

    environment {
        // Mark execution as a CI run for Node.js tooling.
        CI = 'true'
        // Public browser-accessible backend URL baked into the Vite production bundle.
        VITE_API_BASE_URL = 'http://localhost:5000'
        // Isolated per-build Docker CLI config so LocalSystem discovers plugins in C:\ProgramData\Docker\cli-plugins.
        DOCKER_CONFIG = "${WORKSPACE}\\.docker-ci"
    }

    stages {
        // Stage 1: Pull the latest source code and verify Git, Node.js, npm, Docker CLI, Compose, Buildx, and daemon connectivity.
        stage('Checkout Source Code') {
            steps {
                checkout scm
                bat '''
                    if not exist "%DOCKER_CONFIG%" mkdir "%DOCKER_CONFIG%"
                    if exist "C:\\ProgramData\\Docker\\cli-plugins\\docker-compose.exe" (
                        powershell -NoProfile -Command "$cfg = @{ cliPluginsExtraDirs = @('C:\\ProgramData\\Docker\\cli-plugins') } | ConvertTo-Json; Set-Content -Path (Join-Path $env:DOCKER_CONFIG 'config.json') -Value $cfg -Encoding ASCII"
                    )
                    git --version && node -v && npm -v && docker --version && docker compose version && docker buildx version && docker info --format "Docker Server: {{.ServerVersion}}"
                '''
            }
        }

        // Stage 2: Perform a clean, reproducible install of backend Node.js dependencies from package-lock.json.
        stage('Install Backend Dependencies') {
            steps {
                dir('backend') {
                    bat 'npm ci'
                }
            }
        }

        // Stage 3: Execute the backend unit and API integration test suite (node --test).
        stage('Run Backend Tests') {
            steps {
                dir('backend') {
                    bat 'npm test'
                }
            }
        }

        // Stage 4: Perform a clean, reproducible install of frontend Node.js dependencies from package-lock.json.
        stage('Install Frontend Dependencies') {
            steps {
                dir('frontend') {
                    bat 'npm ci'
                }
            }
        }

        // Stage 5: Compile the React + Vite frontend production bundle into frontend/dist.
        stage('Build Frontend') {
            steps {
                dir('frontend') {
                    bat 'npm run build'
                }
            }
        }

        // Stage 6: Build the backend and frontend Docker images via docker-compose.yml.
        // Note: "docker compose build" only builds images; it does not start, stop, or redeploy containers.
        stage('Build Docker Images') {
            steps {
                bat 'docker compose build'
            }
        }
    }

    post {
        always {
            // Remove temporary CI Docker config directory so the workspace remains clean.
            bat 'if exist ".docker-ci" rmdir /s /q ".docker-ci"'
        }
        success {
            echo 'LinkShrink CI pipeline completed: backend tests passed, frontend built, and Docker images built.'
        }
        failure {
            echo 'LinkShrink CI pipeline failed. Check the stage logs above for details.'
        }
    }
}
