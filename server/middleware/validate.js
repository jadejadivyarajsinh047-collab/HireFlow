// validate(schema, 'body' | 'query' | 'params') — replaces the source with the parsed (sanitized) value
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) return next(result.error);
  if (source === 'query') {
    // Express 4 allows reassign; keep parsed copy on a stable property too
    req.validatedQuery = result.data;
  }
  req[source] = result.data;
  next();
};
