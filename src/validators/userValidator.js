import Joi from "joi";
import { baseId } from "./common.js";

export const getUserPreferencesSchema = Joi.object({
  id: baseId.messages({
    "any.required": "User ID is required",
    "alternatives.match": "User ID must be a valid number or safe string",
  }),
});
