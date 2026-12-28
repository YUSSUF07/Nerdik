# --- 1. Compilation ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# --- 2. Exécution (image légère) ---
FROM eclipse-temurin:21-jre
WORKDIR /app
ENV TZ=Africa/Dakar
RUN useradd -r -u 1001 senride
COPY --from=build /app/target/*.jar app.jar
USER senride
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-Duser.timezone=Africa/Dakar", "-jar", "app.jar"]
