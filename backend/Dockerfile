FROM node:20 AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install

COPY . .


FROM node:20-alpine

WORKDIR /usr/src/app


COPY --from=builder /usr/src/app ./


RUN npm install --omit=dev

EXPOSE 3000

CMD ["npm", "start"]
