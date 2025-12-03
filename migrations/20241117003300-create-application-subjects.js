module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('ApplicationSubjects', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      ApplicationId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: {
          model: 'CreditTransferApplications',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      current_subject: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      status: {
        allowNull: false,
        type: Sequelize.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending',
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
    await queryInterface.dropTable('ApplicationSubjects');
    if (queryInterface.sequelize.getDialect() === 'postgres') {
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_ApplicationSubjects_status";');
    }
  },
};

