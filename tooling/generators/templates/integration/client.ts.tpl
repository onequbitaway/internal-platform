// Typed client for the __Title__ API. Do not call the API from features. Call this client.
export interface __Pascal__Client {
  ping(): Promise<boolean>;
}

export function create__Pascal__Client(): __Pascal__Client {
  const baseUrl = process.env.__SNAKE___API_URL ?? "https://api.example.com";
  return {
    async ping() {
      const res = await fetch(`${baseUrl}/health`);
      return res.ok;
    },
  };
}
