const {
  Model,
} = require('sequelize');

const APPLICATION_STATUSES = {
  DRAFT: 'draft',
  PENDING: 'pending',
  UNDER_REVIEW: 'under_review',
  AWAITING_SME: 'awaiting_sme',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
};

module.exports = (sequelize, DataTypes) => {
  class CreditTransferApplication extends Model {
    static associate(models) {
      this.belongsTo(models.User, { as: 'student', foreignKey: 'StudentId' });
      this.belongsTo(models.User, { as: 'coordinator', foreignKey: 'CoordinatorId' });
      this.hasMany(models.ApplicationSubject, { as: 'subjects', foreignKey: 'ApplicationId' });
    }
  }
  CreditTransferApplication.init({
    StudentId: DataTypes.INTEGER,
    CoordinatorId: DataTypes.INTEGER,
    program_code: DataTypes.STRING,
    status: DataTypes.ENUM(...Object.values(APPLICATION_STATUSES)),
    notes: DataTypes.TEXT,
    submittedAt: DataTypes.DATE,
  }, {
    sequelize,
    modelName: 'CreditTransferApplication',
  });

  CreditTransferApplication.STATUSES = APPLICATION_STATUSES;

  return CreditTransferApplication;
};

