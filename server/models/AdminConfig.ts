import mongoose from 'mongoose';

const adminConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    passcodeHash: {
      type: String,
      required: true,
    },
    claimedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const AdminConfig = mongoose.model('AdminConfig', adminConfigSchema);

export default AdminConfig;
