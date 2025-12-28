module.exports = (sequelize, DataTypes) => {
  const PharmacyCategory = sequelize.define(
    "PharmacyCategory",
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

      display_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },

      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "pharmacy_categories",
      timestamps: true,
      underscored: true,
    }
  );

  PharmacyCategory.associate = (models) => {
    PharmacyCategory.belongsTo(models.Store, {
      foreignKey: "store_id",
      as: "store",
    });

    PharmacyCategory.hasMany(models.PharmacyProduct, {
      foreignKey: "pharmacy_category_id",
      as: "products",
    });
  };

  return PharmacyCategory;
};
