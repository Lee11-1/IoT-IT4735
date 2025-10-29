# Bus Backend Recreate (Spring Boot 3.3.x + H2 + JWT + Refresh tokens)

This project implements:
- Register / Login (returns accessToken + refreshToken)
- Refresh endpoint (/api/auth/refresh)
- Logout endpoint (/api/auth/logout) which revokes stored refresh tokens in DB
- Protected endpoint /api/test/hello (requires Authorization: Bearer <accessToken>)
- H2 in-memory DB and H2 console enabled
- CORS configured for http://localhost:3000

How to run:
1. Java 17+ and Maven installed
2. mvn clean package
3. java -jar target/bus-backend-recreate-1.0.0.jar

Default config runs on port 8080. Update frontend env VITE_API_BASE_URL=http://localhost:8080
