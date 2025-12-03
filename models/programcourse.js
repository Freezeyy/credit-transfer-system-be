const {
  Model,
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ProgramCourse extends Model {
    static associate(models) {
      this.belongsTo(models.ProgramStructure, { foreignKey: 'ProgramStructureId' });
    }
  }
  ProgramCourse.init({
    ProgramStructureId: DataTypes.INTEGER,
    code: DataTypes.STRING,
    name: DataTypes.STRING,
    credits: DataTypes.INTEGER,
    transfer_notes: DataTypes.TEXT,
    allow_transfer: DataTypes.BOOLEAN,
  }, {
    sequelize,
    modelName: 'ProgramCourse',
  });
  return ProgramCourse;
};

