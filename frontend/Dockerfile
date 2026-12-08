# Frontend React - build 2 buoc:
#   1) Node: npm ci + vite build -> thu muc dist (HTML/JS/CSS tinh)
#   2) Nginx: phuc vu dist + chuyen tiep /api sang backend (cung 1 dia chi -> khong can CORS)
# Build: docker build -t luoning-web ./frontend

# ---------- Buoc 1: build ----------
FROM node:22-alpine AS build
WORKDIR /app

# package*.json truoc: thu vien chi cai lai khi danh sach thu vien doi (cache giong backend)
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---------- Buoc 2: phuc vu ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
