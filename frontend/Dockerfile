FROM node:20-alpine

WORKDIR /app

# Install dependencies first for better caching
COPY package.json package-lock.json* ./
RUN npm install

# Copy application code
COPY . .

EXPOSE 5173

# Vite dev server — bind to 0.0.0.0 so it's accessible from outside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
