module.exports = (sequelize, DataTypes) => {
  const StoreSettings = sequelize.define(
    "StoreSettings",
    {
      delivery_enabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      pickup_enabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      delivery_fee: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0,
      },
      min_delivery_value: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0,
      },
      delivery_radius_enabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      delivery_radius_km: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: null,
      },
      delivery_time_label: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      service_fee: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0,
      },
      opening_hours: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: null,
        comment: 'Horários de funcionamento por dia da semana',
      },
      auto_open_close_enabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Habilita abertura/fechamento automático baseado nos horários',
      },
      closed_message: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
        comment: 'Mensagem exibida quando a loja está fechada',
      },
    },
    {
      tableName: "store_settings",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  StoreSettings.associate = (models) => {
    StoreSettings.belongsTo(models.Store, { foreignKey: "store_id", as: "store" });
  };

  return StoreSettings;
};
