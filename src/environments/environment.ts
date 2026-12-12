// Targets the vet-go-microservices API gateway (services/api-gateway, port 8080).
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api/v1',
  authUrl: 'http://localhost:8080/api/v1/auth'
};
