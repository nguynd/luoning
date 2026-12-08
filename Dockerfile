# Backend Spring Boot - build 2 buoc (multi-stage):
#   1) image JDK day du: tai thu vien Maven + dong goi file jar
#   2) image JRE gon nhe: chi chua jar de chay (khong co Maven, ma nguon, file tam)
# Build: docker build -t luoning-backend .

# ---------- Buoc 1: build ----------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src

# Chep pom + wrapper TRUOC ma nguon: thu vien chi tai lai khi pom.xml doi.
# Sua code Java ma khong doi pom -> Docker dung lai lop cache nay, build nhanh hon nhieu
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline

COPY src src
# Test da chay rieng (./mvnw test); build image chi dong goi
RUN ./mvnw -q -B package -DskipTests && cp target/luoning-*.jar app.jar

# ---------- Buoc 2: chay ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Chay bang user thuong, khong dung root: lo app bi chiem quyen thi thiet hai it hon
RUN useradd --system --create-home luoning \
    && mkdir -p uploads/videos uploads/images uploads/materials \
    && chown -R luoning:luoning /app
USER luoning

COPY --from=build /src/app.jar app.jar

# uploads/ (video, anh, PDF) duoc gan tu ngoai vao (volume) -> xoa / build lai container khong mat file
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
