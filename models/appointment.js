const {
  Model,
} = require('sequelize');

const APPOINTMENT_STATUSES = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

module.exports = (sequelize, DataTypes) => {
  class Appointment extends Model {
    static associate(models) {
      this.belongsTo(models.User, { as: 'student', foreignKey: 'StudentId' });
      this.belongsTo(models.User, { as: 'coordinator', foreignKey: 'CoordinatorId' });
      this.belongsTo(models.User, { as: 'decisionMaker', foreignKey: 'decisionBy' });
    }
  }
  Appointment.init({
    StudentId: DataTypes.INTEGER,
    CoordinatorId: DataTypes.INTEGER,
    requestedStart: DataTypes.DATE,
    requestedEnd: DataTypes.DATE,
    status: DataTypes.ENUM(...Object.values(APPOINTMENT_STATUSES)),
    notes: DataTypes.TEXT,
    reason: DataTypes.TEXT,
    decisionBy: DataTypes.INTEGER,
    decisionAt: DataTypes.DATE,
  }, {
    sequelize,
    modelName: 'Appointment',
  });

  Appointment.STATUSES = APPOINTMENT_STATUSES;

  return Appointment;
};

