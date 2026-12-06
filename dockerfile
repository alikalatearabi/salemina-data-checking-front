# Use the official Node.js image as a base
FROM node:18 AS build

# Set the working directory in the container
WORKDIR /usr/src/app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application files
COPY . .

# Vite inlines VITE_* at build time — set this when you `docker build`
# Example: --build-arg VITE_API_BASE_URL=http://185.149.192.42:3000/api
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

# Build the application
RUN npm run build

# Serve the application using a lightweight web server
FROM nginx:alpine

# Copy the build output to Nginx
COPY --from=build /usr/src/app/dist /usr/share/nginx/html

# SPA fallback: serve index.html for client-side routes (/dashboard, /user-stats, ...)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Nginx listens on 80 inside the image (compose maps host:5173 -> container:80)
EXPOSE 80

# Command to run Nginx
CMD ["nginx", "-g", "daemon off;"]
