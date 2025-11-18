const { Appointment } = require('../models');

async function getUserId(queryInterface, email) {
  return queryInterface.rawSelect('Users', {
    where: { email },
  }, ['id']);
}

module.exports = {
  up: async (queryInterface) => {
    const studentId = await getUserId(queryInterface, 'student@university.edu');
    const coordinatorId = await getUserId(queryInterface, 'coordinator@university.edu');

    if (!studentId || !coordinatorId) return;

    const now = new Date();
    const start = new Date(now.getTime() + (24 * 60 * 60 * 1000));
    const end = new Date(start.getTime() + (60 * 60 * 1000));

    await queryInterface.bulkInsert('Appointments', [{
      StudentId: studentId,
      CoordinatorId: coordinatorId,
      requestedStart: start,
      requestedEnd: end,
      status: Appointment.STATUSES.PENDING,
      reason: 'Initial consultation request',
      createdAt: new Date(),
      updatedAt: new Date(),
    }]);
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('Appointments', null, {});
  },
};

