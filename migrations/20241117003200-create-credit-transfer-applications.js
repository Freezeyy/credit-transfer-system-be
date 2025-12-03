module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('CreditTransferApplications', {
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
        allowNull: true,
        type: Sequelize.INTEGER,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      program_code: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      status: {
        allowNull: false,
        type: Sequelize.ENUM('draft', 'pending', 'under_review', 'awaiting_sme', 'approved', 'rejected', 'cancelled'),
        defaultValue: 'pending',
      },
      notes: {
        allowNull: true,
        type: Sequelize.TEXT,
      },
      submittedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn('NOW'),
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
    await queryInterface.addIndex('CreditTransferApplications', ['CoordinatorId', 'status']);
    await queryInterface.addIndex('CreditTransferApplications', ['StudentId']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('CreditTransferApplications');
    if (queryInterface.sequelize.getDialect() === 'postgres') {
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_CreditTransferApplications_status";');
    }
  },
};

