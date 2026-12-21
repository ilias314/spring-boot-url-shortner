FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app

# Dependencies get their own layer, so source changes don't download them again
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
# Tests run in CI before this build; the integration tests need Docker, which isn't available here
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app
RUN useradd --system --no-create-home app
COPY --from=build /app/target/spring-short-url-*.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
