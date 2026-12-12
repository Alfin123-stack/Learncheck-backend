import { env } from "../config/env.js";
import { fetchUserPreferences } from "../services/userPreferencesService.js";

export const getUserPreferences = async (req, res) => {
  // Mode mandiri: preferensi tampilan disimpan di browser, bukan di LMS.
  const data = env.contentProvider === "local" ? null : await fetchUserPreferences(req.params.id);

  return res.status(200).json({
    success: true,
    status: "success",
    message: "User preferences retrieved successfully.",
    data,
  });
};
