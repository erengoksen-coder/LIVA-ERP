FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

# Run Next.js in dev mode for fastest development iteration
# In production, we would build it, but this is immediate antigravity.
CMD ["npm", "run", "dev"]
