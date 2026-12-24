# FitAI microservices: full guide

## How it works
Browser -> Nginx (acts as the API gateway)
- /api/workouts -> workout-service -> Oracle, then sends a message to Kafka topic `workouts`
- /api/insight  -> ai-service, which reads Kafka, asks Gemini and keeps the latest tip in memory

## Which file does what
| File | Purpose |
|---|---|
| docker-compose.yml | Starts all 5 containers |
| .env.example | Database password and Gemini key |
| workout-service/.../Workout.java | Database table |
| workout-service/.../WorkoutRepository.java | Database queries |
| workout-service/.../WorkoutController.java | REST API and Kafka producer |
| ai-service/.../InsightController.java | Kafka consumer and insight API |
| ai-service/.../GeminiService.java | Gemini call |
| */pom.xml | Java libraries |
| */application.properties | Service settings |
| */Dockerfile | How each part is built |
| frontend/src/App.jsx, style.css | Screen and design |
| frontend/nginx.conf | Routing to services |

## Run on your computer
1. Install Docker Desktop (give it at least 6 GB memory).
2. Copy `.env.example` to `.env`, set your own password (letters and numbers) and Gemini key.
3. `docker compose up --build -d` (first run takes several minutes).
4. Open http://localhost:3000
- Errors: `docker compose logs -f workout-service`
- Stop: `docker compose down` (add `-v` to delete the database)

## Deploy on AWS (EC2). AWS charges money for this.
1. Launch an Ubuntu EC2 instance, t3.large, 40 GB disk. Allow only SSH (port 22) from "My IP".
2. Copy the zip: `scp -i key.pem fitai-microservices.zip ubuntu@EC2_IP:`
3. Log in: `ssh -i key.pem -L 3000:localhost:3000 ubuntu@EC2_IP`
4. On the server:

       curl -fsSL https://get.docker.com | sudo sh
       sudo apt-get install -y unzip
       unzip fitai-microservices.zip && cd fitms
       cp .env.example .env && nano .env
       sudo docker compose up --build -d

5. Keep the SSH window open and visit http://localhost:3000 on your computer.
6. When finished, terminate the instance to stop charges.

The app has no login, so do not open port 3000 to the internet.

## Push to GitHub
    git init && git add . && git commit -m "FitAI microservices"
    git branch -M main
    git remote add origin <repo-url>
    git push -u origin main
