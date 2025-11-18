const faker = require('faker');
const bcrypt = require('bcrypt');

const { ROLE_IDS } = require('../../constants/roles');

const admin_user = {
  name: faker.name.findName(),
  email: faker.internet.email(),
  password: bcrypt.hashSync('password', bcrypt.genSaltSync()),
  raw_password: 'password',
  verifiedAt: '2020-10-01T04:07:29.000Z',
  phone: faker.phone.phoneNumber(),
  RoleId: ROLE_IDS.ADMINISTRATOR,
  program_code: null,
  availability: [],
};

const normal_user = {
  name: faker.name.findName(),
  email: faker.internet.email(),
  password: bcrypt.hashSync('password', bcrypt.genSaltSync()),
  raw_password: 'password',
  verifiedAt: '2020-10-01T04:07:29.000Z',
  phone: faker.phone.phoneNumber(),
  RoleId: ROLE_IDS.STUDENT,
  program_code: 'BSE',
  availability: [],
};

module.exports = {
  admin_user,
  normal_user,
};
