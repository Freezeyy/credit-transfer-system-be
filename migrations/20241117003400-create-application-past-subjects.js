module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('ApplicationPastSubjects', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      ApplicationSubjectId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: {
          model: 'ApplicationSubjects',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      code: {
        allowNull: true,
        type: Sequelize.STRING,
      },
      name: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      grade: {
        allowNull: true,
        type: Sequelize.STRING,
      },
      syllabus_path: {
        allowNull: false,
        type: Sequelize.STRING,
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
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('ApplicationPastSubjects');
  },
};

