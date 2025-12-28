module.exports = (sequelize, DataTypes) => {
  const Appointment = sequelize.define(
    'Appointment',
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
      client_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      service_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      appointment_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      appointment_time: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      client_name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      client_phone: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      client_address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('pendente', 'confirmado', 'em-andamento', 'concluido', 'cancelado', 'nao-compareceu'),
        allowNull: false,
        defaultValue: 'pendente',
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      cancellation_reason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'appointments',
      timestamps: true,
      underscored: true,
    }
  );

  Appointment.associate = (models) => {
    Appointment.belongsTo(models.Store, {
      foreignKey: 'store_id',
      as: 'store',
    });

    Appointment.belongsTo(models.ClientUser, {
      foreignKey: 'client_id',
      as: 'client',
    });

    Appointment.belongsTo(models.Service, {
      foreignKey: 'service_id',
      as: 'service',
    });
  };

  return Appointment;
};
