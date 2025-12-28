module.exports = (sequelize, DataTypes) => {
  const Service = sequelize.define(
    'Service',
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
      category_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      duration_minutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      image: {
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
      tableName: 'services',
      timestamps: true,
      underscored: true,
    }
  );

  Service.associate = (models) => {
    Service.belongsTo(models.Store, {
      foreignKey: 'store_id',
      as: 'store',
    });

    Service.belongsTo(models.ServiceCategory, {
      foreignKey: 'category_id',
      as: 'category',
    });

    Service.hasMany(models.Appointment, {
      foreignKey: 'service_id',
      as: 'appointments',
    });
  };

  return Service;
};
