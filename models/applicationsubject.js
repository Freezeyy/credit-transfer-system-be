const {
  Model,
} = require('sequelize');

const SUBJECT_STATUSES = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

module.exports = (sequelize, DataTypes) => {
  class ApplicationSubject extends Model {
    static associate(models) {
      this.belongsTo(models.CreditTransferApplication, { foreignKey: 'ApplicationId' });
      this.hasMany(models.ApplicationPastSubject, { as: 'pastSubjects', foreignKey: 'ApplicationSubjectId' });
    }
  }
  ApplicationSubject.init({
    ApplicationId: DataTypes.INTEGER,
    current_subject: DataTypes.STRING,
    status: DataTypes.ENUM(...Object.values(SUBJECT_STATUSES)),
  }, {
    sequelize,
    modelName: 'ApplicationSubject',
  });

  ApplicationSubject.STATUSES = SUBJECT_STATUSES;

  return ApplicationSubject;
};

