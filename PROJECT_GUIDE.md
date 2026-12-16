# LinkShrink – Project and Setup Guide

This guide explains what LinkShrink does and how a new user can clone, configure, run, test, and connect the project to **their own** GitHub, Git, Docker, Postman, and Jenkins installations.



> \*\*Ownership and credentials:\*\* This project is intended to run under the person who clones it. Use your own computer, Git configuration, GitHub account/repository, Docker installation, Postman installation, and Jenkins instance. Do not use or request the original author's passwords, personal access tokens, email account, Jenkins credentials, or Docker account. The Jenkins job must be configured to check out the clone owner's repository, not the original author's repository.



## 1\. Project overview

LinkShrink is a full-stack URL-shortening application. A user submits a valid HTTP/HTTPS URL; the backend validates it, generates a short code, stores the mapping in a JSON file, and redirects visitors from the short URL to the original destination.

### Main features

* Validate submitted HTTP/HTTPS URLs.
* Generate unique short codes using Base62.
* Store URL mappings in JSON storage.
* Display URL history in the web interface.
* Redirect short URLs to their original destinations.
* Provide REST API endpoints for health checks, shortening, listing, and redirection.

### Technology stack

* Frontend: React and Vite
* Backend: Node.js and Express.js
* Storage: JSON file
* Version control: Git
* Remote source-code hosting: GitHub
* API testing: Postman
* Containerization: Docker
* Multi-container management: Docker Compose
* Continuous Integration: Jenkins



## 2\. Project architecture

```text
Browser
  |
  v
React + Vite frontend (http://localhost:3000 with Docker)
  |
  | HTTP requests
  v
Express backend (http://localhost:5000)
  |
  +--> URL validation
  +--> Base62 short-code generation
  +--> JSON URL storage (/app/data/urls.json in Docker)
  +--> Redirect to original URL
```

Docker Compose runs the frontend and backend as separate services. The backend's JSON data is stored in the named Docker volume `linkshrink-data`, so it persists when the containers are recreated (unless the volume is explicitly deleted).

## 3\. Prerequisites

For the Docker-based application run:

1. A supported Windows, macOS, or Linux computer.
2. Git installed.
3. A GitHub account (needed if you want to push your own copy and connect Jenkins to it).
4. Docker Desktop on Windows/macOS, or Docker Engine plus the Docker Compose plugin on Linux.
5. Postman Desktop or Postman Web (optional, for API testing).

For the Jenkins CI pipeline, additionally install/configure:

* Jenkins and a suitable agent.
* Git, Node.js/npm, Docker CLI, Docker Compose, and Docker Buildx on the Jenkins agent.
* Jenkins Pipeline and Git support (normally available through the standard Jenkins installation/plugins).

Check installations in a terminal:

```bash
git --version
node --version
npm --version
docker --version
docker compose version
```

The Docker Compose application run does not require Node.js/npm to be installed on the host, because the Dockerfiles install dependencies inside the images. Node.js/npm are required on the Jenkins agent because the Jenkinsfile runs `npm ci`, tests, and the frontend build directly on that agent.

## 4\. Clone the project from GitHub

The original repository is the source from which you can create your own copy:

`https://github.com/yashashl06/LinkShrink`

Open a terminal in the folder where you keep projects, then run:

```bash
git clone https://github.com/yashashl06/LinkShrink.git
cd LinkShrink
```

This downloads the source code to your computer. Cloning does not give you ownership of the original GitHub repository and does not connect Jenkins automatically.

### Recommended: create and use your own GitHub repository

If you want Jenkins to build from **your own GitHub account**, create a new empty repository under your GitHub account. Do not initialize it with another README, license, or `.gitignore` because the cloned project already has files.

From inside the cloned `LinkShrink` folder, replace the original remote with your own repository URL:

```bash
git remote -v
git remote set-url origin https://github.com/YOUR-GITHUB-USERNAME/YOUR-REPOSITORY.git
git remote -v
```

Then push the project to your repository:

```bash
git push -u origin main
```

Replace the example URL with the URL of the repository you created. If Git asks you to authenticate, use your own GitHub authentication method. Never put a GitHub password or personal access token directly into source files, the Jenkinsfile, or this guide.

If you prefer to keep working from the original clone while retaining the original remote, you can instead rename it to `upstream` and add your own repository as `origin`; however, the simpler `set-url` approach above is sufficient for this project.

