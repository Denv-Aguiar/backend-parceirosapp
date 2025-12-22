module.exports = (sequelize, DataTypes) => {
  const AppSettings = sequelize.define(
    "AppSettings",
    {
      service_fee: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: "app_settings",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return AppSettings;
};
