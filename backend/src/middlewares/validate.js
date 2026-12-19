const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const err = new Error('Validasi gagal');
    err.statusCode = 400;
    err.details = error.details.map((d) => d.message);
    return next(err);
  }
  req.body = value;
  next();
};
module.exports = validate;