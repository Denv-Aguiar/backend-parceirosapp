module.exports = (sequelize, DataTypes) => {
  const AvailabilitySchedule = sequelize.define(
    'AvailabilitySchedule',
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
      day_of_week: {
        type: DataTypes.INTEGER,
        allowNull: false,
        comment: '0=Domingo, 1=Segunda, 2=Terca, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sabado',
      },
      start_time: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      end_time: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: 'availability_schedules',
      timestamps: true,
      underscored: true,
    }
  );

  AvailabilitySchedule.associate = (models) => {
    AvailabilitySchedule.belongsTo(models.Store, {
      foreignKey: 'store_id',
      as: 'store',
    });
  };

  return AvailabilitySchedule;
};
