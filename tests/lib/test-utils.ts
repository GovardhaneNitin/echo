import "dotenv/config";

const BASE_URL = "http://127.0.0.1:5000";
let AUTH_TOKEN = "";

export async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function login() {
  const password = process.env.ECHO_PASSWORD;
  if (!password) throw new Error("ECHO_PASSWORD not found in environment");

  if (AUTH_TOKEN) return AUTH_TOKEN;

  // Retry logic for login (handle 429/500)
  for (let i = 0; i < 3; i++) {
    try {
      const response = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        const data = await response.json();
        AUTH_TOKEN = data.token;
        return data.token;
      }

      const text = await response.text();
      console.log(
        `Login attempt ${i + 1} failed: ${response.status} - ${text}`,
      );

      if (response.status === 429) {
        await sleep(2000 * (i + 1)); // Backoff
        continue;
      }
      throw new Error(`Login failed: ${response.status} - ${text}`);
    } catch (e: any) {
      if (i === 2) throw e;
      await sleep(1000);
    }
  }
  throw new Error("Login failed after retries");
}

export async function api(method: string, endpoint: string, body?: any) {
  if (!AUTH_TOKEN) await login();

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${AUTH_TOKEN}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(
      `${method} ${endpoint} failed: ${response.status} ${await response.text()}`,
    );
  }

  return response.json();
}
