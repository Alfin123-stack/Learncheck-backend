const run = (schema, source) => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    allowUnknown: false,
  });

  if (error) {
    return res.status(400).json({
      success: false,
      status: "error",
      message: "Validation error",
      errors: error.details.map((e) => e.message),
    });
  }

  // Di Express 5 `req.query` hanya getter, jadi harus didefinisikan ulang.
  Object.defineProperty(req, source, {
    value,
    writable: true,
    configurable: true,
    enumerable: true,
  });

  next();
};

export const validateParams = (schema) => run(schema, "params");
export const validateBody = (schema) => run(schema, "body");
export const validateQuery = (schema) => run(schema, "query");
