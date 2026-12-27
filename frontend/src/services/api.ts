import axios from "axios";

interface ApiErrorResponse {
  success?: boolean;
  message?: string;
  errors?: {
    field?: string;
    message: string;
  }[];
}

const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:5000/api");

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 30000,
});

function getApiError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const data = error.response?.data;

    if (data?.errors?.length) {
      return data.errors
        .map((item) => item.message)
        .join(" ");
    }

    if (data?.message) {
      return data.message;
    }

    if (error.code === "ECONNABORTED") {
      return "The request timed out. Please try again.";
    }

    if (!error.response) {
      return "Unable to connect to the server.";
    }

    return "The request failed. Please try again.";
  }

  return "Something went wrong. Please try again.";
}

export { getApiError };
export default api;