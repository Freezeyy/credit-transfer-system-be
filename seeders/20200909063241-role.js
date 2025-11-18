const { ROLE_IDS } = require('../constants/roles');

module.exports = {
  up: async (queryInterface) => {
    await queryInterface.bulkInsert('Roles', [{
      id: ROLE_IDS.STUDENT,
      name: 'Student',
    }, {
      id: ROLE_IDS.PROGRAM_COORDINATOR,
      name: 'Program Coordinator',
    }, {
      id: ROLE_IDS.SUBJECT_MATTER_EXPERT,
      name: 'Subject Matter Expert',
    }, {
      id: ROLE_IDS.HEAD_OF_SECTION,
      name: 'Head Of Section',
    }, {
      id: ROLE_IDS.ADMINISTRATOR,
      name: 'Administrator',
    }], {});
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('Roles', null, {});
  },
};
