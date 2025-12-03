const {
  Model,
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ApplicationPastSubject extends Model {
    static associate(models) {
      this.belongsTo(models.ApplicationSubject, { foreignKey: 'ApplicationSubjectId' });
    }
  }
  ApplicationPastSubject.init({
    ApplicationSubjectId: DataTypes.INTEGER,
    code: DataTypes.STRING,
    name: DataTypes.STRING,
    grade: DataTypes.STRING,
    syllabus_path: DataTypes.STRING,
  }, {
    sequelize,
    modelName: 'ApplicationPastSubject',
  });
  return ApplicationPastSubject;
};

