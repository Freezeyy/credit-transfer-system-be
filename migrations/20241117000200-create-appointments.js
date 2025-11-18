module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Appointments', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      StudentId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      CoordinatorId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      requestedStart: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      requestedEnd: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      status: {
        allowNull: false,
        type: Sequelize.ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled'),
        defaultValue: 'pending',
      },
      notes: {
        allowNull: true,
        type: Sequelize.TEXT,
      },
      reason: {
        allowNull: true,
        type: Sequelize.TEXT,
      },
      decisionBy: {
        allowNull: true,
        type: Sequelize.INTEGER,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'SET NULL',
      },
      decisionAt: {
        allowNull: true,
        type: Sequelize.DATE,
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
    await queryInterface.addIndex('Appointments', ['CoordinatorId', 'requestedStart']);
    await queryInterface.addIndex('Appointments', ['StudentId', 'requestedStart']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Appointments');
    if (queryInterface.sequelize.getDialect() === 'postgres') {
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Appointments_status";');
    }
  },
};

