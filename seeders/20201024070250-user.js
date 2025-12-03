const bcrypt = require('bcrypt');
const faker = require('faker');
const helper = require('../helper');
const { ROLE_IDS } = require('../constants/roles');

module.exports = {
  up: async (queryInterface) => {
    const baseUsers = [{
      name: 'Student User',
      email: 'student@university.edu',
      password: 'student123',
      RoleId: ROLE_IDS.STUDENT,
      program_code: 'BSE',
      availability: [],
    }, {
      name: 'Program Coordinator',
      email: 'coordinator@university.edu',
      password: 'coordinator123',
      RoleId: ROLE_IDS.PROGRAM_COORDINATOR,
      program_code: 'BIMD',
      availability: [{
        day: 'Monday',
        slots: ['09:00-10:00', '14:00-15:00'],
      }, {
        day: 'Wednesday',
        slots: ['10:00-12:00'],
      }],
    }, {
      name: 'Madam Azlina',
      email: 'azlina@university.edu',
      password: 'azlina',
      RoleId: ROLE_IDS.PROGRAM_COORDINATOR,
      program_code: 'BCRM',
      availability: [{
        day: 'Monday',
        slots: ['09:00-10:00', '14:00-15:00'],
      }, {
        day: 'Wednesday',
        slots: ['10:00-12:00'],
      }],
    }, {
      name: 'Madam Shaharizan',
      email: 'shaharizan@university.edu',
      password: 'shaharizan',
      RoleId: ROLE_IDS.PROGRAM_COORDINATOR,
      program_code: 'BSE',
      availability: [{
        day: 'Monday',
        slots: ['09:00-10:00', '14:00-15:00'],
      }, {
        day: 'Wednesday',
        slots: ['10:00-12:00'],
      }],
    }, {
      name: 'Subject Matter Expert',
      email: 'expert@university.edu',
      password: 'expert123',
      RoleId: ROLE_IDS.SUBJECT_MATTER_EXPERT,
      program_code: 'BNWS',
      availability: [],
    }, {
      name: 'Head Of Section',
      email: 'hos@university.edu',
      password: 'hos123',
      RoleId: ROLE_IDS.HEAD_OF_SECTION,
      program_code: 'BCRM',
      availability: [],
    }, {
      name: 'Administrator',
      email: 'admin@university.edu',
      password: 'admin123',
      RoleId: ROLE_IDS.ADMINISTRATOR,
      program_code: null,
      availability: [],
    }, {
      name: 'Fareez',
      email: 'fareez@university.edu',
      password: 'fareez',
      RoleId: ROLE_IDS.STUDENT,
      program_code: 'BSE',
      availability: [],
    }, {
      name: 'Aqilah',
      email: 'aqilah@university.edu',
      password: 'qila',
      RoleId: ROLE_IDS.STUDENT,
      program_code: 'BSE',
      availability: [],
    }];

    const users = baseUsers.map((user) => ({
      name: user.name,
      email: user.email,
      phone: faker.phone.phoneNumber(),
      password: bcrypt.hashSync(user.password, bcrypt.genSaltSync()),
      RoleId: user.RoleId,
      image: helper.getRandomImage(),
      verifiedAt: faker.date.recent(),
      program_code: user.program_code,
      availability: JSON.stringify(user.availability),
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    await queryInterface.bulkInsert('Users', users, {});
  },

  down: async (queryInterface) => queryInterface.bulkDelete('Users', null, {}),
};
