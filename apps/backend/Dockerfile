# Use Node 22.12+ which Prisma 7.2.0 requires
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci

# Generate Prisma client
RUN npx prisma generate

# Copy source code (excluding items in .dockerignore)
COPY . .

# Build the application and verify output
RUN npm run build && ls -la dist/

# Production stage
FROM node:22-alpine AS production

WORKDIR /app

# Copy package files and install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy Prisma schema for migrations
COPY prisma ./prisma/

# Generate Prisma client in production
RUN npx prisma generate

# Copy built application from builder stage
COPY --from=builder /app/dist ./dist

# Verify the dist folder was copied
RUN ls -la dist/src/ && test -f dist/src/main.js

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Expose port
EXPOSE 3000

# Start the application directly (not via npm)
CMD ["node", "dist/src/main.js"]
