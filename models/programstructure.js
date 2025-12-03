const {
  Model,
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ProgramStructure extends Model {
    static associate(models) {
      this.belongsTo(models.User, { as: 'uploader', foreignKey: 'uploaded_by' });
      this.hasMany(models.ProgramCourse, { as: 'courses', foreignKey: 'ProgramStructureId' });
    }
  }
  ProgramStructure.init({
    program_code: DataTypes.STRING,
    description: DataTypes.TEXT,
    pdf_path: DataTypes.STRING,
    uploaded_by: DataTypes.INTEGER,
    uploaded_at: DataTypes.DATE,
  }, {
    sequelize,
    modelName: 'ProgramStructure',
  });
  return ProgramStructure;
};

