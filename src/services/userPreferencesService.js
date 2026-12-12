import axios from "axios";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

let api = null;
const getApi = () => {
  if (!env.externalApiBase) {
    throw new HttpError(503, "EXTERNAL_API_BASE belum dikonfigurasi di server.");
  }
  api ??= axios.create({ baseURL: env.externalApiBase, timeout: 10000 });
  return api;
};

const formatAxiosError = (error, defaultMessage) => {
  if (error instanceof HttpError) return error;

  if (error.response) {
    return new HttpError(
      error.response.status,
      error.response.data?.message || `${defaultMessage} (${error.response.status})`
    );
  }

  if (error.request) {
    return new HttpError(503, "No response received from external server");
  }

  return new HttpError(500, error.message || defaultMessage);
};

export const fetchUserPreferences = async (userId) => {
  try {
    if (!userId) throw new HttpError(400, "userId is required");

    const response = await getApi().get(`/api/users/${userId}/preferences`);
    return response.data?.data || null;
  } catch (error) {
    throw formatAxiosError(error, "Failed to fetch user preferences");
  }
};
