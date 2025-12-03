module.exports = {
  up: async (queryInterface, Sequelize) => {
    if (queryInterface.sequelize.getDialect() === 'postgres') {
      await queryInterface.sequelize.query(
        'ALTER TYPE "enum_CreditTransferApplications_status" ADD VALUE IF NOT EXISTS \'draft\';',
      );
    } else {
      await queryInterface.changeColumn('CreditTransferApplications', 'status', {
        type: Sequelize.ENUM('draft', 'pending', 'under_review', 'awaiting_sme', 'approved', 'rejected', 'cancelled'),
        defaultValue: 'draft',
      });
    }
  },

  down: async (queryInterface, Sequelize) => {
    if (queryInterface.sequelize.getDialect() === 'postgres') {
      // Cannot remove values from ENUM in Postgres easily
      console.log('Warning: Cannot remove draft status from ENUM in Postgres. Skipping...');
      return;
    }
    
    // Disable foreign key checks temporarily
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    
    try {
      // Convert any 'draft' records to 'pending'
      await queryInterface.sequelize.query(
        "UPDATE CreditTransferApplications SET status = 'pending' WHERE status = 'draft';"
      );
      
      // Change the column to remove 'draft' from ENUM
      await queryInterface.changeColumn('CreditTransferApplications', 'status', {
        type: Sequelize.ENUM('pending', 'under_review', 'awaiting_sme', 'approved', 'rejected', 'cancelled'),
        defaultValue: 'pending',
      });
    } finally {
      // Re-enable foreign key checks
      await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');
    }
  },
};