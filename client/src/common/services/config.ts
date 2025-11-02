interface APIConfig {
    BASE_URL: string;
    SOCKET_URL: string;
    TIMEOUT: number;
    RECONNECT_ATTEMPTS: number;
}

export const API_CONFIG: APIConfig = {
    BASE_URL: 'http://localhost:8080/v1',
    SOCKET_URL: 'http://localhost:8080',
    TIMEOUT: 10000,
    RECONNECT_ATTEMPTS: 5
};
