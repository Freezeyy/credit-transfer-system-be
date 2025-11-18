const {
  Model,
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      this.belongsTo(models.Role);
      this.hasMany(models.Appointment, { as: 'studentAppointments', foreignKey: 'StudentId' });
      this.hasMany(models.Appointment, { as: 'coordinatorAppointments', foreignKey: 'CoordinatorId' });
    }
  }
  User.init({
    name: DataTypes.STRING,
    password: DataTypes.STRING,
    phone: DataTypes.STRING,
    email: DataTypes.STRING,
    image: DataTypes.TEXT,
    reset_token: DataTypes.STRING,
    verifiedAt: DataTypes.DATE,
    RoleId: DataTypes.INTEGER,
    program_code: DataTypes.STRING,
    availability: DataTypes.JSON,
  }, {
    sequelize,
    modelName: 'User',
  });
  return User;
};
