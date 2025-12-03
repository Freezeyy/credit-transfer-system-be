module.exports = {
  up: async (queryInterface) => {
    await queryInterface.removeColumn('ProgramStructures', 'title');
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('ProgramStructures', 'title', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'Program Structure',
    });
  },
};

