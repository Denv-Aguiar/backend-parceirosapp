module.exports = (sequelize, DataTypes) => {
  const ServiceCategory = sequelize.define(
    'ServiceCategory',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      store_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      icon: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: 'service_categories',
      timestamps: true,
      underscored: true,
    }
  );

  ServiceCategory.associate = (models) => {
    ServiceCategory.belongsTo(models.Store, {
      foreignKey: 'store_id',
      as: 'store',
    });

    ServiceCategory.hasMany(models.Service, {
      foreignKey: 'category_id',
      as: 'services',
    });
  };

  return ServiceCategory;
};