## 5\. Run LinkShrink with Docker Compose

Open a terminal in the project root (the folder containing `docker-compose.yml`). Confirm Docker is running, then execute:

```bash
docker compose up --build -d
```

This builds the frontend and backend images and starts both services in the background.

Check the containers:

```bash
docker compose ps
```

View logs if needed:

```bash
docker compose logs
```

Open the application:

* Frontend: http://localhost:3000
* Backend health endpoint: http://localhost:5000/api/health

To stop the services:

```bash
docker compose down
```

To stop the services and also delete the persistent URL data volume, use the following **only if you intentionally want to erase saved URL history**:

```bash
docker compose down -v
```

### Ports

The default configuration uses host ports `3000` (frontend) and `5000` (backend). If another application is already using either port, stop that application or change the port mappings in `docker-compose.yml` before starting LinkShrink.

### Environment configuration

The repository includes examples, not real secret-bearing `.env` files:

* `backend/.env.example`
* `frontend/.env.example`

For the Docker Compose setup, the current `docker-compose.yml` supplies the backend environment values directly, and the frontend defaults to `http://localhost:5000` for its API URL. The frontend's Vite variable is used at build time. If you change the backend address or deploy on another host, update the frontend API URL/build configuration and CORS settings to match that environment, then rebuild the frontend image. Do not use `localhost` as a public server address for users connecting from other computers; use the reachable hostname/IP and configure CORS accordingly.

For manual, non-Docker development, copy the example files to `.env` in their respective folders and adjust values for your local setup. Keep actual `.env` files private and never commit them.

## 6\. Test the application

### Browser test

1. Open http://localhost:3000.
2. Enter a valid URL beginning with `http://` or `https://`.
3. Submit it and confirm that a short URL is displayed.
4. Open the short URL and confirm that it redirects to the original destination.
5. Refresh the page and check the URL history.

### Postman API tests

Create requests in your own Postman workspace. These are local endpoints; no Postman account credentials are required by the application itself.

**Health check**

```http
GET http://localhost:5000/api/health
```

**Shorten a URL**

```http
POST http://localhost:5000/api/shorten
Content-Type: application/json
```

Request body (raw JSON):

```json
{
  "url": "https://example.com"
}
```

**List saved URLs**

```http
GET http://localhost:5000/api/urls
```

**Redirect**

Open the short URL returned by the POST response in a browser, or send a GET request to `http://localhost:5000/SHORT\_CODE`. Replace `SHORT\_CODE` with the actual generated code; do not type the placeholder literally.

## 7\. Connect Jenkins to your own GitHub repository

This section is important: Jenkins must be configured with the repository URL belonging to the person running the project. The supplied `Jenkinsfile` uses `checkout scm`, which checks out the repository configured in the Jenkins job. It does not contain a hardcoded original GitHub repository URL.

### 7.1 Prepare your own repository

Complete Section 4 and push your copy to your own GitHub repository. Confirm that your repository contains the `Jenkinsfile`, `docker-compose.yml`, `backend/`, and `frontend/` folders.

### 7.2 Prepare the Jenkins machine/agent

The supplied Jenkinsfile is written for a **Windows Jenkins agent** because its steps use Windows `bat` commands. On that agent, install Git, Node.js/npm, Docker Desktop or Docker Engine, Docker Compose, and Docker Buildx. Ensure the Jenkins service account can run Git, Node/npm, and Docker commands and can communicate with the Docker engine.

The current Jenkinsfile also contains a Windows-specific Docker CLI plugin directory setting:

`C:\\ProgramData\\Docker\\cli-plugins`

That setting reflects the original Windows setup. It may need adjustment or removal on another computer depending on how Docker Compose/Buildx are installed and which account runs the Jenkins agent. Do not copy the original author's machine-specific Docker configuration or credentials. Configure the Jenkins agent for your own machine.

### 7.3 Create a Jenkins Pipeline job

1. Open your own Jenkins dashboard.
2. Select **New Item**.
3. Enter a job name, choose **Pipeline**, and create the job.
4. In the job configuration, find the **Pipeline** section.
5. Set **Definition** to **Pipeline script from SCM**.
6. Set **SCM** to **Git**.
7. Enter your own GitHub repository URL, for example:

   `https://github.com/YOUR-GITHUB-USERNAME/YOUR-REPOSITORY.git`

