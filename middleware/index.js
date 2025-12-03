const helper = require('../helper');
const { ROLE_IDS } = require('../constants/roles');

const ReqLogger = (req, res, next) => {
  const current_datetime = new Date();
  const formatted_date = `${current_datetime.getFullYear()
  }-${current_datetime.getMonth() + 1
  }-${current_datetime.getDate()
  } ${current_datetime.getHours()
  }:${current_datetime.getMinutes()
  }:${current_datetime.getSeconds()}`;
  const { method } = req;
  const { url } = req;
  const status = res.statusCode;
  const start = process.hrtime();
  const durationInMilliseconds = helper.getActualRequestDurationInMilliseconds(start);
  const log = `[${formatted_date}] ${method}:${url} ${status} ${durationInMilliseconds.toLocaleString()} ms`;
  console.log(log);
  next();
};

const ALLOWED_USER_ROLES = new Set(Object.values(ROLE_IDS));

const requireAdminOrUser = (req, res, next) => {
  if (!ALLOWED_USER_ROLES.has(req.user.RoleId)) {
    res.status(403).send({ error: 'access denied' });
    return;
  }
  next();
};
const requireAdmin = (req, res, next) => {
  if (req.user.RoleId !== ROLE_IDS.ADMINISTRATOR) {
    res.status(403).send({ error: 'access denied' });
    return;
  }
  next();
};
const requireCoordinator = (req, res, next) => {
  if (req.user.RoleId !== ROLE_IDS.PROGRAM_COORDINATOR) {
    res.status(403).send({ error: 'access denied' });
    return;
  }
  next();
};
const requireCoordinatorOrAdmin = (req, res, next) => {
  if (req.user.RoleId !== ROLE_IDS.PROGRAM_COORDINATOR && req.user.RoleId !== ROLE_IDS.ADMINISTRATOR) {
    res.status(403).send({ error: 'access denied' });
    return;
  }
  next();
};

module.exports = {
  ReqLogger,
  requireAdminOrUser,
  requireAdmin,
  requireCoordinator,
  requireCoordinatorOrAdmin,
};
