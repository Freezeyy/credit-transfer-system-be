const ROLE_IDS = {
  STUDENT: 1,
  PROGRAM_COORDINATOR: 2,
  SUBJECT_MATTER_EXPERT: 3,
  HEAD_OF_SECTION: 4,
  ADMINISTRATOR: 5,
};

const NON_ADMIN_ROLE_IDS = Object.values(ROLE_IDS)
  .filter((roleId) => roleId !== ROLE_IDS.ADMINISTRATOR);

module.exports = {
  ROLE_IDS,
  NON_ADMIN_ROLE_IDS,
};