8. For a public repository, credentials can normally be left as **none** for checkout. For a private repository, add your own GitHub credential in Jenkins and select it here. Never use another person's credential.
9. Set the branch to `\*/main` (or the branch you actually use).
10. Set **Script Path** to `Jenkinsfile`.
11. Save the job and select **Build Now**.

Because the Pipeline is loaded from your repository and the Jenkinsfile runs `checkout scm`, Jenkins checks out the repository configured in your job. If you configure your own repository URL, the pipeline uses your repository's source code.

### 7.4 What the pipeline does

The supplied pipeline has six stages:

1. Checkout Source Code – checks out the configured SCM repository and checks tool availability.
2. Install Backend Dependencies – runs `npm ci` in `backend/`.
3. Run Backend Tests – runs `npm test` in `backend/`.
4. Install Frontend Dependencies – runs `npm ci` in `frontend/`.
5. Build Frontend – runs `npm run build` in `frontend/`.
6. Build Docker Images – runs `docker compose build`.

The pipeline performs Continuous Integration and image building. It does **not** deploy the application or start/stop the running application containers. Run `docker compose up --build -d` separately when you want to start the application.

### 7.5 Jenkins credentials and ownership

* Use your own Jenkins installation and administrator account.
* Use your own GitHub repository URL in the job configuration.
* Public GitHub repositories generally do not require a credential just to clone. Private repositories require a credential created by the repository owner and stored securely in Jenkins.
* Docker access is provided by the local Docker engine and the Jenkins agent's permissions/configuration; it is not supplied by the original project author.
* Do not add passwords, access tokens, or personal credentials to the Jenkinsfile or repository.

## 8\. Optional: run without Docker for development

The normal recommended run method is Docker Compose. For development without Docker, install Node.js/npm, then:

1. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.
2. Install backend dependencies and start the backend in one terminal:

```bash
cd backend
npm ci
npm run dev
```

3. In a second terminal, start the frontend:

```bash
cd frontend
npm ci
npm run dev
```

The Vite development server normally runs at http://localhost:5173 and the backend at http://localhost:5000. Keep the backend CORS setting consistent with the frontend origin.

## 9\. Troubleshooting

**Docker command cannot connect to the daemon**

Start Docker Desktop (Windows/macOS) or the Docker service (Linux), wait until it is ready, then retry `docker info` and `docker compose ps`.

**Port 3000 or 5000 is already in use**

Stop the process using the port or change the host-side port mapping in `docker-compose.yml`. If you change the backend's externally reachable address, also update the frontend API URL and CORS configuration, then rebuild.

**Frontend cannot reach the backend**

Confirm the backend container is running, test http://localhost:5000/api/health, and verify that the frontend build uses the correct API base URL. Rebuild the frontend after changing Vite build-time configuration.

**Jenkins cannot find Git, Node, npm, or Docker**

Install the tools on the Jenkins agent and ensure they are available to the Windows service account/agent process through its PATH. Restart the Jenkins agent/service after changing system environment variables.

**Jenkins cannot run `docker compose` or `docker buildx`**

Confirm the Docker CLI, Compose plugin, and Buildx plugin are installed for the account running the Jenkins agent. The provided Jenkinsfile includes a Windows-specific plugin directory workaround; adjust it to match your own Docker installation if necessary.

**Jenkins checkout fails for a private repository**

Create a credential using your own GitHub access method in Jenkins and select it in the Pipeline-from-SCM configuration. Do not paste tokens into the Jenkinsfile.

**A short URL returns 404**

Use the exact short code generated by the application. A placeholder such as `SHORT\_CODE` or `{code}` is not a real code. Confirm the backend's persistent data volume has not been removed.

## 10\. Important notes

* This project uses local JSON-file storage, not a cloud database.
* Docker Compose provides local multi-container management; it is not a production orchestration platform.
* The Jenkins pipeline implements Continuous Integration and Docker image building, not Continuous Deployment.
* The frontend API URL and CORS origins are configured for local use by default. Public hosting requires environment-specific configuration.
* The original author's GitHub, Jenkins, Docker, Postman, and local computer accounts are not required to use this project. Each new user configures their own accounts and services.
* Never commit `.env` files, credentials, tokens, private keys, or personal data.

