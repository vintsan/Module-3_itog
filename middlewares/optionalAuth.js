const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../constants');

function optionalAuth(req, res, next) {
  const token = req.cookies.token;

  try {
    const verifyResult = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: verifyResult.id,
      login: verifyResult.login,
      roleId: verifyResult.roleId
    };
  } catch (e) {
    req.user = null;
  }

  next();
}

module.exports = optionalAuth;
