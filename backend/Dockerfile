FROM golang:1.22-alpine

WORKDIR /app

COPY . .
RUN go mod tidy

# Build the Go app. Since our main.go is in cmd/server:
RUN go build -o main ./cmd/server/main.go

CMD ["./main"]
