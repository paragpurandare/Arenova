# Stage 1: Build React application
FROM node:20-alpine AS builder

ARG VITE_API_URL
ARG VITE_RAZORPAY_KEY_ID
ARG VITE_OLAMAPS_API_KEY

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_RAZORPAY_KEY_ID=$VITE_RAZORPAY_KEY_ID
ENV VITE_OLAMAPS_API_KEY=$VITE_OLAMAPS_API_KEY

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve using Nginx
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
