FROM node:18-slim

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (need devDeps for build)
RUN npm install

# Copy source code
COPY . .

# Build client + server
RUN npm run build

# Create data directory for SQLite
RUN mkdir -p /data

# Environment
ENV NODE_ENV=production
ENV PORT=7860
ENV DB_PATH=/data/teamtracker.db
ENV JWT_SECRET=e5b143696a5c489701ac2ad5024c6653a1dfca8cabbe5f46fabe10a8bcb57544

# HF Spaces uses port 7860
EXPOSE 7860

CMD ["node", "dist/server/server.js"]
