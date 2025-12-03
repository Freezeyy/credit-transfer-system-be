module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('CreditTransferApplications', 'submittedAt', {
      type: Sequelize.DATE,
      allowNull: true,
      defaultValue: null,
    });
  },

  down: async (queryInterface, Sequelize) => {
    // First, update any NULL values to use createdAt or current timestamp
    await queryInterface.sequelize.query(`
      UPDATE CreditTransferApplications 
      SET submittedAt = COALESCE(submittedAt, createdAt, NOW())
      WHERE submittedAt IS NULL
    `);
    
    // Then make the column NOT NULL
    await queryInterface.changeColumn('CreditTransferApplications', 'submittedAt', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.fn('NOW'),
    });
  },
};

