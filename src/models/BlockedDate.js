module.exports = (sequelize, DataTypes) => {
  const BlockedDate = sequelize.define(
    'BlockedDate',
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
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      reason: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: 'blocked_dates',
      timestamps: true,
      underscored: true,
    }
  );

  BlockedDate.associate = (models) => {
    BlockedDate.belongsTo(models.Store, {
      foreignKey: 'store_id',
      as: 'store',
    });
  };

  return BlockedDate;
};
