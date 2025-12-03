module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('ProgramCourses', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      ProgramStructureId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: {
          model: 'ProgramStructures',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      code: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      name: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      credits: {
        allowNull: true,
        type: Sequelize.INTEGER,
      },
      transfer_notes: {
        allowNull: true,
        type: Sequelize.TEXT,
      },
      allow_transfer: {
        allowNull: false,
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn('NOW'),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn('NOW'),
      },
    });
    await queryInterface.addIndex('ProgramCourses', ['ProgramStructureId', 'code']);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('ProgramCourses');
  },
};

