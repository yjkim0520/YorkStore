# YorkStore

## 1. Source Code & SQL Scripts
- **Source Code & SQL Scripts:** submitted on eClass
- **GitHub Repository:** https://github.com/yjkim0520/YorkStore
- **SQL Script Location:** `database/schema.sql`

---

## 2. Running the Project with Docker

All custom Docker images are publicly available on Docker Hub:
- **Backend:** `yjkim02/yorkstore-backend:latest`
- **Frontend:** `yjkim02/yorkstore-frontend:latest`
- **Database:** `mysql:8.0` (automatically initialized using `database/schema.sql`)

### Prerequisites
- Docker Desktop installed and running.

### Instructions
1. **Pull the images from Docker Hub:**
   ```bash
   docker pull yjkim02/yorkstore-backend:latest
   docker pull yjkim02/yorkstore-frontend:latest
   docker pull mysql:8.0
   ```

2. **Navigate to the project root folder:**
   ```bash
   cd YorkStore
   ```

3. **Start all containers:**
   ```bash
   docker compose up
   ```

4. **Open the application in your browser:**
   - **Frontend (Store & Admin Portal):** http://localhost:5173
   - **Backend REST API:** http://localhost:8080

5. **Stop the containers:**
   Press `Ctrl + C`, then run:
   ```bash
   docker compose down
   ```

---

## 3. Running the Project on Localhost\

### Prerequisites
- **Java:** JDK 21+
- **Node.js:** v20+ (with `npm`)
- **MySQL:** MySQL Server 8.0+

### Step 1 — Database Setup
1. Start your local MySQL server.
2. Run `database/schema.sql` to create the `yorkstore` database, tables, and sample data:
   ```bash
   mysql -u root -p < database/schema.sql
   ```

### Step 2 — Backend Setup (Spring Boot)
1. Navigate to the backend directory:
   ```bash
   cd YorkStore/backend
   ```
2. Copy the example properties file and set your local MySQL password:
   ```bash
   cp src/main/resources/application.properties.example src/main/resources/application.properties
   ```
   Open `src/main/resources/application.properties` and replace `YOUR_MYSQL_PASSWORD` with your local MySQL root password.
3. Start the backend server:
   ```bash
   ./mvnw spring-boot:run
   ```
   *(On Windows, run `mvnw.cmd spring-boot:run`.)*
   The backend will run at **http://localhost:8080**.

### Step 3 — Frontend Setup (React + Vite)
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd YorkStore/frontend
   ```
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
   The frontend will run at **http://localhost:5173**.

---

## 4. Admin & Sample Account Credentials

| Role | Email (User ID) | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@yorkstore.com` | `admin123` |
| **Customer (Sample)** | `john@yorku.ca` | `pass123` |
